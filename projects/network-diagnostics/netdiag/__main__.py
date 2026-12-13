import argparse
import json
import subprocess
import sys
import time
from pathlib import Path

from . import checks
from .reports import write_report

PROBES = {"ping": checks.ping, "tcp": checks.tcp, "dns": checks.dns, "http": checks.http}


def execute(kind, target, timeout):
    started = time.perf_counter()
    try:
        detail = PROBES[kind](target, timeout)
        success = kind != "http" or 200 <= detail["status"] < 400
        error = None if success else f"HTTP {detail['status']}"
    except (OSError, ValueError, subprocess.SubprocessError) as exc:
        detail, success, error = {}, False, str(exc)
    return {"check": kind, "target": target, "ok": success,
            "elapsed_ms": round((time.perf_counter()-started)*1000, 2),
            "detail": detail, "error": error}


def isolated_check(kind, target, timeout):
    try:
        result = subprocess.run(
            [sys.executable, "-B", "-m", "netdiag", "_probe", kind, target, str(timeout)],
            check=True, capture_output=True, encoding="utf-8", timeout=timeout + 0.5,
        )
        return json.loads(result.stdout)
    except subprocess.TimeoutExpired:
        return {"check": kind, "target": target, "ok": False, "elapsed_ms": None,
                "detail": {}, "error": "Probe deadline exceeded"}
    except (subprocess.CalledProcessError, json.JSONDecodeError) as exc:
        return {"check": kind, "target": target, "ok": False, "elapsed_ms": None,
                "detail": {}, "error": f"Probe worker failed ({type(exc).__name__})"}


def main(argv=None):
    argv = sys.argv[1:] if argv is None else argv
    if len(argv) == 4 and argv[0] == "_probe" and argv[1] in PROBES:
        print(json.dumps(execute(argv[1], argv[2], float(argv[3])), ensure_ascii=True))
        return 0
    parser = argparse.ArgumentParser(description="Check only the targets you list.")
    for kind in PROBES:
        parser.add_argument(f"--{kind}", action="append", default=[], metavar="TARGET")
    parser.add_argument("--timeout", type=float, default=3)
    parser.add_argument("--json", type=Path)
    parser.add_argument("--csv", type=Path)
    args = parser.parse_args(argv)
    targets = [(kind, target) for kind in PROBES for target in getattr(args, kind)]
    if not targets:
        parser.error("Provide at least one target")
    if not 0.1 <= args.timeout <= 30:
        parser.error("--timeout must be between 0.1 and 30 seconds")
    if args.json and args.csv and args.json.resolve() == args.csv.resolve():
        parser.error("JSON and CSV require different paths")
    rows = [isolated_check(kind, target, args.timeout) for kind, target in targets]
    try:
        write_report(rows, args.json, args.csv)
    except OSError as exc:
        print(f"Report error: {exc}", file=sys.stderr)
        return 2
    print(json.dumps(rows, ensure_ascii=True, indent=2))
    return 0 if all(row["ok"] for row in rows) else 1


if __name__ == "__main__":
    raise SystemExit(main())
