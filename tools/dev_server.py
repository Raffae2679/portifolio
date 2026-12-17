"""Local-only static server with live reload and an explicit public-file allowlist."""
import argparse
import hashlib
import json
import mimetypes
import time
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import unquote, urlsplit

ROOT = Path(__file__).resolve().parents[1]
FILES = {"index.html", "curriculo.html", "curriculo-raffael-morais.pdf"}
PUBLIC_DIRS = ("src/css/", "src/js/", "src/fonts/", "src/img/portfolio/")
PUBLIC_TYPES = {
    "src/css/": {".css"},
    "src/js/": {".js"},
    "src/fonts/": {".woff2", ".txt"},
    "src/img/portfolio/": {".webp", ".svg"},
}
RELOAD_JS = b"""
(() => {
  let current;
  const stream = new EventSource('/__reload');
  stream.onmessage = e => {
    if (current && current !== e.data) location.reload();
    current = e.data;
  };
})();
"""
RELOAD = b'<script src="/__reload.js" defer></script>'


def is_public_name(name):
    if "\\" in name or ".." in Path(name).parts:
        return False
    if any(part.startswith(".") for part in Path(name).parts):
        return False
    return name in FILES or any(
        name.startswith(directory) and Path(name).suffix.lower() in extensions
        for directory, extensions in PUBLIC_TYPES.items()
    )


def public_files():
    for name in FILES:
        p = ROOT / name
        if p.is_file() and not p.is_symlink():
            yield p
    for name in PUBLIC_DIRS:
        for p in (ROOT / name).rglob("*"):
            if (p.is_file() and not p.is_symlink()
                    and is_public_name(p.relative_to(ROOT).as_posix())):
                yield p


def revision():
    stamp = [(str(p.relative_to(ROOT)), p.stat().st_mtime_ns, p.stat().st_size)
             for p in sorted(public_files())]
    return hashlib.sha256(json.dumps(stamp).encode()).hexdigest()[:16]


class Handler(BaseHTTPRequestHandler):
    def log_message(self, format, *args):
        # Keep local output readable; no request URLs or query strings in logs.
        pass

    def do_HEAD(self):
        if urlsplit(self.path).path == "/__reload.js":
            self.serve_reload(head=True)
        else:
            self.serve(head=True)

    def serve_reload(self, head=False):
        self.send_response(200)
        self.send_header("Content-Type", "text/javascript; charset=utf-8")
        self.send_header("Content-Length", str(len(RELOAD_JS)))
        self.end_headers()
        if not head:
            self.wfile.write(RELOAD_JS)

    def do_GET(self):
        if urlsplit(self.path).path == "/__reload.js":
            self.serve_reload()
            return
        if urlsplit(self.path).path == "/__reload":
            self.send_response(200)
            self.send_header("Content-Type", "text/event-stream")
            self.send_header("Cache-Control", "no-cache")
            self.send_header("X-Accel-Buffering", "no")
            self.end_headers()
            try:
                while True:
                    self.wfile.write(f"data: {revision()}\n\n".encode())
                    self.wfile.flush()
                    time.sleep(1)
            except ConnectionError:
                pass
            return
        self.serve()

    def serve(self, head=False):
        name = unquote(urlsplit(self.path).path).lstrip("/") or "index.html"
        p = (ROOT / name).resolve()
        if (ROOT not in p.parents or not is_public_name(name)
                or str(p.relative_to(ROOT).as_posix()) != name
                or not p.is_file()):
            self.send_error(404)
            return
        data = p.read_bytes()
        mime = mimetypes.guess_type(name)[0] or "application/octet-stream"
        if mime == "text/html":
            data = data.replace(b"</body>", RELOAD + b"</body>")
        self.send_response(200)
        self.send_header("Content-Type", mime + ("; charset=utf-8" if mime.startswith("text/") else ""))
        self.send_header("Content-Length", str(len(data)))
        self.send_header("Cache-Control", "no-store")
        self.send_header("X-Content-Type-Options", "nosniff")
        self.send_header("Referrer-Policy", "strict-origin-when-cross-origin")
        self.end_headers()
        if not head:
            self.wfile.write(data)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--port", type=int, default=5500)
    args = parser.parse_args()
    print(f"Portfolio + Live Reload: http://localhost:{args.port}", flush=True)
    ThreadingHTTPServer(("127.0.0.1", args.port), Handler).serve_forever()
