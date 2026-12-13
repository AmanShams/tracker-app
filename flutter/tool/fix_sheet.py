import pathlib
p = pathlib.Path('lib/features/add_tx/add_tx_sheet.dart')
t = p.read_text()
old = "          }),\n        ],\n      ),\n    ),\n  );\n}"
new = "          }),\n        ],\n      ),\n    ),\n    ),\n  );\n}"
# The success sheet ends with ... Column, Padding, Material wraps. Original ending before wrapper:
# Builder }), ], ), ), );  -> needs one extra ) for Material.
candidates = [
    "          }),\r\n        ],\r\n      ),\r\n    ),\r\n  );\r\n}",
    "          }),\n        ],\n      ),\n    ),\n  );\n}",
]
found = None
for c in candidates:
    if c in t:
        found = c
        break
print("found add_tx:", found is not None)
if found:
    t = t.replace(found, found.replace("\n  );", "\n    ),\n  );", 1) if "\r\n" not in found else found.replace("\r\n  );", "\r\n    ),\r\n  );", 1), 1)
    p.write_text(t)

p2 = pathlib.Path('lib/features/home/balance_card.dart')
t2 = p2.read_text()
print("has loaded guard:", "if (loaded)" in t2)
old2 = "              if (loaded)\r\n                Row("
if old2 not in t2:
    old2 = "              if (loaded)\n                Row("
new2 = "              Row("
if old2 in t2:
    t2 = t2.replace(old2, new2, 1)
    print("guard replaced")

import re
pattern = r"              else\r?\n                Container\(\r?\n                  width: 170,\r?\n                  height: 46,\r?\n                  margin: const EdgeInsets\.only\(top: 6, bottom: 8\),\r?\n                  decoration: BoxDecoration\(\r?\n                    color: colors\.border,\r?\n                    borderRadius: BorderRadius\.circular\(12\),\r?\n                  \),\r?\n                \),\r?\n"
t2n, n = re.subn(pattern, "", t2)
print("placeholder removed:", n)
p2.write_text(t2n)
print("ok")
