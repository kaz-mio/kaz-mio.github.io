"""Check the CSP of every published HTML page. Use --write after reviewing script edits.

Only run --write on trusted sources. Publishing the resulting script hashes authorizes
the current inline code. The check (without --write) never changes any files.
"""
import argparse
import base64
from hashlib import sha256
from html.parser import HTMLParser
from pathlib import Path
import re
from urllib.parse import urlsplit

ROOT = Path(__file__).resolve().parents[1]
PRIVATE = {"family_stay_search", "side_income_tax_memo", "childcare_budget_memo", "outing_checklist",
           "change_maker", "last_garbage_day", "tool_reader"}
OFFLINE = {"housing_loan_calculator", "year_end_adjustment_forms"}
EMBEDS = {"house_perspective_simulator", "house-perspective-app/homepage-embed-example"}
HEAD = re.compile(r'(<head>\s*<meta charset="utf-8">)([ \t]*\n[ \t]*)?', re.I)
META = re.compile(r'<meta http-equiv="Content-Security-Policy" content="[^"]*">', re.I)
LEAFLET = "https://unpkg.com/leaflet@1.9.4/dist/"
CARD_SCRIPT = "https://dn.msmstatic.com/site/cardlink/bundle.js"
TAG = "https://www.googletagmanager.com"


class Scripts(HTMLParser):
    def __init__(self):
        super().__init__()
        self.inline = False
        self.hashes = []
        self.local = False
        self.analytics = False
        self.form = False
        self.policies = 0

    def handle_starttag(self, tag, attrs):
        attr = dict(attrs)
        if tag == "meta" and (attr.get("http-equiv") or "").lower() == "content-security-policy":
            self.policies += 1
        if tag == "form":
            self.form = True
        for name, value in attrs:
            if name.startswith("on") or (
                name in ("href", "src", "action", "formaction")
                and (value or "").lstrip().lower().startswith("javascript:")
            ):
                raise ValueError(f"move inline handler {name} into a reviewed script")
        if tag != "script":
            return
        kind = (attr.get("type") or "").lower().split(";")[0].strip()
        if kind not in ("", "text/javascript", "module", "application/javascript"):
            if kind not in ("application/ld+json", "application/json"):
                raise ValueError(f"review script type {kind}")
            return
        if "src" not in attr:
            self.inline = True
            return
        src = attr["src"] or ""
        url = urlsplit(src)
        if url.netloc or url.scheme:
            if src != LEAFLET + "leaflet.js" or not attr.get("integrity"):
                raise ValueError("review external script source and integrity")
        else:
            self.local = True
            if url.path.endswith("assets/analytics.js"):
                self.analytics = True

    def handle_data(self, data):
        if self.inline:
            digest = base64.b64encode(sha256(data.encode("utf-8")).digest()).decode("ascii")
            self.hashes.append("'sha256-" + digest + "'")

    def handle_endtag(self, tag):
        if tag == "script":
            self.inline = False


def directive(name, sources):
    return name + " " + (" ".join(dict.fromkeys(sources)) or "'none'")


def policy(page, html, parsed):
    scripts = list(parsed.hashes)
    connections, frames, media = [], [], []
    styles = ["'unsafe-inline'"]  # The site uses inline CSS and style attributes.
    fonts = ["data:"]
    images = ["data:", "blob:"]
    offline = page in OFFLINE
    if offline:
        if parsed.local or parsed.analytics or LEAFLET in html:
            raise ValueError("offline tools must be self-contained")
        frames.append("blob:")  # Local PDF preview, never a remote document.
    else:
        if parsed.local:
            scripts.insert(0, "'self'")
        styles.append("'self'")
        fonts.append("'self'")
        images.append("'self'")
        media.append("'self'")
        connections.append("'self'")
        if page in {"change_maker", "last_garbage_day", "tool_reader"}:
            # These calculators and the verified local PDF opener have no network API.
            connections.clear()
        if page == "tool_reader":
            # Only reviewed, byte-pinned software from the local package may run.
            # Its script body is never published in this repository.
            if parsed.local or parsed.analytics:
                raise ValueError("reader scripts must be pinned by digest")
            pins = re.findall(r'"scriptHash":\s*"(sha256-[a-zA-Z0-9+/]{43}=)"', html)
            if not pins:
                raise ValueError("no approved release digest")
            scripts.extend("'" + pin + "'" for pin in pins)
        if "fonts.googleapis.com" in html:
            styles.append("https://fonts.googleapis.com")
            fonts.append("https://fonts.gstatic.com")
        if parsed.analytics and page not in PRIVATE:
            scripts.append(TAG)
            images.extend([TAG, "https://*.google-analytics.com"])
            connections.extend([TAG, "https://*.google-analytics.com", "https://*.analytics.google.com"])
        if page == "family_stay_search":
            scripts.append(LEAFLET + "leaflet.js")
            styles.append(LEAFLET + "leaflet.css")
            connections.append("https://kaz-mio-family-trip-search.oqdsfy.workers.dev")
            # The search providers use changing HTTPS image CDNs. No scripts from them.
            images.append("https:")
        if page == "contact":
            frames.extend(["https://docs.google.com", "https://accounts.google.com"])
        if page in EMBEDS:
            frames.append("'self'")
        if ".a8.net/" in html:
            images.append("https://*.a8.net")
        if "moshimo.com/" in html or "dn.msmstatic.com/site/cardlink/" in html:
            images.extend(["https://*.moshimo.com", "https://*.msmstatic.com",
                           "https://m.media-amazon.com", "https://thumbnail.image.rakuten.co.jp"])
        if "dn.msmstatic.com/site/cardlink/" in html:
            scripts.append(CARD_SCRIPT)
            connections.extend(["https://*.moshimo.com", "https://*.msmstatic.com"])
            frames.extend(["https://*.moshimo.com", "https://*.msmstatic.com"])

    rules = [
        "default-src 'none'", "base-uri 'none'", "object-src 'none'",
        "form-action 'self'" if parsed.form and not offline else "form-action 'none'",
        directive("script-src", scripts), "script-src-attr 'none'", "worker-src 'none'",
        directive("style-src", styles), directive("font-src", fonts),
        directive("img-src", images), directive("media-src", media),
        directive("connect-src", connections), directive("frame-src", frames),
    ]
    return '<meta http-equiv="Content-Security-Policy" content="' + "; ".join(rules) + '">'


def render(page, html):
    # Path.read_text normalizes CRLF to LF, as the browser does before hashing.
    parsed = Scripts()
    parsed.feed(html)
    parsed.close()
    if parsed.inline or parsed.policies > 1 or parsed.policies != len(META.findall(html)):
        raise ValueError("unclosed script or unexpected CSP markup")
    head = HEAD.search(html)
    if not head:
        raise ValueError("expected UTF-8 declaration first in head")
    # A previous policy must not keep permissions alive after a resource is removed.
    meta = policy(page, META.sub("", html), parsed)
    if parsed.policies:
        old = META.search(html)
        # The standalone tools have a compact head with viewport and referrer first.
        if old.start() < head.end() or re.search(r'<(?!meta\b)', html[head.end():old.start()], re.I):
            raise ValueError("place CSP after charset, before all resources")
        return html[:old.start()] + meta + html[old.end():]
    return html[:head.end()] + meta + (head[2] or "") + html[head.end():]


def pages(root=ROOT):
    for path in sorted(root.rglob("*.html")):
        relative = path.relative_to(root)
        if any(p.startswith(".") or p == "node_modules" for p in relative.parts):
            continue
        html = path.read_text(encoding="utf-8")
        if (path.parent == root and re.fullmatch(r"google[a-f0-9]+\.html", path.name)
                and html.strip() == "google-site-verification: " + path.name):
            continue
        try:
            yield path, html, render(relative.with_suffix("").as_posix(), html)
        except ValueError as error:
            raise ValueError(f"{relative}: {error}") from error


def main():
    cmd = argparse.ArgumentParser(description=__doc__)
    cmd.add_argument("--write", action="store_true")
    args = cmd.parse_args()
    count = 0
    stale = []
    for path, html, updated in pages():
        count += 1
        if html != updated:
            if args.write:
                path.write_text(updated, encoding="utf-8")
            else:
                stale.append(path.relative_to(ROOT).as_posix())
    if not count:
        raise SystemExit("No HTML pages found")
    if stale:
        raise SystemExit("Review scripts, then run python scripts/sync_privacy_csp.py --write for " + ", ".join(stale))
    print(f"CSP OK for {count} pages")


if __name__ == "__main__":
    main()
