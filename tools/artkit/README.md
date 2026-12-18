# Dirati art kit (Godot 4.4)

Every sprite in `/play/slice/art/dirati/` is rendered from 3D models built in `kit.gd`.
One shared camera, light rig and palette keep every piece consistent (see `ART_BIBLE.md`).

## Re-render
```
# Godot 4.4.1 (Forward+, Vulkan; lavapipe works headless) + Pillow
xvfb-run -a godot --path tools/artkit --rendering-driver vulkan -s kit.gd -- all      # or: barn market island …
python3 tools/artkit/post.py slice/art/dirati/
```
`kit.gd` writes raw renders and anchor/pivot data to `/home/claude/gd/raw/` (change `OUT`).
`post.py` scales them to 3× the game's world size, anchors them the way `art.js` draws them, pins the windmill hub
(118 units) and scale pivot (66 units), and writes WebP. It prints where each roof ridge lands so the
perches in `game.js` (`PERCH`) can follow.

## Change a piece
Each model is one function (`m_barn`, `m_market`, `m_mill`, `render_island` …) made of rounded boxes, cylinders,
lumpy rocks and tile courses. Edit it, re-render that one name, run `post.py`, reload.
This folder is blocked from the web by `tools/.htaccess`.
