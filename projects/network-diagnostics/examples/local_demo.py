import argparse
import json
import subprocess
import sys
import tempfile
import threading
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path


class LocalHandler(BaseHTTPRequestHandler):
    def do_GET(self):
        self.send_response(404 if self.path == "/missing" else 200)
        self.end_headers()

    def log_message(self, *_):
        pass


parser = argparse.ArgumentParser(description="Run checks against a disposable local HTTP server.")
parser.add_argument("--output-dir", type=Path, help="Existing folder for new local.json and local.csv")
args = parser.parse_args()

with tempfile.TemporaryDirectory() as scratch, ThreadingHTTPServer(("127.0.0.1", 0), LocalHandler) as server:
    thread = threading.Thread(target=server.serve_forever, daemon=True)
    thread.start()
    host = f"127.0.0.1:{server.server_port}"
    root = Path(__file__).resolve().parent
    output = (args.output_dir or Path(scratch)).resolve()
    try:
        result = subprocess.run(
            [sys.executable, "-B", "-m", "netdiag", "--tcp", host, "--dns", "localhost",
             "--http", "http://" + host + "/", "--http", "http://" + host + "/missing",
             "--json", str(output / "local.json"), "--csv", str(output / "local.csv")],
            cwd=root.parent, check=False, capture_output=True, encoding="utf-8",
        )
        rows = json.loads(result.stdout)
        assert result.returncode == 1 and [row["ok"] for row in rows] == [True, True, True, False]
        print(result.stdout)
    finally:
        server.shutdown()
        thread.join()

