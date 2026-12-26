"""Serves build/web for the Delni app so a new build always shows up.

python -m http.server sends no Cache-Control header and main.dart.js keeps the
same name on every build, so browsers kept showing an old version. This server:
  * tells the browser not to cache anything, and
  * adds ?v=<build time> to flutter_bootstrap.js and main.dart.js, so even a
    copy the browser already holds is never reused after a new build.

Usage: python serve_web.py [port]   (default 5050, run from anywhere)
"""
import functools
import http.server
import os
import sys

WEB = os.path.join(os.path.dirname(os.path.abspath(__file__)), "build", "web")


def build_version():
    try:
        return str(int(os.path.getmtime(os.path.join(WEB, "main.dart.js"))))
    except OSError:
        return "0"


class NoCacheHandler(http.server.SimpleHTTPRequestHandler):
    def end_headers(self):
        self.send_header("Cache-Control", "no-cache, no-store, must-revalidate")
        self.send_header("Pragma", "no-cache")
        self.send_header("Expires", "0")
        super().end_headers()

    def _send_text(self, text, ctype):
        data = text.encode("utf-8")
        self.send_response(200)
        self.send_header("Content-Type", ctype)
        self.send_header("Content-Length", str(len(data)))
        self.end_headers()
        if self.command != "HEAD":
            self.wfile.write(data)

    def _rewritten(self, name, old, new, ctype):
        with open(os.path.join(WEB, name), encoding="utf-8") as f:
            self._send_text(f.read().replace(old, new), ctype)

    def do_GET(self):
        path = self.path.split("?", 1)[0]
        v = build_version()
        if path in ("/", "/index.html"):
            return self._rewritten("index.html", 'src="flutter_bootstrap.js"',
                                   f'src="flutter_bootstrap.js?v={v}"', "text/html; charset=utf-8")
        if path == "/flutter_bootstrap.js":
            return self._rewritten("flutter_bootstrap.js", '"main.dart.js"',
                                   f'"main.dart.js?v={v}"', "text/javascript; charset=utf-8")
        return super().do_GET()

    def do_HEAD(self):
        self.do_GET()


if __name__ == "__main__":
    port = int(sys.argv[1]) if len(sys.argv) > 1 else 5050
    handler = functools.partial(NoCacheHandler, directory=WEB)
    with http.server.ThreadingHTTPServer(("0.0.0.0", port), handler) as httpd:
        print(f"Delni app: http://127.0.0.1:{port}  (no cache)")
        httpd.serve_forever()
