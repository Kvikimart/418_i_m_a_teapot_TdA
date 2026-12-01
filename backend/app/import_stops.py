"""Default stops seed.

The source of truth is backend/data/stops.csv (stored in the repo). The images it
references (`/stops/photos/*.png`) live in frontend/stops/photos and are served by
the web container, so they exist in every fresh deployment.

The seed runs automatically once per fresh database through the Alembic data
migration `c3a1f0e2b9d4_seed_default_stops`. It can be re-run at any time with
`flask import_stops`, which restores every default stop to the CSV values.
"""

import csv
from pathlib import Path
from typing import Any

# The server image is built with ./backend as the Docker context, so the CSV
# must live inside backend/ to be copied into the container (/app/data).
CSV_CANDIDATES = (
    Path(__file__).resolve().parents[1] / "data" / "stops.csv",
    Path("/app/data/stops.csv"),
)

BOOL_FIELDS = (
    "is_transfer",
    "wheelchair_accessible",
    "has_shelter",
    "has_bench",
    "has_ticket_machine",
    "has_display",
)
FLOAT_FIELDS = ("x", "y")


def parse_bool(value: str) -> bool:
    value = str(value).strip().lower()
    if value in ("true", "1", "yes"):
        return True
    if value in ("false", "0", "no", ""):
        return False
    raise ValueError(f"Not a boolean: {value!r}")


def parse_float(value: str) -> float | None:
    value = str(value).strip()
    return float(value) if value else None


def resolve_csv_path() -> Path:
    for path in CSV_CANDIDATES:
        if path.exists():
            return path
    candidate_list = ", ".join(str(path) for path in CSV_CANDIDATES)
    raise FileNotFoundError(f"stops.csv not found. Tried: {candidate_list}")


def read_stops_csv(csv_path: Path | None = None) -> list[dict[str, Any]]:
    """Parse stops.csv into plain dicts keyed by `stops` table column names."""
    csv_path = csv_path or resolve_csv_path()
    rows: list[dict[str, Any]] = []
    with csv_path.open(newline="", encoding="utf-8-sig") as f:
        for row in csv.DictReader(f):
            stop: dict[str, Any] = {
                "id": int(row["id"]),
                "name": row["name"].strip(),
                "image_url": (row.get("image_url") or "").strip() or None,
            }
            for key in BOOL_FIELDS:
                stop[key] = parse_bool(row.get(key, ""))
            for key in FLOAT_FIELDS:
                stop[key] = parse_float(row.get(key, ""))
            rows.append(stop)
    return rows


def import_stops_data(csv_path: Path | None = None) -> int:
    """Upsert every default stop by id so it matches the CSV exactly."""
    from app.extensions import db
    from app.models import Stops

    rows = read_stops_csv(csv_path)
    for row in rows:
        stop = db.session.get(Stops, row["id"])
        if stop is None:
            stop = Stops(id=row["id"])
            db.session.add(stop)
        for key, value in row.items():
            setattr(stop, key, value)

    db.session.commit()
    return len(rows)


if __name__ == "__main__":
    from app import create_app

    app = create_app()
    with app.app_context():
        imported = import_stops_data()
        print(f"Imported {imported} stops")
