# ديرتي: art drop list (matches the reference image)

**Status (Dec 2026):** every slot except Saqqour's poses is filled with art rendered by the Godot art kit
(`/play/tools/artkit/`, see its README). To replace a piece with hand-painted art, drop the file at the same path
(same size and anchor) and reload. To fall back to the game's own drawing, set the slot to `null` in `art/manifest.json`.

The game draws stand-in art right now. Each file below replaces one piece of it in **both renderers** (PixiJS and Canvas 2D).
No code changes are needed: put the file in `/play/slice/art/dirati/`, then in `art/manifest.json` replace the
slot's `null` with its path (the expected path for every slot is already listed under `_expected_paths`).

**Layout:** `ART_LAYOUT_GUIDE.png` shows where every slot sits on the island, its footprint and its anchor (red dot).
Paint to those positions. The guide is generated from the game's own coordinates.

## Format rules
- **WebP** (preferred) or PNG, transparent background, sRGB.
- **Export at 3× the world size** in the table (phones zoom in). The island ground is the exception: 2× (2280×1280).
- **No baked shadows** under objects: the game draws soft contact shadows that stay on the ground while things hop.
- **No dark outlines.** Soft shading and warm light from the top-left, like the reference.
- **Same camera** for every sprite: the reference's high 3/4 view.
- **One object per file**, trimmed tight around the art, anchor point placed as listed.
- **Atlas (optional):** TexturePacker "JSON (Hash)" or "JSON (Array)". Frame names = slot keys. Add the `.json` to `"atlases"`.

## Files
| Priority | Slot key | File | World size | Export px (3×) | Anchor | What |
|---|---|---|---|---|---|---|
| 1 | `island` | `art/dirati/island.webp` | 1140×640 | 3420×1920 | top-left of the frame at world (30,190) | Island ground: grass top, earthy cliff, sandy shore + foam, cobblestone paths. NO buildings, beds, fences or trees. |
| 1 | `barn` | `art/dirati/farmhouse.webp` | 230×190 | 690×570 | bottom-centre | Farmhouse/storehouse: sandstone, terracotta roof + chimney, porch, flower pots. Flat-ish ridge where Saqqour sits. |
| 1 | `market` | `art/dirati/market.webp` | 250×125 | 750×375 | bottom-centre | Two market stalls with striped awnings (coral/cream + teal/cream), crates of produce. |
| 1 | `plot` | `art/dirati/bed.webp` | 100×74 | 300×222 | top-left | One EMPTY wooden-edged soil bed (crops are drawn on top by the game). |
| 1 | `saqqor_idle` | `art/dirati/saqqor_idle.webp` | 73×73 | 219×219 | bottom-centre (feet) | Saqqour standing, front 3/4 view (360x360 or larger, square). |
| 1 | `saqqor_idle_blink` | `art/dirati/saqqor_idle_blink.webp` | 73×73 | 219×219 | bottom-centre | Same as idle, eyes closed, pixel-aligned with idle. |
| 1 | `saqqor_wave` | `art/dirati/saqqor_wave.webp` | 73×73 | 219×219 | bottom-centre | Waving (greeting). |
| 1 | `saqqor_jump` | `art/dirati/saqqor_jump.webp` | 73×73 | 219×219 | bottom-centre | Wings up (hops + flights). |
| 1 | `saqqor_cheer` | `art/dirati/saqqor_cheer.webp` | 73×73 | 219×219 | bottom-centre | Celebrating. |
| 1 | `saqqor_point` | `art/dirati/saqqor_point.webp` | 73×73 | 219×219 | bottom-centre | Pointing (hints). |
| 2 | `mine` | `art/dirati/mine.webp` | 180×120 | 540×360 | bottom-centre | Grey rock mound, timber-framed entrance, rails + ore cart. |
| 2 | `windmill` | `art/dirati/windmill_body.webp` | 80×175 | 240×525 | bottom-centre | Stone windmill tower + terracotta cap, WITHOUT sails. |
| 2 | `windmill_sails` | `art/dirati/windmill_sails.webp` | 130×130 | 390×390 | centre (hub) | Four wooden lattice sails (spun by the game). |
| 2 | `well` | `art/dirati/well.webp` | 84×98 | 252×294 | bottom-centre | Stone well with a small tiled roof and bucket. |
| 2 | `scale` | `art/dirati/scale_base.webp` | 90×72 | 270×216 | bottom-centre | Wooden table + brass post (no beam). |
| 2 | `scale_beam` | `art/dirati/scale_beam.webp` | 150×50 | 450×150 | centre (pivot 14 units above image centre) | Brass beam with two hanging pans (tilted by the game). |
| 2 | `sawbench` | `art/dirati/sawbench.webp` | 140×90 | 420×270 | bottom-centre | Trestle + plank, no saw. |
| 2 | `saw_blade` | `art/dirati/saw_blade.webp` | 90×26 | 270×78 | centre | Hand saw (slides in code). |
| 2 | `coop` | `art/dirati/coop.webp` | 96×86 | 288×258 | bottom-centre | Small wooden hen house on stilts with a ramp. |
| 2 | `chicken` | `art/dirati/chicken.webp` | 30×32 | 90×96 | bottom-centre | White hen standing. |
| 2 | `palm` | `art/dirati/palm.webp` | 150×160 | 450×480 | bottom-centre (trunk base) | Date palm with golden date clusters (sway is done in code). |
| 2 | `villager_0` | `art/dirati/villager_umsaad.webp` | 44×80 | 132×240 | bottom-centre | أم سعد (teal). |
| 2 | `villager_1` | `art/dirati/villager_abufahad.webp` | 44×80 | 132×240 | bottom-centre | أبو فهد (magenta). |
| 2 | `villager_2` | `art/dirati/villager_noura.webp` | 44×80 | 132×240 | bottom-centre | نورة (blue). |
| 3 | `chicken_blink` | `art/dirati/chicken_blink.webp` | 30×32 | 90×96 | bottom-centre | Eyes closed. |
| 3 | `chicken_peck` | `art/dirati/chicken_peck.webp` | 30×32 | 90×96 | bottom-centre | Head down pecking. |
| 3 | `bush` | `art/dirati/bush.webp` | 60×40 | 180×120 | bottom-centre | Flowering bush. |
| 3 | `rock` | `art/dirati/rock.webp` | 36×20 | 108×60 | bottom-centre | Small grey-beige rock. |
| 3 | `pot` | `art/dirati/pot.webp` | 40×56 | 120×168 | bottom-centre | Clay pot with a sprig. |
| 3 | `crate` | `art/dirati/crate.webp` | 40×34 | 120×102 | bottom-centre | Delivery crate (flies from the farmhouse to the market). |

Priority 1 gives the biggest visual jump: the island ground, farmhouse, market, empty bed and Saqqour's poses.

## What stays procedural (drawn by the game, on purpose)
- **Contact shadows** under every object, villager, chicken and Saqqour. They stay grounded when things hop or fly.
- **Motion:** squash-and-stretch on taps, flight arcs for deliveries and harvests, palm sway, windmill spin,
  scale tilt, saw slide, mine shake, Saqqour's breathing, head tilt, hops and roof-to-roof flights.
- **Growing crops** in the child's array (rows × columns) and the seed "ghost" shown during a question. These are
  game state, so they can't be part of the bed art.
- **Water channels** between the beds, which change with the field size (4 → 6 → 8 beds).
- **Particles:** leaves, rock chips, sawdust, sparkles, feathers, dust puffs.
- **Kid-facing UI on the world:** lesson rings, the Next Glow target, need bubbles, floating +coins.
- **Sea, clouds and distant sandbars** (simple, animated).

## Rive (optional, not wired yet)
For richer Saqqour motion (wing flaps, blinking, emotions), one `.riv` file with a state machine is the next step:
states idle / blink / wave / hop / cheer / point, plus a `flying` boolean. Wiring it means adding the Rive runtime
(about 150 KB). Until then, the WebP poses above are used.
