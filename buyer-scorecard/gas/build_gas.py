"""Build the Google Apps Script version of the Home Scorecard page.

Usage: python3 gas/build_gas.py [sample-dir]
Put your images in assets/: logo.png (team logo), rlp.jpg (brokerage logo), head.jpg (your headshot).
Any missing image is left blank.
Writes:
  gas/dist/Index.html    paste into the Apps Script project's "Index" file
  gas/dist/Code.gs       copy of Code.gs, for pasting
  gas/dist/preview.html  opens locally with sample data (add #p1, #p2 or #agent)
"""
import base64, json, pathlib, re, shutil, sys

gas = pathlib.Path(__file__).parent
assets = gas.parent / "assets"
dist = gas / "dist"
dist.mkdir(exist_ok=True)

def data_uri(name):
    if not (assets / name).exists():
        return ""
    mime = "image/png" if name.endswith(".png") else "image/jpeg"
    return "data:" + mime + ";base64," + base64.b64encode((assets / name).read_bytes()).decode()

html = (gas / "Index.template.html").read_text()
html = (html.replace("__LOGO__", data_uri("logo.png"))
            .replace("__RLP__", data_uri("rlp.jpg"))
            .replace("__HEAD__", data_uri("head.jpg")))
html = re.sub(r'<img[^>]*src=""[^>]*>', '', html)  # leave out any image you haven't added

# Apps Script strips anything after "//" in scripts (it treats it as a comment, even inside
# template strings), so the page code must never contain "//" outside a comment line.
script = html[html.index("<script>\n(() => {"):]
bad = [l for l in script.splitlines() if "//" in l and not l.strip().startswith("//")]
if bad:
    sys.exit("page code has '//' outside a comment (Apps Script would cut it): " + bad[0][:80])

# Keep the file pure ASCII so nothing gets mangled: \uXXXX inside scripts, &#x...; in HTML.
def ascii_safe(text):
    out, in_script = [], False
    for part in re.split(r"(<script[^>]*>|</script>)", text):
        if part.startswith("<script"):
            in_script = True; out.append(part); continue
        if part == "</script>":
            in_script = False; out.append(part); continue
        if in_script:
            out.append("".join(c if ord(c) < 128 else "\\u%04x" % ord(c) for c in part))
        else:
            out.append("".join(c if ord(c) < 128 else "&#x%x;" % ord(c) for c in part))
    return "".join(out)

html = ascii_safe(html)
(dist / "Index.html").write_text(html.replace("__MOCK__", "null"))
shutil.copy(gas / "Code.gs", dist / "Code.gs")

# Local preview with sample data.
sample = pathlib.Path(sys.argv[1]) if len(sys.argv) > 1 else None
mock = {"cfg": {}, "homes": {}, "scores": {}}
if sample and sample.exists():
    for f in sample.glob("*.json"):
        if "__" not in f.name:
            continue
        coll, doc = f.stem.split("__", 1)
        body = json.loads(f.read_text())
        if coll == "config":
            mock["cfg"] = body
        elif coll in ("homes", "scores"):
            mock[coll][doc] = body
preview = html.replace("__MOCK__", json.dumps(mock).replace("</", "<\\/")).replace('data-k="<?= token ?>"', 'data-k="preview"')
(dist / "preview.html").write_text(preview)
print(dist)

# Shareable demo: the preview plus a small bar to switch between the two buyers and the agent view.
demo_bar = """<style>
.demo-bar{background:#151516;color:#fff;font:400 13px Jost,Arial,sans-serif;padding-block:10px;padding-left:max(16px,env(safe-area-inset-left,0px));padding-right:max(16px,env(safe-area-inset-right,0px));display:flex;gap:8px;align-items:center;flex-wrap:wrap}
.demo-bar b{font-weight:700;margin-right:4px}
.demo-bar button{appearance:none;border:1px solid #555;background:transparent;color:#fff;font:400 12px Jost,Arial,sans-serif;letter-spacing:.12em;text-transform:uppercase;padding:6px 12px;border-radius:999px;cursor:pointer}
.demo-bar button[aria-pressed="true"]{background:#cf1f29;border-color:#cf1f29}
.demo-bar span{color:#bbb;flex-basis:100%}
</style>
<div class="demo-bar" role="region" aria-label="Demo controls"><b>Demo</b>View as
<button type="button" data-demo="p1" aria-pressed="true">Jordan (buyer)</button>
<button type="button" data-demo="p2" aria-pressed="false">Casey (buyer)</button>
<button type="button" data-demo="agent" aria-pressed="false">Agent</button>
<span>Sample buyers and made-up homes. Try scoring a home. Changes are not saved.</span></div>
<script>
window.__previewRole = "p1";
document.addEventListener("click", function(e){
  var b = e.target.closest("[data-demo]"); if(!b) return;
  window.__previewRole = b.dataset.demo;
  document.querySelectorAll("[data-demo]").forEach(function(x){ x.setAttribute("aria-pressed", String(x===b)); });
  document.querySelectorAll(".tab")[0].click();
  document.dispatchEvent(new Event("visibilitychange"));
});
</script>
"""
demo = preview.replace("<title>Home Scorecard</title>", "<title>Home Scorecard Demo</title>", 1)
demo = demo.replace('<header class="brand">', demo_bar + '<header class="brand">', 1)
(dist / "demo.html").write_text(demo)
