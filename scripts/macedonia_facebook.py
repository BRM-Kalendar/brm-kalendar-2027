"""Read public post links from the official Randonneurs Macedonia Facebook Page."""
from datetime import datetime
from http.client import HTTPSConnection, HTTPException
import json
import os
from pathlib import Path
import re
import sys
from urllib.parse import urlencode, urlsplit
from zoneinfo import ZoneInfo

FACEBOOK_HOSTS = {"www.facebook.com", "facebook.com"}


def fetch_posts(page_id, token):
    query = urlencode({"fields": "id,created_time,permalink_url,privacy", "limit": 50})
    connection = HTTPSConnection("graph.facebook.com", timeout=20)
    try:
        connection.request("GET", f"/v27.0/{page_id}/published_posts?{query}",
                           headers={"Authorization": f"Bearer {token}"})
        response = connection.getresponse()
        if response.status != 200:
            raise ValueError(f"Meta Graph API · HTTP {response.status}")
        payload = json.load(response)
        if not isinstance(payload.get("data"), list):
            raise ValueError("Meta Graph API · neispravan odgovor")
        return payload["data"]
    finally:
        connection.close()


def public_post_links(rows, page_id, now):
    links = {}
    for row in rows:
        post_id = row.get("id", "")
        if not re.fullmatch(rf"{page_id}_[0-9]+", post_id):
            continue
        if (row.get("privacy") or {}).get("value") != "EVERYONE":
            continue
        url = urlsplit(row.get("permalink_url") or "")
        post_path = re.fullmatch(rf"/(?:RandonneursMacedonia|{page_id})/posts/[A-Za-z0-9]+/?",
                                url.path, re.IGNORECASE)
        if url.scheme != "https" or url.netloc not in FACEBOOK_HOSTS:
            continue
        try:
            when = datetime.fromisoformat(row["created_time"])
        except (KeyError, TypeError, ValueError):
            continue
        if when.tzinfo is None or when > now:
            continue
        # A canonical link also supports Facebook's newer permalink formats.
        source = f"https://www.facebook.com{url.path}" if post_path else (
            f"https://www.facebook.com/permalink.php?story_fbid={post_id.split('_')[1]}&id={page_id}"
        )
        day = when.astimezone(ZoneInfo("Europe/Skopje")).date().isoformat()
        links[post_id] = dict(id=post_id, date=day, url=source)
    return sorted(links.values(), key=lambda post: (post["date"], post["id"]), reverse=True)


def update_feed(path, page_id, token, now):
    rows = fetch_posts(page_id, token)
    posts = public_post_links(rows, page_id, now)
    with path.open(encoding="utf-8") as file:
        feed = json.load(file)
    feed["macedoniaFacebook"] = dict(checkedAt=now.isoformat(), posts=posts)
    temporary = path.with_suffix(".facebook.tmp")
    temporary.write_text(json.dumps(feed, ensure_ascii=False, separators=(",", ":")) + "\n",
                         encoding="utf-8")
    temporary.replace(path)
    print(f"Facebook MKD · javne objave dostupne za prikaz: {len(posts)}")


if __name__ == "__main__":
    page_id = os.environ.get("MK_FACEBOOK_PAGE_ID", "")
    token = os.environ.get("MK_FACEBOOK_ACCESS_TOKEN", "")
    if not page_id and not token:
        print("Facebook MKD još nije povezan.")
    elif not re.fullmatch(r"[0-9]+", page_id) or not token:
        sys.exit("Facebook MKD · nedostaje ID stranice ili pristup API-ju.")
    else:
        try:
            update_feed(Path(sys.argv[1]), page_id, token, datetime.now(ZoneInfo("Europe/Zagreb")))
        except (OSError, HTTPException, ValueError, TypeError, AttributeError):
            sys.exit("Facebook MKD · dohvat nije uspio. Provjeri stanje API-ja i dozvole.")
