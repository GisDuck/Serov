"""Assemble the static website in dist/ from the files in web/."""

import json
from pathlib import Path
from shutil import copy2, copytree


ROOT = Path(__file__).resolve().parent
DIST = ROOT / "dist"


def main():
    catalog = json.loads((ROOT / "collection.json").read_text(encoding="utf-8"))
    encoded = json.dumps(catalog, ensure_ascii=False, indent=2)
    (ROOT / "collection-data.js").write_text(f"const works = {encoded};\n", encoding="utf-8")

    DIST.mkdir(exist_ok=True)
    for name in ("index.html", "favicon.ico", "styles.css", "app.js", "collection.json", "collection-data.js", "edition-data.js"):
        copy2(ROOT / name, DIST / name)

    copytree(ROOT / "assets", DIST / "assets", dirs_exist_ok=True)
    print(f"{len(catalog)} records packaged in {DIST}")


if __name__ == "__main__":
    main()
