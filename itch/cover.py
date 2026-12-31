"""Makes cover.png for the itch.io page (630 x 500) from the game's paintings. Run: python itch/cover.py"""
import math
from pathlib import Path

from PIL import Image, ImageDraw, ImageEnhance, ImageFilter, ImageFont

ROOT = Path(__file__).resolve().parent.parent
PAINTINGS = ROOT / 'art/bad-trip/img'
TITLE_FONT = ROOT / 'art/bad-trip/fonts/WorkSans-900.woff2'
SIZE = (630, 500)
DETAIL = 2  # drawn at twice the size, then made smaller, for smooth edges
GOLD, PLUM = '#ffe04a', '#2b1238'


def painting(name, width, turn=0):
    image = Image.open(PAINTINGS / f'{name}.webp').convert('RGBA')
    width *= DETAIL
    image = image.resize((width, round(width * image.height / image.width)), Image.LANCZOS)
    return image.rotate(turn, Image.BICUBIC, expand=True)


def place(cover, image, x, y, shadow=10):
    """Puts an image with its centre at x, y, over a soft shadow."""
    left, top = round(x * DETAIL - image.width / 2), round(y * DETAIL - image.height / 2)
    if shadow:
        room = shadow * DETAIL * 3
        dark = Image.new('RGBA', (image.width + 2 * room, image.height + 2 * room))
        dark.paste((16, 5, 24, 210), (room, room), image.getchannel('A'))
        dark = dark.filter(ImageFilter.GaussianBlur(shadow * DETAIL / 2))
        layer = Image.new('RGBA', cover.size)
        layer.paste(dark, (left - room, top - room + shadow * DETAIL // 2))
        cover.alpha_composite(layer)
    layer = Image.new('RGBA', cover.size)
    layer.paste(image, (left, top))
    cover.alpha_composite(layer)


def write(cover, text, x, y, size, colour):
    font = ImageFont.truetype(str(TITLE_FONT), size * DETAIL)
    ImageDraw.Draw(cover).text((x * DETAIL, y * DETAIL), text, font=font, fill=colour, anchor='mm')


def background():
    maze = Image.open(PAINTINGS / 'worlds/cubicle-4.webp').convert('RGB')
    height = round(maze.width * SIZE[1] / SIZE[0])
    maze = maze.crop((0, 90, maze.width, 90 + height)).resize((SIZE[0] * DETAIL, SIZE[1] * DETAIL), Image.LANCZOS)
    return ImageEnhance.Brightness(maze).enhance(.8).convert('RGBA')


def framed(portrait, width, turn):
    picture = painting(portrait, width)
    frame = painting('ui/portrait-frame', round(width * 1.18))
    frame.alpha_composite(picture, ((frame.width - picture.width) // 2, (frame.height - picture.height) // 2))
    frame.alpha_composite(painting('ui/portrait-frame', round(width * 1.18)))
    return frame.rotate(turn, Image.BICUBIC, expand=True)


def clock(cover, x, y, width):
    place(cover, painting('ui/clock-face', width), x, y)
    for index in range(10):
        angle = index / 10 * 2 * math.pi - math.pi / 2
        eye = painting('ui/eye-1', round(width * .24))
        place(cover, eye, x + .435 * width * math.cos(angle), y + .435 * width * math.sin(angle), shadow=0)
    write(cover, '10', x, y, round(width * .36), PLUM)


def main():
    cover = background()
    place(cover, painting('mouth/bite-8', 440), 315, 236, shadow=18)
    write(cover, 'RAT', 315, 176, 112, GOLD)
    write(cover, 'RACE', 315, 276, 112, GOLD)
    place(cover, framed('spouses/spouse-02', 104, 9), 76, 96)
    place(cover, painting('icons/coin-gain', 112, -14), 556, 92)
    place(cover, painting('icons/time-cost', 122, 8), 70, 392)
    place(cover, framed('kids/kid-04-child', 96, -8), 558, 398)
    clock(cover, 315, 420, 140)
    cover.convert('RGB').resize(SIZE, Image.LANCZOS).save(ROOT / 'itch/cover.png', optimize=True)


if __name__ == '__main__':
    main()
