"""Builds RatRace-web.zip for itch.io, with only the files the game loads.

Run from anywhere: python itch/build.py
The list is worked out from index.html, the stylesheets and the picture list, so new files come along by themselves.
"""
import re
import sys
import zipfile
from pathlib import Path, PurePosixPath

ROOT = Path(__file__).resolve().parent.parent
ZIP_PATH = ROOT / 'itch' / 'RatRace-web.zip'
ART = 'art/bad-trip/'

# In the picture list, but the game never shows them.
UNUSED_PICTURES = ('img/her/', 'img/icons/tail-loop-time.webp', 'img/icons/still-costs-hand.webp')


def read(path):
    return (ROOT / path).read_text(encoding='utf-8')


def resolve(folder, address):
    """Turns an address like ../art/x.webp in a file in `folder` into a path from the root."""
    parts = []
    for part in PurePosixPath(folder, address).parts:
        if part == '..':
            parts.pop()
        else:
            parts.append(part)
    return '/'.join(parts)


def files_the_game_loads():
    page = read('index.html')
    scripts = re.findall(r'<script src="([^"]+)"', page)
    stylesheets = re.findall(r'<link rel="stylesheet" href="([^"]+)"', page)
    from_styles = [resolve(PurePosixPath(sheet).parent, address)
                   for sheet in stylesheets for address in re.findall(r"url\('([^']+)'\)", read(sheet))]
    pictures = [ART + file for file in re.findall(r"'(img/[^']+)'", read(ART + 'pictures.js'))
                if not file.startswith(UNUSED_PICTURES)]
    return sorted({'index.html', *scripts, *stylesheets, *from_styles, *pictures})


def main():
    files = files_the_game_loads()
    missing = [file for file in files if not (ROOT / file).is_file()]
    if missing:
        sys.exit('Not built. These files are missing:\n' + '\n'.join(missing))
    with zipfile.ZipFile(ZIP_PATH, 'w', zipfile.ZIP_DEFLATED) as archive:
        for file in files:
            archive.write(ROOT / file, file)
    print(f'{ZIP_PATH}: {len(files)} files, {ZIP_PATH.stat().st_size / 1e6:.1f} MB')


if __name__ == '__main__':
    main()
