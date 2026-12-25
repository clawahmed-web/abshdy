import os
from urllib.parse import urlsplit
from urllib.request import HTTPRedirectHandler, ProxyHandler, build_opener


def local_ollama_url(value=None):
    raw = value or os.getenv("OLLAMA_URL", "http://127.0.0.1:11434")
    try:
        parsed = urlsplit(raw)
        port = parsed.port
    except (TypeError, ValueError):
        raise ValueError("OLLAMA_URL must be a valid local loopback URL.") from None
    if (parsed.scheme != "http" or parsed.hostname not in {"127.0.0.1", "::1"} or
            parsed.username or parsed.password or parsed.path not in {"", "/"} or
            parsed.query or parsed.fragment):
        raise ValueError("OLLAMA_URL must use this device's HTTP loopback address: 127.0.0.1 or ::1.")
    host = "[::1]" if parsed.hostname == "::1" else "127.0.0.1"
    return "http://" + host + (":" + str(port) if port is not None else "")


class _RejectRedirect(HTTPRedirectHandler):
    def redirect_request(self, request, file_pointer, code, message, headers, new_url):
        return None


_OPENER = build_opener(ProxyHandler({}), _RejectRedirect)


def open_local_ollama(request, timeout=180):
    return _OPENER.open(request, timeout=timeout)
