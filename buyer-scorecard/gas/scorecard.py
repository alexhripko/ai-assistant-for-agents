"""Claude's helper for the Home Scorecard web app (personal-link version).

Reads SCORECARD_URL and SCORECARD_ADMIN_KEY from the workspace .env. Never prints the key.

  python3 gas/scorecard.py list
  python3 gas/scorecard.py get <household>
  python3 gas/scorecard.py create <request.json>   # {household, title, folderId, setup:{people,type,weights,dealbreakers,agentFirst}}
  python3 gas/scorecard.py add-home <household> <home.json>
  python3 gas/scorecard.py setup <household> <setup.json>   # e.g. {"insights":[...], "insightsUpdated":"2026-11-23"}
  python3 gas/scorecard.py reset-link <household> <p1|p2|agent>
  python3 gas/scorecard.py status <household> <active|closed>
"""
import json, pathlib, sys, urllib.request

ROOT = pathlib.Path(__file__).resolve().parents[3]  # your assistant folder, if this lives in projects/buyer-scorecard/gas/

def env():
    vals = {}
    for line in (ROOT / ".env").read_text().splitlines():
        if "=" in line and not line.strip().startswith("#"):
            k, v = line.split("=", 1)
            vals[k.strip()] = v.strip().strip('"').strip("'")
    if not vals.get("SCORECARD_URL") or not vals.get("SCORECARD_ADMIN_KEY"):
        sys.exit("SCORECARD_URL and SCORECARD_ADMIN_KEY must be set in .env (see gas/INSTALL.md)")
    return vals

def call(action, **kw):
    e = env()
    body = json.dumps(dict(kw, action=action, key=e["SCORECARD_ADMIN_KEY"])).encode()
    req = urllib.request.Request(e["SCORECARD_URL"], data=body, headers={"Content-Type": "application/json"})
    # Apps Script answers a POST with a redirect; urllib follows it with a GET, which is what Google expects.
    with urllib.request.urlopen(req, timeout=60) as r:
        out = json.loads(r.read().decode())
    if not out.get("ok"):
        sys.exit("error: " + str(out.get("error")))
    return out

def load(p):
    return json.loads(pathlib.Path(p).read_text())

def main(a):
    if not a:
        sys.exit(__doc__)
    cmd = a[0]
    if cmd == "list": out = call("listHouseholds")
    elif cmd == "get": out = call("getHousehold", household=a[1])
    elif cmd == "create": out = call("createHousehold", **load(a[1]))
    elif cmd == "add-home": out = call("addHome", household=a[1], home=load(a[2]))
    elif cmd == "setup": out = call("updateSetup", household=a[1], setup=load(a[2]))
    elif cmd == "reset-link": out = call("resetLink", household=a[1], slot=a[2])
    elif cmd == "status": out = call("setStatus", household=a[1], status=a[2])
    else: sys.exit(__doc__)
    out.pop("ok", None)
    print(json.dumps(out, indent=2))

if __name__ == "__main__":
    main(sys.argv[1:])
