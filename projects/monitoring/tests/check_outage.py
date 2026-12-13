"""End-to-end check. Run from the monitoring directory after compose up."""
import json
import subprocess
import time
from urllib.parse import urlencode
from urllib.request import urlopen

QUERY = 'probe_success{job="blackbox-http",instance="http://demo:80/"}'
ALERT = 'ALERTS{alertname="DemoHttpUnavailable",alertstate="firing"}'


def wait_for(query, expected, timeout=75):
    until = time.monotonic() + timeout
    url = "http://127.0.0.1:9090/api/v1/query?" + urlencode({"query": query})
    while time.monotonic() < until:
        try:
            with urlopen(url, timeout=4) as response:
                rows = json.load(response)["data"]["result"]
            if expected in {float(row["value"][1]) for row in rows}:
                print(f"PASS {query} = {expected}", flush=True)
                return
        except OSError:
            pass
        time.sleep(2)
    raise RuntimeError(f"{query}: expected {expected} within {timeout}s")


def compose(*args):
    subprocess.run(["docker", "compose", *args], check=True, timeout=60)


if __name__ == "__main__":
    wait_for(QUERY, 1)
    try:
        compose("stop", "demo")
        wait_for(QUERY, 0)
        wait_for(ALERT, 1)
    finally:
        compose("start", "demo")
    wait_for(QUERY, 1)
