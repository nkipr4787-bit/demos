"""Prepare the battery study for the static report checker. Uses Python 3.10+."""
import argparse
import csv
import json
import sqlite3
from collections import defaultdict
from contextlib import closing
from dataclasses import dataclass
from pathlib import Path

HERE = Path(__file__).resolve().parent
TIMES = tuple(range(0, 501, 20))


@dataclass(frozen=True)
class Run:
    """One trace on a common time base, starting at fault clearance."""
    name: str
    tool: str
    power: list[float]
    voltage: list[float]

    @classmethod
    def parse(cls, name, rows):
        rows.sort(key=lambda row: int(row["ms"]))
        if tuple(int(r["ms"]) for r in rows) != TIMES:
            raise ValueError(f"{name}: expected one reading every 20 ms from 0 to 500 ms")
        tools = {r["tool"] for r in rows}
        if not name or len(tools) != 1 or not tools <= {"PSSe", "PSCAD", "PowerFactory"}:
            raise ValueError(f"{name}: expected one supported source per run")
        power = [float(r["power_pct"]) for r in rows]
        voltage = [float(r["voltage_pu"]) for r in rows]
        if any(not 0 <= p <= 120 for p in power) or any(not 0 <= v <= 1.5 for v in voltage):
            raise ValueError(f"{name}: reading outside this study's plotting range")
        return cls(name, tools.pop(), power, voltage)

    def measurements(self):
        """Use the first recorded crossing, without interpolation."""
        recovery = next((t for t, p in zip(TIMES, self.power) if p >= 90), None)
        return {"recovery": recovery, "peak": max(self.voltage), "final": self.power[-1]}


def build(source, db):
    """Validate the entire batch before replacing the stored study in a transaction."""
    groups = defaultdict(list)
    for row in csv.DictReader(source):
        groups[row["run"]].append(row)
    if not groups:
        raise ValueError("Empty study")
    runs = [Run.parse(name, rows) for name, rows in sorted(groups.items())]
    with db:
        db.execute("""CREATE TABLE IF NOT EXISTS study_runs(
                    id TEXT PRIMARY KEY, tool TEXT NOT NULL, recovery_ms INTEGER,
                    peak_pu REAL NOT NULL, final_pct REAL NOT NULL, trace TEXT NOT NULL)""")
        db.execute("DELETE FROM study_runs")
        for run in runs:
            metrics = run.measurements()
            trace = json.dumps({"power": run.power, "voltage": run.voltage})
            db.execute("INSERT INTO study_runs VALUES (?, ?, ?, ?, ?, ?)",
                       (run.name, run.tool, metrics["recovery"], metrics["peak"], metrics["final"], trace))
    results = []
    for name, tool, recovery, peak, final, trace in db.execute(
            "SELECT id, tool, recovery_ms, peak_pu, final_pct, trace FROM study_runs ORDER BY id"):
        results.append({"id": name, "tool": tool, "recovery": recovery,
                        "peak": peak, "final": final, **json.loads(trace)})
    return {"times": list(TIMES), "runs": results}


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--database", default=":memory:", help="SQLite file for the latest study")
    parser.add_argument("--source", type=Path, default=HERE / "traces.csv")
    parser.add_argument("--output", type=Path, default=HERE.parent / "study.json")
    args = parser.parse_args()
    with args.source.open(encoding="utf-8", newline="") as source, closing(sqlite3.connect(args.database)) as db:
        study = build(source, db)
    args.output.write_text(json.dumps(study, allow_nan=False, indent=2) + "\n", encoding="utf-8")
