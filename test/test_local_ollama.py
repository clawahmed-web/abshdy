import sys
import unittest
from unittest.mock import patch
from http.server import BaseHTTPRequestHandler, HTTPServer
from pathlib import Path
from threading import Thread
from urllib.error import HTTPError
from urllib.request import Request

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from lib.local_ollama import local_ollama_url, open_local_ollama


class LocalOllamaUrlTests(unittest.TestCase):
    def test_accepts_only_loopback_http_urls(self):
        self.assertEqual(local_ollama_url("http://127.0.0.1:11434/"), "http://127.0.0.1:11434")
        self.assertEqual(local_ollama_url("http://[::1]:11434"), "http://[::1]:11434")
        for value in (
            "https://127.0.0.1:11434", "http://localhost:11434", "http://10.0.0.2:11434",
            "http://provider.example", "http://user:secret@127.0.0.1:11434",
            "http://127.0.0.1:11434/prefix", "http://127.0.0.1:11434/?token=x",
            "http://127.0.0.1:11434/#fragment", "http://127.0.0.1:bad"
        ):
            with self.subTest(value=value), self.assertRaises(ValueError):
                local_ollama_url(value)

    def test_local_requests_do_not_follow_redirects(self):
        redirected = []

        class TargetHandler(BaseHTTPRequestHandler):
            def do_GET(self):
                redirected.append(self.path)
                self.send_response(200)
                self.end_headers()

            def log_message(self, *_args):
                pass

        target = HTTPServer(("127.0.0.1", 0), TargetHandler)

        class RedirectHandler(BaseHTTPRequestHandler):
            def do_GET(self):
                self.send_response(302)
                self.send_header("Location", "http://127.0.0.1:%s/tags" % target.server_port)
                self.end_headers()

            def log_message(self, *_args):
                pass

        source = HTTPServer(("127.0.0.1", 0), RedirectHandler)
        threads = [Thread(target=server.serve_forever, daemon=True) for server in (target, source)]
        for thread in threads:
            thread.start()
        try:
            request = Request("http://127.0.0.1:%s/tags" % source.server_port)
            proxy_url = "http://127.0.0.1:%s" % target.server_port
            with patch.dict("os.environ", {"http_proxy": proxy_url, "HTTP_PROXY": proxy_url, "NO_PROXY": ""}):
                with self.assertRaises(HTTPError):
                    open_local_ollama(request, timeout=2)
            self.assertEqual(redirected, [])
        finally:
            source.shutdown()
            target.shutdown()
            source.server_close()
            target.server_close()
            for thread in threads:
                thread.join(timeout=2)


if __name__ == "__main__":
    unittest.main()
