"""Read published results for one calendar event at a time."""

import re
from datetime import date, timedelta
from functools import lru_cache
from urllib.parse import quote, urlsplit
from urllib.request import urlopen
from bs4 import BeautifulSoup
from zoneinfo import ZoneInfo
from datetime import datetime

from hr_results import clean, simple, read_post, public_post, full_tables, json_get


class Waiting(Exception):
    """The organiser has not published a usable final result yet."""


class NoFinalList(Waiting):
    """An identifiable results index has no final list for this event."""


class Review(Exception):
    def __init__(self, reason, url):
        super().__init__(reason)
        self.url = url


class PublishedList(Review):
    """The specific final list is available but requires editorial review."""


MONTHS = (
    "januar februar mart april maj jun jul avgust septembar oktobar novembar decembar"
).split()
COUNTRY_HR = {
    "hr",
    "hrv",
    "cro",
    "croatia",
    "hrvatska",
    "hrvaska",
    "kroatien",
    "horvatorszag",
    "croatie",
}
NON_FINISH = {"dns", "dnf", "dnq", "otl", "dsq", "dq"}
BA_RESULTS = "https://www.randonneurs-srpska-bih.com/rezultati"
RS_SITE = "https://www.randonneurs-serbia.rs/"
RS_API = "https://func-randonneurs-serbia-prod.azurewebsites.net/api/v1/results"

# Older Serbian sheets sometimes interpreted UTF-8 bytes as Windows-1252.
SERBIAN_MISREAD_LETTER = re.compile(
    r"[ÃÄÅ][\x80-\xbf€‚ƒ„…†‡ˆ‰Š‹ŒŽ‘’“”•–—˜™š›œžŸ]"
)
SERBIAN_TRUNCATED_NAMES = {
    "marton maćaå": "Marton Maćaš",
    "milunović miloå": "Miloš Milunović",
    "bekrić miloå": "Miloš Bekrić",
    "laslo boroå": "Laslo Boroš",
    "pot mikloå": "Mikloš Pot",
    "čubrilo miloå": "Miloš Čubrilo",
    "đurić miloå": "Miloš Đurić",
    "guzijan miloå": "Miloš Guzijan",
    "bolić miloå": "Miloš Bolić",
    "starčević miloå": "Miloš Starčević",
}


def repair_serbian_name(name):
    def decode(match):
        lead, tail = match[0]
        # Some sheets kept undefined Windows-1252 bytes as literal C1 controls.
        following = bytes([ord(tail)]) if "\x80" <= tail <= "\x9f" else tail.encode("cp1252")
        letter = (lead.encode("cp1252") + following).decode("utf-8")
        return letter if letter.isalpha() else match[0]

    repaired = SERBIAN_MISREAD_LETTER.sub(decode, name)
    key = " ".join(repaired.casefold().split())
    return SERBIAN_TRUNCATED_NAMES.get(key, repaired)


def urls_for(event):
    return list(
        dict.fromkeys(
            u
            for u in (
                event.get("resultUrl"),
                event.get("detailSource"),
                event.get("page"),
                event.get("clubWeb"),
            )
            if isinstance(u, str) and u.startswith("https://")
        )
    )


def same_place(event, value):
    text = " " + simple(value) + " "
    return any(
        " " + simple(town) + " " in text
        for town in (event["t"], event.get("originalAcpTown"), event.get("eventName"))
        if town
    )


def matching_home(event, group):
    return (
        group["date"] == event["date"]
        and group["kind"] == event["type"]
        and (event["type"] == "fleche" or group["km"] == event["k"])
    )


def safe_goto(page, url):
    result = page.goto(url, wait_until="domcontentloaded", timeout=20000)
    if not result or not result.ok:
        raise Waiting("Stranica je trenutačno nedostupna")


def table_date(raw):
    value = simple(raw)
    parts = value.split()
    if len(parts) != 3:
        return None
    a, b, c = parts
    months = "januar februar marec april maj junij julij avgust september oktober november december".split()
    if b in months:
        b = str(months.index(b) + 1)
    if not all(x.isdigit() for x in (a, b, c)):
        return None
    try:
        return (
            date(int(a), int(b), int(c))
            if len(a) == 4
            else date(int(c), int(b), int(a))
        )
    except ValueError:
        return None


class Sources:
    def __init__(self, page, feed):
        self.page = page
        self.feed = feed

    @lru_cache(maxsize=12)
    def wp_index(self, day):
        start = date.fromisoformat(day)
        cats, _ = json_get(self.page.context.request, "categories", slug="homologacije")
        result = []
        page = 1
        while True:
            items, headers = json_get(
                self.page.context.request,
                "posts",
                categories=cats[0]["id"],
                after=(start - timedelta(days=2)).isoformat() + "T00:00:00",
                before=(start + timedelta(days=120)).isoformat() + "T23:59:59",
                per_page=100,
                page=page,
                _fields="link,title,date,modified",
            )
            result.extend(items)
            if page >= int(headers.get("x-wp-totalpages", 1)):
                return result
            page += 1

    def home(self, e):
        candidates = {
            p["url"]: p
            for p in self.feed["posts"]
            if any(
                matching_home(e, g)
                and (same_place(e, g.get("place", "")) or same_place(e, p["title"]))
                for g in p["events"]
            )
        }
        if e.get("resultUrl") and public_post(e["resultUrl"]):
            candidates.setdefault(
                e["resultUrl"],
                dict(
                    title=f"{e['type'].upper()} {e['k']} km {e['t']}",
                    date=e["date"],
                    url=e["resultUrl"],
                ),
            )
        if not candidates:
            for p in self.wp_index(e["date"]):
                title = p["title"]["rendered"]
                if (
                    public_post(p["link"])
                    and same_place(e, title)
                    and (
                        e["type"] == "fleche"
                        or re.search(r"\b" + str(e["k"]) + r"\b", title)
                    )
                ):
                    candidates[p["link"]] = dict(
                        title=title,
                        date=p["date"][:10],
                        url=p["link"],
                        modified=p["modified"],
                    )
        if not candidates:
            raise Waiting("Čeka se objava RC-a")
        relevant = []
        for url, p in candidates.items():
            try:
                groups = read_post(self.page, url, p)
            except ValueError:
                continue
            matched = [
                g
                for g in groups
                if matching_home(e, g)
                and (
                    same_place(e, g.get("place", ""))
                    or (not g.get("place") and same_place(e, p["title"]))
                    or url == e.get("resultUrl")
                )
            ]
            if len(matched) == 1:
                relevant.append((p, matched[0]))
        if len(relevant) > 1:
            raise Review(
                "Više završnih lista odgovara istom brevetu", relevant[0][0]["url"]
            )
        if not relevant:
            raise Waiting("Čeka se potpuna homologacijska lista RC-a")
        p, group = relevant[0]
        return p["url"], group["riders"], (p, group)

    @lru_cache(maxsize=4)
    def rs_groups(self, season=None):
        response = self.page.request.get(
            RS_API, params={"season": season} if season else {}, timeout=30000
        )
        if response.status == 404 and season is not None:
            return []
        if not response.ok:
            raise Waiting("Srpski registar trenutačno je nedostupan")
        data = response.json()
        if not isinstance(data.get("grupe"), list) or sum(
            len(g["rezultati"]) for g in data["grupe"]
        ) != data.get("ukupno"):
            raise Waiting("Srpski registar još nije potpun")
        return data["grupe"]

    def serbia(self, e):
        # The ACP season begins in November. The site's archive may label it by year of start.
        year = int(e["date"][:4])
        seasons = [year + 1, year] if e["date"][5:7] >= "11" else [year]
        for season in seasons:
            dated = [
                g
                for g in self.rs_groups(season)
                if datetime.fromisoformat(g["brevet"]["datum"].replace("Z", "+00:00"))
                .astimezone(ZoneInfo("Europe/Belgrade"))
                .date()
                .isoformat()
                == e["date"]
                and g["brevet"]["distanca_km"] == e["k"]
            ]
            matches = [
                g
                for g in dated
                if g["brevet"]["id"] == e.get("serbiaId")
                or same_place(e, g["brevet"]["naziv"])
            ]
            if not matches and len(dated) == 1 and e.get("uniqueSlot"):
                matches = dated
            if len(matches) > 1:
                raise Review(
                    "Više srpskih rezultata odgovara istom terminu",
                    RS_SITE + "?goto=rezultati",
                )
            if not matches:
                continue
            result = []
            for r in matches[0]["rezultati"]:
                if simple(r.get("status")) in NON_FINISH:
                    continue
                if r.get("status") != "finisher" or not r.get("homologation_number"):
                    raise Waiting("Čekaju se konačne homologacije")
                code = str(r.get("acp_club_code") or "")[:2].lower()
                # Club affiliation alone cannot establish a rider's nationality.
                result.append(
                    dict(
                        name=repair_serbian_name(r["full_name"]),
                        hom=str(r["homologation_number"]),
                        country=r.get("country_code") or "",
                        hrClub=code == "hr",
                    )
                )
            if not matches[0]["rezultati"]:
                raise Waiting("Čeka se lista rezultata")
            return RS_SITE + "?goto=rezultati", result, None
        raise NoFinalList("Čeka se objava u srpskom registru")

    @lru_cache(maxsize=1)
    def bosnia_index(self):
        try:
            with urlopen(BA_RESULTS, timeout=15) as response:
                return BeautifulSoup(response.read(), "html.parser")
        except OSError as err:
            raise Waiting("Stranica rezultata BiH trenutačno nije dostupna") from err

    def bosnia(self, e):
        headings = self.bosnia_index().select("h1, h2, h3")
        day = date.fromisoformat(e["date"])
        months = {"juni": "jun", "juli": "jul", "decembra": "decembar"}
        expected = (e["k"], day.day, MONTHS[day.month - 1], day.year)
        matches = []
        recognized = False
        for heading in headings:
            title = simple(heading.get_text(" ", strip=True))
            match = re.fullmatch(r"(\d[\d ]*)k(?:m)?\s+(\d(?: ?\d)?)\s+([a-z]+)\s+(\d{4})", title)
            if match:
                recognized = True
                km, d, month, year = match.groups()
                if (int(km.replace(" ", "")), int(d.replace(" ", "")), months.get(month, month), int(year)) == expected:
                    matches.append(heading)
        if not recognized:
            raise Waiting("Format popisa rezultata BiH nije prepoznat")
        if not matches:
            raise NoFinalList("Čeka se završna lista organizatora BiH")
        if len(matches) != 1 or not e.get("uniqueSlot"):
            raise Review("Provjeri mjesto starta na listama istoga datuma i duljine", BA_RESULTS)
        anchor = matches[0].get("id")
        url = BA_RESULTS + ("#" + anchor if anchor else "")
        # Google Sites reuses heading IDs for different result sheets when a new one is inserted.
        copy_link = matches[0].select_one('a[aria-label="Copy heading link"]')
        if copy_link:
            date_text = re.search(r"\d(?:\s?\d)?\.\s+[^,]+?\s+\d{4}$", matches[0].get_text(" ", strip=True))
            if date_text and sum(date_text[0] in h.get_text(" ", strip=True) for h in headings) == 1:
                url = BA_RESULTS + "#:~:text=" + quote(date_text[0])
        section = matches[0].find_parent("section")
        if section is None:
            raise Waiting("Format završne liste BiH nije prepoznat")
        if section.find("img"):
            raise PublishedList("Objavljena slikovna lista. Provjeri hrvatske završetke.", url)
        tables = [
            dict(rows=[[cell.get_text(" ", strip=True) for cell in row.find_all(["th", "td"])]
                       for row in table.select("tr")], complete=True)
            for table in section.select("table")
        ]
        return self.tabular(e, url, tables)

    def tabular(self, e, url, tables=None):
        if tables is None:
            tables = full_tables(self.page.main_frame)
        countries = {}
        for table in tables:
            if not table["rows"]:
                continue
            header = list(map(simple, table["rows"][0]))
            n = index(header, NAMES)
            c = index(header, COUNTRIES)
            if n is not None and c is not None:
                for r in table["rows"][1:]:
                    if len(r) > max(n, c):
                        countries.setdefault(simple(r[n]), set()).add(simple(r[c]))
        rows = []
        recognized = False
        for table in tables:
            if not table["rows"]:
                continue
            header = list(map(simple, table["rows"][0]))
            n = index(header, NAMES)
            h = index(header, HOMS)
            c = index(header, COUNTRIES)
            if n is None or h is None:
                continue
            if not table["complete"]:
                raise Waiting("Čeka se cijela završna lista")
            for r in table["rows"][1:]:
                if not any(map(clean, r)):
                    continue
                if len(r) <= max(n, h):
                    raise Waiting("Nepotpuni redak rezultata")
                di = index(header, ("datum", "date", "datum breveta"))
                ki = index(header, ("kategorija", "distance", "distanca", "km"))
                if di is not None and di < len(r):
                    row_date = table_date(r[di])
                    if row_date and row_date.isoformat() != e["date"]:
                        continue
                if ki is not None and ki < len(r):
                    distance = re.fullmatch(r"(\d{2,4})(?:\s*km)?", clean(r[ki]), re.I)
                    if distance and int(distance[1]) != e["k"]:
                        continue
                if any(simple(x) in NON_FINISH for x in r):
                    recognized = True
                    continue
                name = clean(r[n])
                hom = clean(r[h])
                if not name or not re.fullmatch(r"(?=.*\d)[\w/.-]+", hom):
                    raise Waiting("Čekaju se brojevi homologacije")
                loc = countries.get(simple(name), set())
                country = (
                    r[c]
                    if c is not None and c < len(r)
                    else next(iter(loc)) if len(loc) == 1 else ""
                )
                rows.append(dict(name=name, hom=hom, country=country))
                recognized = True
        if not recognized:
            raise Waiting("Čeka se čitljiva završna lista")
        return url, rows, None

    def foreign(self, e):
        explicit = e.get("resultUrl")
        if e["c"] == "RS" and not explicit:
            return self.serbia(e)
        if e["c"] == "BA" and not explicit:
            return self.bosnia(e)
        urls = urls_for(e)
        if not urls:
            raise Waiting("Nema poveznice na konkretnu završnu listu")
        url = urls[0]
        if explicit and urlsplit(url).path.lower().endswith(
            (".pdf", ".jpg", ".png", ".xlsx")
        ):
            raise PublishedList("Organizator je objavio završnu listu u privitku", url)
        safe_goto(self.page, url)
        scoped = bool(
            explicit
            or (e["c"] == "SI" and "/brevet-detail/" in url)
            or (urlsplit(url).path.strip("/") and same_place(e, self.page.title()))
        )
        if scoped:
            try:
                return self.tabular(e, url)
            except Waiting as error:
                if (e["c"] == "SI" and "/brevet-detail/" in url
                        and not self.page.get_by_role("heading", name="Homologacije", exact=True).count()):
                    raise NoFinalList("Slovenski organizator još nema završnu listu na stranici breveta") from error
        candidates = []
        for link in self.page.locator("a[href]").evaluate_all(
            "(ls)=>ls.map(a=>[a.textContent.trim(),a.href])"
        ):
            label, href = link
            words = simple(label + " " + urlsplit(href).path)
            if not href.startswith("https://") or not re.search(
                r"rezult|result|homolog|ergebnis|eredmen", words
            ):
                continue
            if scoped or (
                same_place(e, words) and str(e["k"]) in words and e["date"][:4] in words
            ):
                candidates.append(href)
        candidates = list(dict.fromkeys(candidates))
        if len(candidates) == 1:
            target = candidates[0]
            if (
                urlsplit(target)
                .path.lower()
                .endswith((".pdf", ".jpg", ".png", ".xlsx"))
            ):
                raise PublishedList("Organizator je objavio završnu listu u privitku", target)
            safe_goto(self.page, target)
            return self.tabular(e, target)
        if explicit:
            raise Review("Provjeri format službene završne liste", explicit)
        raise Waiting("Čeka se prepoznatljiva poimenična završna lista")


NAMES = (
    "kolesar",
    "ime i prezime",
    "ime in priimek",
    "name",
    "nev",
    "fahrer",
    "teilnehmer",
    "rider",
    "full name",
)
HOMS = (
    "homologacija",
    "homologation",
    "homologationsnummer",
    "homologacios szam",
    "homologation number",
    "homologacijski broj",
)
COUNTRIES = (
    "drzava",
    "drzava vozaca",
    "country",
    "country code",
    "land",
    "orszag",
    "nationality",
)


def index(columns, aliases):
    return next((i for i, c in enumerate(columns) if c in aliases), None)
