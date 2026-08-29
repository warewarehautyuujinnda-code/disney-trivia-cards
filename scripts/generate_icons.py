import math
import os
from PIL import Image, ImageDraw


def draw_star(draw, cx, cy, r_outer, r_inner, points, fill):
    coords = []
    for i in range(points * 2):
        angle = math.pi / points * i - math.pi / 2
        r = r_outer if i % 2 == 0 else r_inner
        coords.append((cx + r * math.cos(angle), cy + r * math.sin(angle)))
    draw.polygon(coords, fill=fill)


def draw_castle(draw, size):
    gold = (240, 196, 25, 255)
    base_y = size * 0.72
    tower_w = size * 0.10
    draw.rectangle([size * 0.42, size * 0.30, size * 0.58, base_y], fill=gold)
    draw.polygon([(size * 0.40, size * 0.30), (size * 0.60, size * 0.30), (size * 0.50, size * 0.16)], fill=gold)
    for cx in (size * 0.26, size * 0.74):
        draw.rectangle([cx - tower_w / 2, size * 0.40, cx + tower_w / 2, base_y], fill=gold)
        draw.polygon([(cx - tower_w / 2 - 4, size * 0.40), (cx + tower_w / 2 + 4, size * 0.40), (cx, size * 0.28)], fill=gold)
    draw.rectangle([size * 0.18, base_y, size * 0.82, size * 0.80], fill=gold)


def generate(size, path):
    img = Image.new('RGBA', (size, size), (0, 0, 0, 0))
    draw = ImageDraw.Draw(img)
    top = (28, 36, 80)
    bottom = (11, 18, 48)
    for y in range(size):
        t = y / size
        r = int(top[0] + (bottom[0] - top[0]) * t)
        g = int(top[1] + (bottom[1] - top[1]) * t)
        b = int(top[2] + (bottom[2] - top[2]) * t)
        draw.line([(0, y), (size, y)], fill=(r, g, b, 255))
    draw_castle(draw, size)
    draw_star(draw, size * 0.22, size * 0.20, size * 0.045, size * 0.02, 5, (247, 220, 111, 255))
    draw_star(draw, size * 0.80, size * 0.16, size * 0.03, size * 0.013, 5, (247, 220, 111, 255))
    draw_star(draw, size * 0.68, size * 0.24, size * 0.02, size * 0.009, 5, (247, 220, 111, 255))
    os.makedirs(os.path.dirname(path), exist_ok=True)
    img.convert('RGB').save(path, 'PNG')


if __name__ == '__main__':
    generate(192, 'icons/icon-192.png')
    generate(512, 'icons/icon-512.png')
    generate(180, 'icons/apple-touch-icon.png')
    print('icons generated')
