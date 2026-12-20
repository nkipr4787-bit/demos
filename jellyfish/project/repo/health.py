"""Build the browser records from two local extracts or print GA4 exceptions."""
import argparse
import csv
import json
from pathlib import Path
import sqlite3

HERE = Path(__file__).resolve().parent


def reconcile(folder=HERE):
    db = sqlite3.connect(":memory:")
    db.row_factory = sqlite3.Row
    try:
        db.executescript("""
            PRAGMA foreign_keys = ON;
            CREATE TABLE orders (
                order_id TEXT PRIMARY KEY, local_time TEXT, cents INTEGER NOT NULL,
                web_id TEXT UNIQUE NOT NULL, ads INTEGER CHECK (ads IN (0, 1))
            );
            CREATE TABLE deliveries (
                order_id TEXT REFERENCES orders, stage TEXT, event_id TEXT,
                cents INTEGER, status INTEGER
            );
            CREATE UNIQUE INDEX one_delivery ON deliveries(order_id, stage)
                WHERE stage IN ('server', 'api');
        """)
        for name in ("orders", "deliveries"):
            with (folder / (name + ".csv")).open(newline="") as source:
                rows = csv.reader(source)
                next(rows)
                db.executemany(f"INSERT INTO {name} VALUES (?, ?, ?, ?, ?)",
                               ([v or None for v in row] for row in rows))
        result = db.execute((HERE / "reconcile.sql").read_text())
        return [dict(row) for row in result]
    finally:
        db.close()


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--check", action="store_true", help="Exit 1 on GA4 discrepancies")
    args = parser.parse_args()
    records = reconcile()
    if args.check:
        findings = [r for r in records if r["ga4_check"] != "matched"]
        for r in findings:
            print(r["time"], r["id"], r["ga4_check"], r["ga4"], r["ga4_cents"])
        raise SystemExit(int(bool(findings)))
    (HERE.parent / "orders.json").write_text(json.dumps(records, indent=2) + "\n")
