"""Build the POS reconciliation input with Python and in-memory SQLite."""
import csv
import json
from pathlib import Path
import sqlite3

HERE = Path(__file__).resolve().parent
RUNS = [
    ("R01", "06:00", "Sister brand", "Store POS", "Fivetran"),
    ("R02", "06:15", "Sister brand", "Venue POS", "Talend"),
    ("R03", "06:30", "Group", "Store POS", "Fivetran"),
]
DAY = "2026-12-18"


def build(path=HERE / "pos.csv"):
    db = sqlite3.connect(":memory:")
    db.row_factory = sqlite3.Row
    try:
        db.executescript("""
            CREATE TABLE runs (id TEXT PRIMARY KEY, time TEXT, brand TEXT, feed TEXT, connector TEXT);
            CREATE TABLE locations (name TEXT PRIMARY KEY, group_key TEXT UNIQUE NOT NULL);
            PRAGMA foreign_keys = ON;
            CREATE TABLE pos (
                run TEXT REFERENCES runs(id), location TEXT REFERENCES locations(name),
                invoice TEXT CHECK(length(invoice) > 0), cents INTEGER NOT NULL CHECK(cents >= 0),
                loaded_copies INTEGER NOT NULL CHECK(loaded_copies BETWEEN 0 AND 2),
                loaded_key TEXT NOT NULL CHECK((loaded_copies = 0) = (loaded_key = '')),
                PRIMARY KEY (run, location, invoice)
            ) STRICT;
        """)
        db.executemany("INSERT INTO runs VALUES (?,?,?,?,?)", RUNS)
        db.executemany("INSERT INTO locations VALUES (?,?)", [
            (f"{kind} {n:02}", f"{kind[0]}{n:02}")
            for kind, count in (("Store", 8), ("Venue", 4)) for n in range(1, count + 1)
        ])
        with path.open(encoding="utf-8", newline="") as stream:
            db.executemany("""INSERT INTO pos VALUES
                (:run, :location, :invoice, :cents, :loaded_copies, :loaded_key)""",
                csv.DictReader(stream))
        db.executescript((HERE / "reconcile.sql").read_text())
        output = []
        for run in db.execute("SELECT * FROM runs ORDER BY time"):
            locations = []
            for loc in db.execute("SELECT * FROM locations ORDER BY name"):
                rows = db.execute("""SELECT invoice, cents, copies, loadedCents, loadedKey
                    FROM reconciliation WHERE run = ? AND location = ? ORDER BY invoice""",
                    (run["id"], loc["name"])).fetchall()
                if rows:
                    locations.append(dict(name=loc["name"], key=loc["group_key"],
                                          invoices=[dict(row) for row in rows]))
            if not locations:
                raise ValueError(f'No source rows for {run["id"]}')
            output.append(dict(run, day=DAY, locations=locations))
        return output
    finally:
        db.close()


if __name__ == "__main__":
    (HERE.parent / "runs.json").write_text(json.dumps(build(), indent=2) + "\n")
