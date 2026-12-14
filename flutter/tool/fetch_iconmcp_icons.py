"""Fetch the fallback category icons from IconMCP (https://iconmcp.com/mcp).

Keys mirror `CategoryIcon` in `lib/widgets/category_icon.dart`. Each icon is
saved as `assets/icons/gen/<key>.svg` with a single ink colour, so the app can
tint it with the category colour.

Run from `flutter/`:  python tool/fetch_iconmcp_icons.py
"""

import json
import os
import urllib.request

ENDPOINT = "https://iconmcp.com/mcp"
OUT_DIR = os.path.join("assets", "icons", "gen")

# key used by the app -> plain-words query for the icon library
QUERIES = {
    "cash-outline": "cash banknote stack",
    "wallet-outline": "wallet",
    "laptop-outline": "laptop",
    "desktop-outline": "desktop computer monitor",
    "cloud-outline": "cloud",
    "briefcase-outline": "briefcase",
    "bus-outline": "bus",
    "car-outline": "car",
    "train-outline": "train",
    "airplane-outline": "airplane",
    "home-outline": "house",
    "construct-outline": "wrench",
    "hammer-outline": "hammer",
    "water-outline": "water drop",
    "heart-outline": "heart",
    "fast-food-outline": "burger",
    "pizza-outline": "pizza",
    "cafe-outline": "coffee cup",
    "cart-outline": "shopping cart",
    "shirt-outline": "t-shirt",
    "pricetag-outline": "price tag",
    "medical-outline": "medical cross",
    "fitness-outline": "heart pulse",
    "barbell-outline": "dumbbell",
    "school-outline": "graduation cap",
    "book-outline": "open book",
    "game-controller-outline": "game controller",
    "film-outline": "film clapper",
    "receipt-outline": "receipt",
    "card-outline": "credit card",
    "list-outline": "checklist list",
    "people-outline": "two people",
    "gift-outline": "gift box",
    "swap-horizontal-outline": "swap arrows",
    "repeat-outline": "repeat arrows",
    "sparkles-outline": "sparkles",
    "diamond-outline": "diamond",
    "headset-outline": "headset headphones",
    "wifi-outline": "wifi",
    "flash-outline": "lightning bolt",
    "help-circle-outline": "question mark circle",
    "notifications-outline": "bell",
    "shapes-outline": "shapes",
    "coins-outline": "coins stack",
    "tag-outline": "tag label",
}

# keys pinned to one exact icon, when the first search hit is a poor match
EXACT = {
    "water-outline": "droplet",
    "cafe-outline": "takeaway-coffee",
    "headset-outline": "headphones",
    "wifi-outline": "wifi",
    "film-outline": "clapperboard",
    "swap-horizontal-outline": "arrow-swap-adjacent",
    "gift-outline": "gift",
}

_counter = 0


def rpc(method, params=None):
    global _counter
    _counter += 1
    body = {"jsonrpc": "2.0", "id": _counter, "method": method}
    if params is not None:
        body["params"] = params
    data = json.dumps(body).encode()
    req = urllib.request.Request(
        ENDPOINT,
        data=data,
        headers={
            "Content-Type": "application/json",
            "Accept": "application/json, text/event-stream",
            "User-Agent": "Mozilla/5.0 (icon fetch script)",
        },
    )
    with urllib.request.urlopen(req, timeout=60) as res:
        return json.loads(res.read().decode())


def call(name, args):
    res = rpc("tools/call", {"name": name, "arguments": args})
    text = res["result"]["content"][0]["text"]
    if text.lstrip().startswith("{"):
        return json.loads(text)
    return {"svg": text}


def main():
    os.makedirs(OUT_DIR, exist_ok=True)
    used = {}
    for key, query in QUERIES.items():
        hits = call("search_icons", {"query": query, "limit": 5}).get("results", [])
        if not hits:
            print(f"{key}: NO RESULT for '{query}'")
            continue
        # first hit that is not already used by another key
        pick = next((h for h in hits if h["name"] not in used), hits[0])
        if key in EXACT:
            pick = next(
                (h for h in hits if h["name"] == EXACT[key]),
                {"name": EXACT[key], "label": EXACT[key]},
            )
        name = pick["name"]
        svg = call(
            "get_icon",
            {
                "name": name,
                "format": "svg",
                "style": "outline",
                "size": 24,
                "stroke": 1.5,
                "color": "#111111",
            },
        )
        text = svg.get("svg") if isinstance(svg, dict) else svg
        if not text:
            print(f"{key}: no svg for {name}")
            continue
        # flutter_svg has no CSS `color` support: bake the ink in.
        text = (
            text.replace('stroke="currentColor"', 'stroke="#111111"')
            .replace('fill="currentColor"', 'fill="#111111"')
            .replace(' color="#111111"', "")
            .strip()
        )
        path = os.path.join(OUT_DIR, f"{key}.svg")
        with open(path, "w", encoding="utf-8") as handle:
            handle.write(text + "\n")
        used[name] = key
        print(f"{key} <- {name} ({pick.get('label')})")


if __name__ == "__main__":
    main()
