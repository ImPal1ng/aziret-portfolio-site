import csv
import json
import socket
import subprocess
import sys
import tempfile
import threading
import unittest
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from unittest.mock import patch

from netdiag import checks
from netdiag.__main__ import execute, isolated_check
from netdiag.reports import spreadsheet_cell, write_report


class Handler(BaseHTTPRequestHandler):
    def do_GET(self):
        code = {"/": 200, "/redirect": 302}.get(self.path, 404)
        self.send_response(code)
        if code == 302:
            self.send_header("Location", "/")
        self.end_headers()

    def log_message(self, *args):
        pass


class DiagnosticsTest(unittest.TestCase):
    def test_dns_loopback(self):
        self.assertIn("127.0.0.1", checks.dns("127.0.0.1", 1)["addresses"])

    def test_invalid_ping_addr(self):
        self.assertFalse(execute("ping", "localhost", 1)["ok"])

    def test_windows_ping_unreachable(self):
        with patch("netdiag.checks.platform.system", return_value="Windows"), patch(
            "netdiag.checks.subprocess.run",
            return_value=subprocess.CompletedProcess([], 0, b"Destination host unreachable"),
        ):
            self.assertFalse(execute("ping", "127.0.0.1", 1)["ok"])

    def test_invalid_tcp_port(self):
        self.assertFalse(execute("tcp", "localhost:65536", 1)["ok"])

    def test_tcp_loopback(self):
        with socket.socket() as listener:
            listener.bind(("127.0.0.1", 0))
            listener.listen()
            port = listener.getsockname()[1]
            self.assertEqual(checks.tcp(f"127.0.0.1:{port}", 1)["port"], port)

    def test_http_statuses_and_no_redirect(self):
        with ThreadingHTTPServer(("127.0.0.1", 0), Handler) as server:
            worker = threading.Thread(target=server.serve_forever, daemon=True)
            worker.start()
            try:
                origin = f"http://127.0.0.1:{server.server_port}"
                for path, status, success in [("/", 200, True), ("/redirect", 302, True), ("/missing", 404, False)]:
                    with self.subTest(status=status):
                        row = execute("http", origin + path, 2)
                        self.assertEqual(row["detail"]["status"], status)
                        self.assertEqual(row["ok"], success)
            finally:
                server.shutdown()
                worker.join()

    def test_http_rejects_credentials(self):
        self.assertFalse(execute("http", "https://user:pass@localhost", 1)["ok"])

    def test_deadline_error(self):
        with patch("netdiag.__main__.subprocess.run", side_effect=subprocess.TimeoutExpired("probe", 1)):
            self.assertEqual(isolated_check("dns", "localhost", 1)["error"], "Probe deadline exceeded")

    def test_csv_and_json_and_no_overwrite(self):
        with tempfile.TemporaryDirectory() as scratch:
            paths = [Path(scratch) / name for name in ("out.json", "out.csv")]
            row = execute("dns", "127.0.0.1", 1)
            write_report([row], *paths)
            self.assertEqual(json.loads(paths[0].read_text()), [row])
            with paths[1].open(newline="") as file:
                self.assertEqual(next(csv.DictReader(file))["check"], "dns")
            with self.assertRaises(FileExistsError):
                write_report([row], *paths)

    def test_csv_neutralizes_formula(self):
        self.assertEqual(spreadsheet_cell(" =1+2"), "' =1+2")

    def test_cli_rejects_empty_targets(self):
        result = subprocess.run([sys.executable, "-B", "-m", "netdiag"], capture_output=True)
        self.assertEqual(result.returncode, 2)
