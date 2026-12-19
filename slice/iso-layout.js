// ديرتي, Hay Day-style wide land (?iso=1). One source of truth for the game AND the Blender renders
// (tools/artkit/iso_*.py read this file). Positions are ground metres: +x runs down-right on screen,
// -y runs down-left (towards the viewer). Projection: 45° turn, 30° down, 10 world units per metre.
export default {
  "origin": [1200, 850], "world": [2400, 1700], "ppm": 10,
  "field": { "x": -14, "y": -4, "step": 11.6, "size": 9 },
  "well": [-27, 9],
  "barn": [14, 21], "coop": [35, 19], "mill": [-25, 26],
  "stall": [42, -9],
  "vill": [[35, -21], [41, -23], [47, -20]],
  "mine": [-43, -12], "saw": [-33, -35], "scale": [3, -33],
  "palms": [[-6, 22], [4, 34], [54, 12], [-46, 6], [-38, 22], [64, -4], [-52, -30], [58, 30]],
  "pots": [[7, 12], [21, 12], [-21, 13], [30, -6]],
  "bushes": [[-34, -2], [18, -30], [48, 26], [-50, -40], [10, -46]],
  "rocks": [[-54, -6], [26, -36], [-40, -44], [58, -16]],
  "ring": [[3.5, 4.5], [29, 4.5], [29, -24], [-22, -24], [-22, 4.5], [3.5, 4.5]],
  "paths": [
    [[-10, -78], [-10, -24]],
    [[14, 4.5], [14, 15]],
    [[29, -10], [32, -10]],
    [[24, 4.5], [34, 13]],
    [[-22, -12], [-36, -12]],
    [[-22, -20], [-30, -30]],
    [[3, -24], [3, -28]],
    [[-22, 4.5], [-27, 6]],
    [[-22, 4.5], [-25, 20]]
  ],
  "view": [600, 470, 1100, 700]
}
