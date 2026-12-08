"""Check independently recorded finishes against the actual calendar profiles."""
import argparse
from collections import Counter
import csv
from difflib import get_close_matches
from pathlib import Path
import re
import time

FIXTURES = Path(__file__).parent / 'bih_finishes.csv'


def audit(page):
    with FIXTURES.open(encoding='utf-8', newline='') as stream:
        expected = list(csv.DictReader(stream))
    actual = page.evaluate("""() => {
      const index = personalDirectory();
      return [...index.riders.values()].flatMap(rider => rider.rides.filter(r=>r.country==='BA')
        .map(r=>[rider.name,r.date,r.kind,String(r.km),r.time||'']));
    }""")
    counts = Counter(tuple(r[:4]) for r in actual)
    times = {tuple(r) for r in actual}
    problems = []
    for r in expected:
        name, day, kind, km = k = tuple(r[key] for key in ('name','date','kind','km'))
        if counts[k] == 1 and (*k, r['time']) in times:
            continue
        candidates = [a[0] for a in actual if a[1:4] == [day,kind,km]]
        hint = ', '.join(get_close_matches(name, candidates, n=3)) if not counts[k] else ''
        problems.append(f"{name} · {day} · {km} km · zapisa: {counts[k]} · {hint} · {r['source']}")
    tunjo = [r for r in actual if r[0] == 'Tunjo Dominković']
    tunjo = [r for r in tunjo if r[1] and r[1] <= '2026-12-08']
    if len(tunjo) != 52 or sum(int(r[3]) for r in tunjo) != 11600:
        problems.append('Provjeri 52 završetka i 11.600 km Tunje Dominkovića u BiH u ovom izdanju.')
    roster = page.evaluate("""() => {
      const index = personalDirectory();
      const names = new Set();
      const outcomes = {finish:0,DNS:0,DNF:0};
      const errors = [];
      const sheets = BIH_RESULT_SHEETS.filter(s=>s.anchor && s.date>='2026-02-28' && s.date<='2026-10-23');
      for (const sheet of sheets) for (const [rawName,status] of sheet.results) {
        const name = hrRiderName(rawName);
        names.add(name);
        const key = name.toLocaleLowerCase('hr');
        const rider = index.riders.get(key);
        const match = r => r.country===sheet.country && r.date===sheet.date && r.km===sheet.km;
        const rides = rider?.rides.filter(match) || [];
        if (['DNF','DNS'].includes(status)) {
          outcomes[status]++;
          if (rides.length || !index.attempts.get(key)?.some(r=>match(r) && r.status===status)) errors.push([name,sheet.date]);
        } else {
          outcomes.finish++;
          if (rides.length!==1 || rides[0].time!==status) errors.push([name,sheet.date]);
        }
      }
      return [sheets.length,names.size,outcomes,errors];
    }""")
    assert roster == [33,144,dict(finish=227,DNS=29,DNF=38),[]], roster
    if problems:
        raise AssertionError('\n'.join(problems))
    print(f"BiH: {len(expected)} završetaka, {len({r['name'] for r in expected})} vozača.")


if __name__ == '__main__':
    from playwright.sync_api import sync_playwright
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('url')
    args = parser.parse_args()
    version = re.search(r"version: '([^']+)'", (FIXTURES.parents[1]/'docs/release.js').read_text())[1]
    with sync_playwright() as pw:
        browser = pw.chromium.launch()
        page = browser.new_page(service_workers='block', viewport={'width':390,'height':844})
        for attempt in range(13):
            page.goto(args.url.rstrip('/')+'/?odjeljak=rezultati&provjera='+str(time.time_ns()), wait_until='domcontentloaded')
            page.wait_for_function('typeof personalDirectory === "function" && hrStats.feed && !hrStats.loading')
            if page.evaluate('BRM_RELEASE.version') == version:
                audit(page)
                break
            if attempt == 12:
                raise RuntimeError(f'Javni kalendar još ne prikazuje {version}.')
            time.sleep(10)
        browser.close()
