"""documentation/commands.html to PDF. Needs: pip install playwright && playwright install chromium"""
from pathlib import Path

from playwright.sync_api import sync_playwright

d = Path("documentation").resolve()
with sync_playwright() as p:
    b = p.chromium.launch(); g = b.new_page(); g.goto(f"file://{d}/commands.html")
    g.pdf(path=str(d / "PRISM_Commands.pdf"), prefer_css_page_size=True, print_background=True); b.close()
