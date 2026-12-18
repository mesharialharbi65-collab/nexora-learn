# ديرتي — final art drop list

Each slot below is drawn procedurally today. Drop a file in `/play/slice/art/` and point to it in `art/manifest.json`
(or pack several into one atlas). The new art then replaces the drawing **in both renderers** (PixiJS and Canvas 2D),
at the same anchor and size. Nothing else changes: no code edits are needed.

## Format rules (all slots)
- **Format:** transparent **WebP** (preferred) or PNG, sRGB. No baked drop shadow: the game draws a grounded
  contact shadow under every object, and that shadow stays on the ground when the object hops or squashes.
- **Size:** the world size in the table at **3×** pixels (phones zoom in). For example, a 108×76 slot is exported at 324×228 px.
  Small props can be 2×.
- **Anchor:** bottom-centre, where the object touches the ground, unless the table says *centre*.
- **Style:** warm Najdi oasis. Sunlit from the top-left, a 3–4 px dark-brown outline (#2A1708) at 1×, and the palette from `art.js → C`
  (mud #DDB487 / #C0905F, plaster #FFF2DA, clay #C8693F, Sadu red #A8322A).
- **Atlas (optional):** TexturePacker "JSON (Hash)" or "JSON (Array)". Frame names = slot keys
  (`plot.webp` or `plot`). List the `.json` under `"atlases"` in the manifest.

```json
{ "sprites": { "plot": "art/plot.webp", "market": { "src": "art/market.webp", "size": [170, 130] } },
  "atlases": [ "art/village.json" ] }
```

## Priority 1: الحقول, صقّور, سوق الديرة
| Slot | What | World size (w×h) | Anchor | Notes |
|---|---|---|---|---|
| `plot` | One empty raised mud-brick bed with tilled soil | 108×76 | top-left of the bed | Wheat is still drawn on top in the child's array (rows × cols), so keep the soil readable. |
| `market` | سوق الديرة stall: Sadu awning, counter, baskets, Sadu carpet in front | 170×130 | bottom-centre | Orders are delivered here. Leave the counter top clear around the centre for flying crates. |
| `saqqor_idle` | Saqqour standing (current 360×360 art works) | 73×73 | bottom-centre (feet) | Breathing, tilt and hop are done in code. Don't add motion blur. |
| `saqqor_idle_blink` | Same pose, eyes closed | 73×73 | bottom-centre | Shown for about 0.13 s every 2.5–6 s. It must line up pixel-for-pixel with `saqqor_idle`. |
| `saqqor_wave` | Greeting (shown when a child taps him) | 73×73 | bottom-centre | |
| `saqqor_jump` | Wings up (hops and roof-to-roof flights) | 73×73 | bottom-centre | |
| `saqqor_cheer` / `saqqor_point` | Celebrate / hint | 73×73 | bottom-centre | Already in use from `/world/a/`. Replace only if restyled. |

## Priority 2: stations and buildings
| Slot | What | World size | Anchor | Notes |
|---|---|---|---|---|
| `mine` | منجم صقّور rock face + timber entrance + cart | 180×120 | bottom-centre | Ore glints are separate code sparkles. Leave 3 small ore spots. |
| `scale` | ميزان صقّور **base + post only** | 130×76 | bottom-centre | The beam is its own slot below, because it tilts. |
| `scale_beam` | Beam + two hanging gold pans | 150×50 | **centre** (pivot = the beam's middle, about 14 units above the image centre) | Rotated in code. |
| `sawbench` | منشرة صقّور trestle + plank (no saw) | 140×90 | bottom-centre | Wood stacks are drawn by code from the stock. |
| `saw_blade` | Hand saw: blade + clay-red handle | 90×26 | **centre** | Slides along the plank in code. |
| `barn` | Najdi mud-brick storehouse (المخزن), level 1 look | 190×150 | bottom-centre | Saqqour perches on the gate tower top, about 104 units above the ground. Keep it flat there. |
| `coop` | Mud-brick coop with palm-frond thatch + little fence | 130×100 | bottom-centre | |
| `windmill` | Level-3 mill tower **without sails** | 140×200 | bottom-centre | |
| `windmill_sails` | Four sails | 130×130 | **centre** (hub) | Spun in code. |
| `chicken` / `chicken_blink` / `chicken_peck` | Hen: standing / eyes closed / head down | 30×32 | bottom-centre | Hop, flip and squash are done in code. |
| `crate` | Delivery crate | 40×34 | bottom-centre | |

## Later (procedural for now, no slot yet)
Pond, falaj channel, palms (sway by skew), clay pots, villagers, sky/clouds, particles (leaf, chip, dust, feather, spark).
Ask before drawing these, so slots can be added in the same style (palms need trunk + crown as separate parts).

## Rive (optional, not wired yet)
For Saqqour's richer motion (wing flaps, blinks, emotions), a single `.riv` with a state machine
(`idle`, `blink`, `wave`, `hop`, `cheer`, `point`; boolean `flying`) is the best next step. Using it needs the Rive
runtime (≈ 150 KB) added as a Pixi texture source. Until that is done, use the WebP poses above.
