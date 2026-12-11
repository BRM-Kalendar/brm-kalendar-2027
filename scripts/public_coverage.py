"""Export event totals from a private editorial snapshot to the public calendar."""
import argparse
from datetime import date
import json
from pathlib import Path


CONDITIONS = {
    "": "", "Čeka se lista": "awaiting", "Nema podataka o završnoj listi": "unknown",
    "Nitko nije startao": "no_starters", "Bez završitelja": "no_finishers",
    "Nije održan": "cancelled", "Djelomična lista": "partial",
}


def public_event(event):
    status = CONDITIONS[event["condition"]]
    unknown = status in {"awaiting", "unknown", "partial"} and not event["finishes"]
    if event["organizer"] not in {"HR", "SI", "BA", "RS", "MK"}:
        raise ValueError("Unexpected organizer country")
    return {
        "date": date.fromisoformat(event["date"]).isoformat(),
        "organizer": event["organizer"], "title": event["title"], "km": event["km"],
        "finishes": None if unknown else event["finishes"],
        "recorded": None if unknown else event["recorded"],
        "sr": None if unknown or not event["eligible"] else event["loadable"],
        "status": status, "review": event["needsReview"],
    }


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("snapshot", type=Path)
    args = parser.parse_args()
    source = json.loads(args.snapshot.read_text(encoding="utf-8"))
    if source["schema"] != 1 or not source["events"]:
        raise ValueError("Unsupported or empty editorial snapshot")
    public = {"date": date.fromisoformat(source["date"]).isoformat(),
              "events": [public_event(e) for e in source["events"]]}
    public["events"].sort(key=lambda e: e["date"], reverse=True)
    target = Path(__file__).resolve().parents[1] / "docs" / "homologacije.json"
    target.write_text(json.dumps(public, ensure_ascii=False, separators=(",", ":")) + "\n", encoding="utf-8")


if __name__ == "__main__":
    main()
