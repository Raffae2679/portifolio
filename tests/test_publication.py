"""Static markup, public-file policy and development-server privacy checks."""
from collections import Counter
from html.parser import HTMLParser
from pathlib import Path
import importlib.util
import threading
import unittest
from urllib.error import HTTPError
from urllib.request import urlopen

ROOT = Path(__file__).resolve().parents[1]
spec = importlib.util.spec_from_file_location("public_server", ROOT / "tools/dev_server.py")
server_module = importlib.util.module_from_spec(spec)
spec.loader.exec_module(server_module)


class Markup(HTMLParser):
    def __init__(self):
        super().__init__()
        self.ids = Counter()
        self.references = []
        self.images = []
        self.external_links = []

    def handle_starttag(self, tag, attributes):
        attributes = dict(attributes)
        if "id" in attributes:
            self.ids[attributes["id"]] += 1
        for name in ("aria-controls", "aria-labelledby", "for"):
            self.references.extend(attributes.get(name, "").split())
        if attributes.get("href", "").startswith("#"):
            self.references.append(attributes["href"][1:])
        if tag == "img":
            self.images.append(attributes)
        if attributes.get("target") == "_blank":
            self.external_links.append(attributes)


class PublicSiteTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.server = server_module.ThreadingHTTPServer(("127.0.0.1", 0), server_module.Handler)
        cls.thread = threading.Thread(target=cls.server.serve_forever, daemon=True)
        cls.thread.start()
        cls.base = f"http://127.0.0.1:{cls.server.server_port}"

    @classmethod
    def tearDownClass(cls):
        cls.server.shutdown()
        cls.server.server_close()
        cls.thread.join()

    def test_publication_does_not_include_private_sources(self):
        files = {p.relative_to(ROOT).as_posix() for p in server_module.public_files()}
        self.assertIn("index.html", files)
        self.assertIn("curriculo-raffael-morais.pdf", files)
        self.assertNotIn("Profile.pdf", files)
        self.assertFalse(any(name.startswith("src/img/projetos/") for name in files))
        self.assertFalse(any(name.startswith(("tools/", "tests/", "docs/")) for name in files))

    def test_private_routes_and_traversal_return_not_found(self):
        for name in [
            "Profile.pdf", "src/img/projetos/img-tt.png", "tools/dev_server.py",
            "src/css/../../Profile.pdf",
            "src/css/%2e%2e%2f%2e%2e%2fProfile.pdf",
            "src/css/%2e%2e%5c%2e%2e%5cProfile.pdf",
            ".gitignore", "src/fonts/../../../Profile.pdf"
        ]:
            with self.subTest(name=name):
                with self.assertRaises(HTTPError) as raised:
                    urlopen(f"{self.base}/{name}", timeout=5)
                self.assertEqual(raised.exception.code, 404)
                raised.exception.close()

    def test_unexpected_public_extensions_and_hidden_files_are_rejected(self):
        for name in ["src/css/config.json", "src/js/.env", "src/fonts/private.pem",
                     "src/img/portfolio/secrets.txt"]:
            self.assertFalse(server_module.is_public_name(name))

    def test_index_has_only_same_origin_live_reload(self):
        with urlopen(self.base, timeout=5) as response:
            text = response.read().decode("utf-8")
        self.assertIn('src="/__reload.js"', text)
        self.assertNotIn("Profile.pdf", text)
        self.assertNotIn("unsafe-inline", text)
        with urlopen(f"{self.base}/__reload.js", timeout=5) as response:
            self.assertIn("EventSource", response.read().decode())

    def test_semantics_and_image_dimensions(self):
        markup = Markup()
        markup.feed((ROOT / "index.html").read_text(encoding="utf-8"))
        self.assertTrue(all(count == 1 for count in markup.ids.values()))
        self.assertTrue(set(markup.references).issubset(markup.ids))
        self.assertTrue(all({"alt", "width", "height"}.issubset(image) for image in markup.images))
        self.assertTrue(all("noopener" in link.get("rel", "") for link in markup.external_links))

    def test_public_resume_is_separate_and_has_pdf_signature(self):
        with urlopen(f"{self.base}/curriculo-raffael-morais.pdf", timeout=5) as response:
            self.assertEqual(response.headers["Content-Type"], "application/pdf")
            self.assertEqual(response.read(5), b"%PDF-")
        text = (ROOT / "curriculo.html").read_text(encoding="utf-8")
        self.assertIn("Graduação concluída; colação de grau prevista para 2027", text)
        self.assertNotIn("Profile.pdf", text)

    def test_deflexai_repository_link(self):
        markup = Markup()
        markup.feed((ROOT / "index.html").read_text(encoding="utf-8"))
        links = [
            link for link in markup.external_links
            if link.get("href") == "https://github.com/Raffae2679/DeflexIA"
        ]
        self.assertEqual(len(links), 1)
        self.assertTrue({"noopener", "noreferrer"}.issubset(links[0]["rel"].split()))
        self.assertIn("DeflexAI", links[0].get("aria-label", ""))


if __name__ == "__main__":
    unittest.main()
