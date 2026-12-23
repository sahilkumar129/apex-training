"""Generates the Apex PNG icons (no dependencies): a lime 'A' mark on near-black.

Run from app/: python3 scripts/generate-icons.py
"""
import struct
import zlib

BG = (10, 10, 10)
FG = (200, 245, 66)


def poly(points, x, y):
    inside = False
    j = len(points) - 1
    for i in range(len(points)):
        xi, yi = points[i]
        xj, yj = points[j]
        if (yi > y) != (yj > y) and x < (xj - xi) * (y - yi) / (yj - yi) + xi:
            inside = not inside
        j = i
    return inside


def glyph(scale):
    # Unit-square coordinates for an 'A': two legs and a crossbar.
    s = scale
    cx, top, bot = 0.5, 0.5 - 0.30 * s, 0.5 + 0.30 * s
    half = 0.28 * s
    t = 0.085 * s
    left = [(cx, top), (cx + t * 1.1, top), (cx + half + t, bot), (cx + half - t * 0.6, bot)]
    left_leg = [(cx, top), (cx - t * 1.1, top), (cx - half - t, bot), (cx - half + t * 0.6, bot)]
    bar_y0, bar_y1 = 0.5 + 0.08 * s, 0.5 + 0.08 * s + t * 0.9
    bar = [(cx - half * 0.8, bar_y0), (cx + half * 0.8, bar_y0), (cx + half * 0.8, bar_y1), (cx - half * 0.8, bar_y1)]
    return [left, left_leg, bar]


def render(size, scale):
    shapes = glyph(scale)
    ss = 3
    rows = []
    for py in range(size):
        row = bytearray([0])
        for px in range(size):
            hits = 0
            for sy in range(ss):
                for sx in range(ss):
                    x = (px + (sx + 0.5) / ss) / size
                    y = (py + (sy + 0.5) / ss) / size
                    if any(poly(p, x, y) for p in shapes):
                        hits += 1
            a = hits / (ss * ss)
            row += bytes(int(BG[i] * (1 - a) + FG[i] * a) for i in range(3))
        rows.append(bytes(row))
    return b"".join(rows)


def png(path, size, scale):
    raw = render(size, scale)

    def chunk(tag, data):
        c = struct.pack(">I", len(data)) + tag + data
        return c + struct.pack(">I", zlib.crc32(tag + data) & 0xFFFFFFFF)

    ihdr = struct.pack(">IIBBBBB", size, size, 8, 2, 0, 0, 0)
    data = b"\x89PNG\r\n\x1a\n" + chunk(b"IHDR", ihdr) + chunk(b"IDAT", zlib.compress(raw, 9)) + chunk(b"IEND", b"")
    with open(path, "wb") as f:
        f.write(data)


png("public/icon-192.png", 192, 1.0)
png("public/icon-512.png", 512, 1.0)
png("public/icon-maskable-512.png", 512, 0.72)  # extra padding for the maskable safe zone
png("public/apple-touch-icon.png", 180, 1.0)
print("icons written")
