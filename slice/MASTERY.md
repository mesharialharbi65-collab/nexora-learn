# «جاهز للاختبار» — one rule for the whole platform

**Source of truth:** the database function `public.mastery_rule()` (Supabase).
Everything below reads those numbers; nothing else may define its own threshold.

| Setting | Value | Meaning |
|---|---|---|
| `min_answers` | 20 | at least 20 answers on the lesson / skill |
| `min_accuracy` | 0.85 | at least 85% right **on the first try** |
| `min_sessions` | 2 | spread over at least 2 separate sittings |
| `review_after_days` | 30 | not practised for 30 days → «يحتاج مراجعة» |
| `struggle_answers` / `struggle_accuracy` | 10 / 0.60 | 10+ answers below 60% → «يحتاج مراجعة» |

States, checked in this order: `not_started` → `review` (30 days away) → `mastered` (all three thresholds) → `review` (struggling) → `practising`.
`mastered` is shown to children as a golden crowned lantern / crowned ring and to parents as **جاهز للاختبار**.

## Who uses it
| Place | How |
|---|---|
| `private.lesson_state()` (server) | reads `public.mastery_rule()` — lesson lanterns for signed-in kids, parent reports, farm unlocks |
| `/play/slice/mastery.js` | mirrors the numbers for guests/offline and refreshes them from `mastery_rule()` when online |
| Village skills (`qe.js` → `QE.skill()`) | answers, first-try right, sittings (one visit to ديرتي = one sitting) → `mastery.state()` |
| Lesson lanterns (`map.js`) | guests: this device's `dm_lp` → `mastery.state()`; signed in: the server's `lesson_states()` |
| لوحة ولي الأمر (`parent.js`) | the same `QE.skill().state`, with the rule printed from `mastery.ruleText()` |

Question types (forward / inverse / spot-the-mistake / exam-style) are still tracked per skill and shown to parents as a
diagnostic ("where does my child stumble?"). They no longer decide readiness.

To change the rule: edit `public.mastery_rule()` only. Bump `version`, and update the mirror in `mastery.js` so offline play matches.
