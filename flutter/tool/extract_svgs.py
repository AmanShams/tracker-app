import re, os, pathlib

root = pathlib.Path(r"C:/Users/aman/Home/MySpace/tracker")
src = root / "components" / "icons"
dst = root / "flutter" / "assets" / "icons"
dst.mkdir(parents=True, exist_ok=True)

# .tsx filename -> asset filename (strip -icon)
count = 0
for f in sorted(src.glob("*.tsx")):
    text = f.read_text(encoding="utf-8")
    m = re.search(r"const XML = `(.+?)`;", text, re.S)
    if not m:
        print("NO XML:", f.name)
        continue
    svg = m.group(1).strip()
    # Some files may escape backticks; unescape common sequences
    svg = svg.replace("\\`", "`")
    out_name = f.name.replace("-icon.tsx", ".svg")
    (dst / out_name).write_text(svg, encoding="utf-8")
    count += 1
    print("OK:", out_name, len(svg))

print("total:", count)
