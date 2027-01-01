"""Regression checks for the static site's CSP. Run with python scripts/test_csp.py."""
import base64
import json
import re
from hashlib import sha256
import unittest

from sync_privacy_csp import META, OFFLINE, PRIVATE, ROOT, pages, render


def directives(html):
    tags = META.findall(html)
    assert len(tags) == 1
    content = tags[0].split('content="')[1].split('"')[0]
    return {rule.split()[0]: rule.split()[1:] for rule in content.split(";")}


class PolicyTests(unittest.TestCase):
    def test_local_tools(self):
        for page in ('last_garbage_day', 'change_maker', 'tool_reader'):
            html = (ROOT / (page + '.html')).read_text(encoding='utf-8')
            rules = directives(html)
            self.assertEqual(rules['connect-src'], ["'none'"])
            self.assertEqual(rules['frame-src'], ["'none'"])
            self.assertNotIn('assets/analytics.js', html)
            if page == "tool_reader":
                self.assertTrue(all(s.startswith("'sha256-") for s in rules['script-src']))
                manifest = json.loads(re.search(r'id="approved-packages">(.*?)</script>', html)[1])
                self.assertTrue(manifest)
                for item in manifest:
                    self.assertIn("'" + item['scriptHash'] + "'", rules['script-src'])
                    self.assertRegex(item['sha256'], '^[0-9a-f]{64}$')
                    self.assertLessEqual(item['offset'] + item['length'], item['size'])
                    self.assertGreater(item['length'], 0)
                with self.assertRaises(ValueError):
                    render(page, html.replace('"scriptHash"', '"notApproved"'))

    def test_published_pages(self):
        seen = set()
        for path, html, expected in pages():
            page = path.relative_to(ROOT).with_suffix("").as_posix()
            seen.add(page)
            with self.subTest(page=page):
                self.assertTrue(html == expected, "stale policy, review the script changes before --write")
                rules = directives(html)
                for key in ("default-src", "object-src", "base-uri", "script-src-attr", "worker-src"):
                    self.assertEqual(rules[key], ["'none'"])
                for source in rules["script-src"]:
                    self.assertRegex(source, r"^(?:'none'|'self'|'sha256-[A-Za-z0-9+/]{43}='|https://[a-z0-9.-]+(?:/.*)?)$")
                if page in PRIVATE or page in OFFLINE:
                    self.assertNotRegex(META.search(html)[0], r"google-analytics|googletagmanager|analytics\.google")
                if page in OFFLINE:
                    self.assertEqual(rules["connect-src"], ["'none'"])
                    self.assertEqual(rules["form-action"], ["'none'"])
                    self.assertEqual(rules["frame-src"], ["blob:"])
                    self.assertTrue(all(s.startswith("'sha256-") for s in rules["script-src"]))
                if page in {"side_income_tax_memo", "childcare_budget_memo"}:
                    self.assertEqual(rules["connect-src"], ["'self'"])
        self.assertTrue((PRIVATE | OFFLINE | {"index", "contact", "en/index", "house-perspective-app/index"}) <= seen)

    def test_hash_tracks_executable_code_only(self):
        source = '<head><meta charset="UTF-8">\n</head><script type="application/ld+json">{}</script>'
        page = render("example", source + "<script>\ninit();\n</script>")
        digest = base64.b64encode(sha256(b"\ninit();\n").digest()).decode()
        self.assertEqual(directives(page)["script-src"], [f"'sha256-{digest}'"])
        self.assertEqual(render("example", page), page)
        changed = page.replace("init();", "start();")
        self.assertNotEqual(render("example", changed), changed)

    def test_old_permissions_expire(self):
        source = '<head><meta charset="utf-8"></head>'
        card = '<script>load("https://dn.msmstatic.com/site/cardlink/bundle.js")</script>'
        page = render("example", source + card)
        self.assertIn("msmstatic.com", META.search(page)[0])
        self.assertEqual(render("example", page.replace(card, "")), render("example", source))

    def test_unreviewed_markup_fails_closed(self):
        head = '<head><meta charset="utf-8">'
        for tag in ('<form onsubmit="return false">', '<script src="https://example.org/a.js"></script>',
                    '<script>broken', '<meta http-equiv="Content-Security-Policy" content="">' * 2):
            with self.subTest(tag=tag), self.assertRaises(ValueError):
                render("example", head + tag)


if __name__ == "__main__":
    unittest.main()
