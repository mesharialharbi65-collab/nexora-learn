# Final art & sound slots — ديرتي

## Art (`art.js → ASSETS`)
Put a URL next to a slot. A transparent `.webp` at **2×** the size below replaces the drawing; empty slots keep the drawing.
Anchor = bottom-centre of the object, except `plot` (drawn into the plot rectangle).

| Slot | Station | Size (world units) → export px | Notes |
|---|---|---|---|
| `plot` | الحقول | 108×76 → 216×152 | empty soil only — the planted array is still drawn on top |
| `market` | سوق الديرة | 170×130 → 340×260 | crate stall where orders are delivered |
| `mine` | منجم صقّور | 180×120 → 360×240 | |
| `scale` | ميزان صقّور | 130×76 → 260×152 | base + post only; the beam and pans stay drawn so they can tilt |
| `sawbench` | منشرة صقّور | 140×90 → 280×180 | wood logs are still stacked beside it from the inventory |
| `barn`, `coop`, `windmill`, `crate` | other | see `SIZES` in art.js | |

## Sound (`audio.js → AUDIO`)
Put a short, trimmed `.mp3`/`.ogg` URL next to a name. Empty names play the current built-in sound (never a harsh buzzer).

| Station | Names |
|---|---|
| الحقول | `plant.open`, `plant.ok`, `harvest` |
| سوق الديرة | `crate.open`, `crate.ok` |
| منجم صقّور | `mine.select`, `mine.break`, `mine.ok` |
| ميزان صقّور | `scale.add`, `scale.remove`, `scale.level`, `scale.ok` |
| منشرة صقّور | `saw.cut`, `saw.ok` |
| shared | `hint`, `wrong.soft`, `whoosh`, `reward.coin`, `reward.iron`, `reward.wood`, `reward.star`, `upgrade`, `chomp` |

## Added with the oasis art pass
- Art slots now wired too: `barn` (Najdi storehouse), `coop`, `windmill` — same rule: transparent .webp at 2× `SIZES`, bottom-centre anchor.
- Procedural only (no slot yet): pond, clay pots, palms, lantern, particles.
- New sound slots in `audio.js` (empty = soft built-in synth): `mine.windup`, `scale.clack`, `saw.slide`, `saw.chime`, `chicken.cluck`, `palm.rustle`, `saq.hello`, `pond.splash`, `tap.pop`, and `streak.1` … `streak.8` (the rising chime for first-try answers in a row).
