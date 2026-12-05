"""Regenerate the JSON data files that some tools load, from Sam's local GitHub Library.

    python build_data.py      # then python build.py

Reads:
  GITHUBS/index.json                                   (repo metadata saved by the GitHub Library app)
  GITHUBS/HubSpot/sample-workflow-custom-code/code     (Apache-2.0 samples by HubSpot)
Writes:
  assets/data/mcp-servers.json
  assets/data/claude-skills.json
  assets/data/oss-alternatives.json
  assets/data/hubspot-workflow-code.json

Only public metadata is published: repo name, GitHub description, stars, language, URL.
"""
import json
import re
from datetime import date
from pathlib import Path

ROOT = Path(__file__).parent
LIB = Path.home() / "OneDrive" / "Desktop" / "GITHUBS"
OUT = ROOT / "assets" / "data"
SKIP_OWNERS = {"samcbarth"}

EMOJI = re.compile("[\U00010000-\U0010FFFF☀-➿️‍]")


def clean(s):
    s = re.sub(r":[a-z0-9_+-]+:", "", EMOJI.sub("", s or ""))
    s = s.replace("—", ", ").replace("–", "-")
    return re.sub(r"\s+", " ", s).strip(" -|,")


def row(x, extra=None):
    r = {"name": x["fullName"], "desc": clean(x.get("description")), "stars": x.get("stars") or 0,
         "lang": x.get("language") or "", "url": x["htmlUrl"]}
    if extra:
        r.update(extra)
    return r


def save(name, items, note):
    items.sort(key=lambda r: -r["stars"])
    OUT.mkdir(parents=True, exist_ok=True)
    (OUT / name).write_text(json.dumps({"updated": date.today().isoformat(), "note": note, "items": items},
                                       ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    print(f"{name}: {len(items)}")


ALT = re.compile(r"(?:open[- ]source|self[- ]hosted|free|privacy[- ]\w+|local[- ]first)?\s*alternative (?:to|for) ([A-Z][\w.&+' -]{1,40}?)(?:[,.;:(!]| and | with | that | built | for | in |$)", re.I)


ALT2 = re.compile(r"(?:open[- ]source|self[- ]hosted|free) ([A-Z][\w.]{1,30}) alternative")


def main():
    idx = json.loads((LIB / "index.json").read_text(encoding="utf-8"))
    seen = set()
    repos = []
    for x in idx:
        if x["owner"].lower() in SKIP_OWNERS or x["fullName"] in seen or not x.get("description"):
            continue
        seen.add(x["fullName"])
        repos.append(x)

    mcp = [row(x) for x in repos
           if re.search(r"\bmcp\b|model context protocol", (x.get("description") or "") + " " + x["repo"], re.I)]
    save("mcp-servers.json", mcp, "Repos whose name or description mentions MCP (Model Context Protocol).")

    skills = [row(x) for x in repos
              if re.search(r"claude code|agent skills?|\bskills? for (claude|ai agents)", x.get("description") or "", re.I)
              and not re.search(r"\bmcp\b", x.get("description") or "", re.I)]
    save("claude-skills.json", skills, "Repos that describe themselves as Claude Code skills, plugins or agent skill packs.")

    alts = []
    for x in repos:
        desc = x.get("description") or ""
        target = ""
        m = ALT.search(desc) or ALT2.search(desc)
        if m:
            t = m.group(1).strip().rstrip(".")
            if len(t) > 1 and t[0].isupper() and t.lower() not in {"the", "a", "an", "any"}:
                target = t
        if target or "selfhost" in (x.get("categories") or []):
            alts.append(row(x, {"alt": target}))
    save("oss-alternatives.json", alts,
         "Repos whose GitHub description names a product they replace, plus self-hostable apps from the library.")

    samples = LIB / "HubSpot" / "sample-workflow-custom-code" / "code" / "samples"
    code = []
    for f in sorted(samples.iterdir()):
        src = f.read_text(encoding="utf-8").replace("\r\n", "\n")
        head = ""
        m = re.match(r"\s*/\*\*?(.*?)\*/", src, re.S) if f.suffix == ".js" else re.match(r'\s*"""(.*?)"""', src, re.S)
        if m:
            head = " ".join(l.strip(" *#") for l in m.group(1).splitlines() if l.strip(" *#"))
        elif f.suffix == ".py":
            head = " ".join(l.strip("# ") for l in src.splitlines()[:6] if l.startswith("#"))
        title = f.stem.replace("-", " ").replace("_", " ").strip().capitalize()
        code.append({"file": f.name, "title": title, "lang": "Python" if f.suffix == ".py" else "Node.js",
                     "desc": clean(head)[:400], "code": src,
                     "url": f"https://github.com/HubSpot/sample-workflow-custom-code/blob/main/samples/{f.name}"})
    (OUT / "hubspot-workflow-code.json").write_text(json.dumps(
        {"updated": date.today().isoformat(), "license": "Apache-2.0",
         "source": "https://github.com/HubSpot/sample-workflow-custom-code", "items": code},
        ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    print(f"hubspot-workflow-code.json: {len(code)}")


if __name__ == "__main__":
    main()
