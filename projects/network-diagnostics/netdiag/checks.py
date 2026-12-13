import ipaddress
import platform
import re
import socket
import subprocess
import time
import urllib.error
import urllib.parse
import urllib.request


def ping(target, timeout):
    address = ipaddress.ip_address(target)
    system = platform.system()
    if system == "Windows":
        args = ["ping", "-6" if address.version == 6 else "-4", "-n", "1",
                "-w", str(max(1, int(timeout * 1000))), str(address)]
    else:
        args = ["ping6" if system == "Darwin" and address.version == 6 else "ping"]
        if system != "Darwin" and address.version == 6:
            args.append("-6")
        args.extend(["-c", "1", str(address)])
    result = subprocess.run(args, capture_output=True, timeout=timeout + 0.25)
    # On Windows an unreachable response may produce exit code 0 without an echo reply.
    if result.returncode or (system == "Windows" and address.version == 4
                             and not re.search(rb"\bTTL\s*=", result.stdout, re.I)):
        raise OSError("No ICMP echo reply")
    return {"address": str(address)}


def tcp(target, timeout):
    if target.startswith("["):
        host, separator, port = target[1:].partition("]:")
    else:
        host, separator, port = target.rpartition(":")
        if ":" in host:
            raise ValueError("Use [IPv6]:PORT")
    if not host or not separator or not port.isdecimal() or not 1 <= int(port) <= 65535:
        raise ValueError("Expected HOST:PORT or [IPv6]:PORT")
    deadline = time.monotonic() + timeout
    failure = None
    for family, kind, proto, _, address in socket.getaddrinfo(host, int(port), type=socket.SOCK_STREAM):
        remaining = deadline - time.monotonic()
        if remaining <= 0:
            raise TimeoutError("TCP connection timed out")
        try:
            with socket.socket(family, kind, proto) as client:
                client.settimeout(remaining)
                client.connect(address)
            return {"address": address[0], "port": int(port)}
        except OSError as error:
            failure = error
    raise failure or OSError("No address resolved")


def dns(target, timeout):
    # The CLI sets a process deadline because the system resolver lacks a per-call timeout.
    addresses = sorted({row[4][0] for row in socket.getaddrinfo(target, None)})
    return {"addresses": addresses}


class NoRedirect(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, req, fp, code, msg, headers, newurl):
        return None


def http(target, timeout):
    url = urllib.parse.urlsplit(target)
    if url.scheme not in {"http", "https"} or not url.hostname or url.username or url.password:
        raise ValueError("Expected HTTP(S) URL without credentials")
    request = urllib.request.Request(target, method="GET")
    opener = urllib.request.build_opener(NoRedirect())
    try:
        with opener.open(request, timeout=timeout) as response:
            return {"status": response.status}
    except urllib.error.HTTPError as response:
        with response:
            return {"status": response.code}
