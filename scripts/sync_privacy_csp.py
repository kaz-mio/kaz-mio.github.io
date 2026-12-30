"""Refresh CSP hashes with --write after editing the inline JavaScript on listed pages."""
import argparse
import base64
from hashlib import sha256
from html.parser import HTMLParser
from pathlib import Path
import re

ROOT = Path(__file__).resolve().parents[1]
TOOLS = ("family_stay_search", "side_income_tax_memo", "childcare_budget_memo", "outing_checklist")
PAGES = (*TOOLS, "index", "privacy", "contact")
META = re.compile(r'^<meta http-equiv="Content-Security-Policy" content="[^"]*">\n', re.M)


class InlineScripts(HTMLParser):
    def __init__(self):
        super().__init__()
        self.inline = False
        self.hashes = []

    def handle_starttag(self, tag, attrs):
        if tag == "script":
            attr = dict(attrs)
            self.inline = "src" not in attr and attr.get("type", "") in ("", "text/javascript", "module", "application/javascript")

    def handle_data(self, data):
        if self.inline:
            digest = base64.b64encode(sha256(data.encode("utf-8")).digest()).decode("ascii")
            self.hashes.append("'sha256-" + digest + "'")

    def handle_endtag(self, tag):
        if tag == "script":
            self.inline = False


def policy(page, html):
    parser = InlineScripts()
    parser.feed(html)
    parser.close()
    scripts = ["'self'", *parser.hashes]
    connections = ["'self'"]
    styles = ["'self'", "'unsafe-inline'", "https://fonts.googleapis.com"]
    frames = ["'none'"]
    if page not in TOOLS:
        scripts.append("https://www.googletagmanager.com")
        connections += ["https://*.google-analytics.com", "https://*.analytics.google.com", "https://*.googletagmanager.com"]
    if page == "family_stay_search":
        scripts.append("https://unpkg.com/leaflet@1.9.4/dist/leaflet.js")
        styles.append("https://unpkg.com/leaflet@1.9.4/dist/leaflet.css")
        connections.append("https://kaz-mio-family-trip-search.oqdsfy.workers.dev")
    if page == "outing_checklist":
        scripts.append("https://dn.msmstatic.com")
        connections += ["https://*.moshimo.com", "https://*.msmstatic.com"]
        frames = ["https://*.moshimo.com", "https://*.msmstatic.com"]
    if page == "contact":
        frames = ["https://docs.google.com", "https://accounts.google.com"]
    rules = [
        "default-src 'self'", "base-uri 'none'", "object-src 'none'", "form-action 'self'",
        "script-src " + " ".join(scripts), "style-src " + " ".join(styles),
        "font-src 'self' https://fonts.gstatic.com data:", "img-src 'self' https: data: blob:",
        "media-src 'self' blob:", "connect-src " + " ".join(connections),
        "frame-src " + " ".join(frames),
    ]
    return '<meta http-equiv="Content-Security-Policy" content="' + "; ".join(rules) + '">\n'


def main():
    cmd = argparse.ArgumentParser(description=__doc__)
    cmd.add_argument("--write", action="store_true")
    args = cmd.parse_args()
    stale = []
    for page in PAGES:
        path = ROOT / (page + ".html")
        html = path.read_text(encoding="utf-8")
        charset = '<meta charset="UTF-8">\n'
        if html.count(charset) != 1:
            raise ValueError(f"Check encoding declaration in {path.name}")
        updated = META.sub("", html).replace(charset, charset + policy(page, html), 1)
        if html != updated:
            if args.write:
                path.write_text(updated, encoding="utf-8", newline="\n")
            else:
                stale.append(path.name)
    if stale:
        raise SystemExit("Run python scripts/sync_privacy_csp.py --write for " + ", ".join(stale))
    print(f"CSP OK for {len(PAGES)} pages")


if __name__ == "__main__":
    main()
