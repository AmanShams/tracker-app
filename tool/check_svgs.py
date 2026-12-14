"""Check that every icon SVG in the Flutter app is valid XML."""

import glob
import os
import xml.etree.ElementTree as ET

folder = os.path.join("flutter", "assets", "icons")
files = sorted(glob.glob(os.path.join(folder, "**", "*.svg"), recursive=True))
bad = []
for path in files:
    try:
        ET.parse(path)
    except Exception as error:  # noqa: BLE001
        bad.append((os.path.basename(path), str(error)))

print(f"{len(files)} files, {len(bad)} broken")
for name, error in bad:
    print(name, error)
