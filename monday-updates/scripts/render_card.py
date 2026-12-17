#!/usr/bin/env python3
"""Render the weekly listing stats card (PNG) from a JSON file.

Usage: python3 render_card.py data.json out.png

Needs Google Chrome installed (used in headless mode to take the screenshot).
Put your logo next to this script as logo.png (and your brokerage logo as brokerage.png, optional).
Any field left out or null is simply not shown. Never fill in numbers you didn't collect.

JSON fields:
  agent ("Your Name, Your Brokerage"), address, week_of ("Nov 2, 2026"), list_price (int), dom (int), sample (bool, optional)
  showings, showings_prev, oh_visitors, oh_note, rca_views, rca_views_prev
  rca_fav, rca_dir, iguide, social
  Any tile field above can take "<field>_prev" (last week's value) to show a "vs last week" badge.
  MLS (your board's hit counters, totals since listing except mls_14d):
  mls_portals, mls_client_views, mls_fav, mls_poss, mls_published, mls_14d, mls_agent_views
  comps: [{address, status: "Active"|"Pending"|"Sold", price, dom, note, sold_date}]
"""
import html
import json
import re
import subprocess
import sys
import tempfile
from pathlib import Path

CHROME = "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"
HERE = Path(__file__).resolve().parent
TEMPLATE = HERE / "card-template.html"
LOGO = HERE / "brokerage.png"   # optional
TEAM_LOGO = HERE / "logo.png"
# Rendered at 3x (1920 px wide) and shown at 600 px in the email, so it stays sharp on phones and Retina screens.
SCALE = 3


def e(v):
    return html.escape(str(v))


def money(v):
    return f"${v:,.0f}"


def num(v):
    return f"{v:,}"


def change_badge(cur, prev, pct=False, short=False):
    if cur is None or prev is None:
        return ""
    diff = cur - prev
    if diff == 0:
        return f'<span class="chg flat">{"No change" if short else "Same as last week"}</span>'
    arrow, cls = ("▲", "chg up") if diff > 0 else ("▼", "chg down")
    if pct and prev:
        txt = f"{abs(diff) / prev:.0%}"
    else:
        txt = num(abs(diff))
    sign = "+" if diff > 0 else "\u2212"
    return f'<span class="{cls}"><b><i>{arrow}</i>{sign}{txt}</b> {"this week" if short else "vs last week"}</span>'


def hero(d):
    tiles = []
    if d.get("showings") is not None:
        tiles.append((d["showings"], "Showings this week", change_badge(d["showings"], d.get("showings_prev"))))
    if d.get("oh_visitors") is not None:
        note = f'<span class="chg flat">{e(d["oh_note"])}</span>' if d.get("oh_note") else ""
        tiles.append((d["oh_visitors"], "Open house visitors", note))
    elif d.get("iguide") is not None:
        tiles.append((d["iguide"], "Virtual tour views", change_badge(d["iguide"], d.get("iguide_prev"))))
    if d.get("rca_views") is not None:
        tiles.append((d["rca_views"], "Realtor.ca views", change_badge(d["rca_views"], d.get("rca_views_prev"), pct=True)))
    if not tiles:
        return ""
    cells = "".join(f'<div class="stat"><div class="l">{l}</div><div class="n">{num(n)}</div>{b}</div>' for n, l, b in tiles)
    return f'<div class="hero" style="grid-template-columns:repeat({len(tiles)},1fr)">{cells}</div>'


def online(d):
    items = [
        ("MLS", "mls_portals", "In buyers' MLS portals"),
        ("MLS", "mls_client_views", "Buyer portal views"),
        ("MLS", "mls_fav", "Buyer favourites"),
        ("MLS", "mls_poss", "Marked as a possibility"),
        ("MLS", "mls_published", "Times agents sent it to buyers"),
        ("MLS", "mls_14d", "Unique views, last 14 days"),
        ("MLS", "mls_agent_views", "Agent views"),
        ("Realtor.ca", "rca_fav", "Favourites"),
        ("Realtor.ca", "rca_dir", "Direction requests"),
        ("iGuide", "iguide", "Virtual tour views"),
        ("Social", "social", "Impressions"),
    ]
    # The hero row already shows iGuide views when there's no open house, so don't repeat it here.
    skip = {"iguide"} if d.get("oh_visitors") is None else set()
    # Each tile shows its change vs last week when "<field>_prev" is given (from the weekly numbers log).
    cells = [(s, d[k], l, change_badge(d[k], d.get(f"{k}_prev"), short=True)) for s, k, l in items if d.get(k) is not None and k not in skip]
    if d.get("rca_views") is not None and d.get("iguide") is not None:
        cells.append(("Total", d["rca_views"] + d["iguide"], "Online views (Realtor.ca + iGuide)", ""))
    if not cells:
        return ""
    cols = 4 if len(cells) % 4 == 0 or len(cells) > 6 else 3
    # Stretch the last cell across any empty slots so the grid has no gaps.
    span = cols - len(cells) % cols + 1 if len(cells) % cols else 1
    wide = f' style="grid-column:span {span}"' if span > 1 else ""
    body = "".join(
        f'<div class="cell{" c0" if i % cols == 0 else ""}"{wide if i == len(cells) - 1 else ""}>'
        f'<div class="src">{s}</div><div class="n">{num(n)}</div><div class="l">{l}</div>{b}</div>'
        for i, (s, n, l, b) in enumerate(cells))
    note = ""
    if any(d.get(k) is not None for _, k, _ in items if k.startswith("mls_")):
        note = '<div class="gnote">MLS figures are totals since listing, except the 14-day views.</div>'
    return f'<h2>Buyer interest online</h2><div class="grid" style="grid-template-columns:repeat({cols},1fr)">{body}</div>{note}'


def market(d):
    comps = [c for c in d.get("comps") or [] if c.get("price")]
    if not comps or not d.get("list_price"):
        return ""
    pts = [(c["price"], "sold" if c["status"].lower() == "sold" else "",
            f'Sold {c["sold_date"]}' if c["status"].lower() == "sold" and c.get("sold_date") else c["status"].title()) for c in comps]
    pts.append((d["list_price"], "you", "Your home"))
    lo, hi = min(p for p, _, _ in pts), max(p for p, _, _ in pts)
    span = (hi - lo) or 1
    # Labels for points too close to the seller's home, or to a labelled neighbour, are hidden so they don't overlap.
    # The table below still lists every comp.
    gap = 0.16
    you_x = (d["list_price"] - lo) / span
    shown, last = [], None
    for p, cls, t in sorted(pts):
        x = (p - lo) / span
        show = cls == "you" or (abs(x - you_x) >= gap and (last is None or x - last >= gap))
        if show and cls != "you":
            last = x
        shown.append((p, cls, t, x, show))
    dots = "".join(
        f'<div class="pt {cls}" style="left:{x * 100:.1f}%"><div class="p">{money(p) if show else ""}</div><div class="dot"></div><div class="t">{e(t) if show else ""}</div></div>'
        for p, cls, t, x, show in shown
    )
    rows = ""
    for c in sorted(comps, key=lambda c: (c["status"].lower() != "sold", c["price"])):
        sold = c["status"].lower() == "sold"
        tag = f'<span class="tag{" s" if sold else ""}">{e(c["status"])}</span>'
        dom = f'{c["dom"]} days' if c.get("dom") is not None else ""
        rows += f'<tr><td>{e(c["address"])}</td><td>{tag}</td><td class="note">{e(c.get("note") or "")}</td><td class="num">{money(c["price"])}</td><td class="num">{dom}</td></tr>'
    return f'<h2>Where you sit in the market</h2><div class="scale"><div class="track"></div>{dots}</div><table>{rows}</table>'


def build(d):
    meta = [f'Week of <b>{e(d["week_of"])}</b>']
    if d.get("list_price"):
        meta.append(f'Listed at <b>{money(d["list_price"])}</b>')
    if d.get("dom") is not None:
        meta.append(f'<b>{d["dom"]}</b> days on market')
    page = TEMPLATE.read_text()
    subs = {
        "{{LOGO}}": f'<img src="{LOGO.as_uri()}" alt="">' if LOGO.exists() else "",
        "{{TEAMLOGO}}": f'<img class="teamlogo" src="{TEAM_LOGO.as_uri()}" alt="">' if TEAM_LOGO.exists() else "",
        "{{AGENT}}": e(d.get("agent", "")),
        "{{SAMPLE}}": '<div class="sample">SAMPLE DATA</div>' if d.get("sample") else "",
        "{{ADDRESS}}": e(d["address"]),
        "{{META}}": '<i class="sep">·</i>'.join(meta),
        "{{HERO}}": hero(d),
        "{{ONLINE}}": online(d),
        "{{MARKET}}": market(d),
    }
    for k, v in subs.items():
        page = page.replace(k, v)
    return page


def chrome(*args):
    return subprocess.run([CHROME, "--headless=new", "--disable-gpu", "--hide-scrollbars", *args],
                          capture_output=True, text=True, timeout=60)


def main():
    data = json.loads(Path(sys.argv[1]).read_text())
    out = Path(sys.argv[2]).resolve()
    with tempfile.TemporaryDirectory() as tmp:
        page = Path(tmp) / "card.html"
        page.write_text(build(data))
        # First pass measures the page height so the PNG has no empty space below the footer.
        dom = chrome("--window-size=640,2000", "--virtual-time-budget=4000", "--dump-dom", page.as_uri()).stdout
        m = re.search(r'data-h="(\d+)"', dom)
        height = int(m.group(1)) + 24 if m else 1100
        chrome(f"--force-device-scale-factor={SCALE}", f"--window-size=640,{height}", "--virtual-time-budget=4000",
               f"--screenshot={out}", page.as_uri())
    print(out)


if __name__ == "__main__":
    main()
