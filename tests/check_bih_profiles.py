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
