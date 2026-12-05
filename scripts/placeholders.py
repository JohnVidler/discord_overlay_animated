# Regenerates the placeholder frames in public/sprites/default.
from pathlib import Path

out = Path(__file__).parent.parent / 'public/sprites/default'
out.mkdir(parents=True, exist_ok=True)

def frame(name, colour, mouth=4, dy=0, eyes=8):
    (out / f'{name}.svg').write_text(
        f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200">'
        f'<g transform="translate(100 {100 + dy})">'
        f'<circle r="80" fill="{colour}"/>'
        f'<ellipse cx="-28" cy="-18" rx="8" ry="{eyes}" fill="#222"/>'
        f'<ellipse cx="28" cy="-18" rx="8" ry="{eyes}" fill="#222"/>'
        f'<ellipse cy="30" rx="24" ry="{mouth}" fill="#222"/></g></svg>\n')

for i, eyes in enumerate([8, 8, 8, 1]):
    frame(f'idle-{i}', '#8ea1e1', eyes=eyes)
for i, mouth in enumerate([5, 16, 26, 14]):
    frame(f'speaking-{i}', '#57f287', mouth=mouth, dy=-4 if i % 2 else 0)
frame('muted-0', '#949ba4')
frame('deafened-0', '#5c5f66', eyes=1)
