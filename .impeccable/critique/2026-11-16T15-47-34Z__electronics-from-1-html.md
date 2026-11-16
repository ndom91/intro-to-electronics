---
target: electronics-from-1.html
total_score: 26
max_score: 40
na_heuristics: 
p0_count: 0
p1_count: 3
timestamp: 2026-11-16T15-47-34Z
slug: electronics-from-1-html
---
# Critique: electronics-from-1.html

Method: dual-agent (A: design review · B: detector + browser)

| # | Heuristic | Score | Key issue |
|---|---|---|---|
| 1 | Visibility of status | 3 | Verdicts often below fold; pull-up button and scope split on mobile |
| 2 | Match real world | 3 | Raw V_IH/V_DD in SVG |
| 3 | User control | 2 | No quiz retry, no widget reset |
| 4 | Consistency | 2 | Colour meanings drift (blue/red); "10 resistors" vs "0/8" |
| 5 | Error prevention | 3 | |
| 6 | Recognition vs recall | 3 | Cheat sheet doesn't link to sections; spotter buttons far from schematic |
| 7 | Flexibility | 2 | Spotter and mirror trainer not keyboard-usable |
| 8 | Aesthetic / minimalist | 2 | Flat hierarchy; ~25 identical callouts, 15 INTERACTIVE pills |
| 9 | Error recovery | 3 | Quiz can be brute-forced |
| 10 | Help | 3 | Try: prompts good but buried |
| Total | | 26/40 | Acceptable |

Specificity: content strongly authored; visual layer generic (Adwaita help-centre).

Priority issues:
- [P1] Wiring reference diagram omits 74AHCT125 power/decoupling; markers float; 11px legend.
- [P1] Mobile: schematic text 4.7–6px, 17px hit targets, 31px seg buttons, hover-only copy.
- [P1] Flat visual hierarchy; all-caps labels and pills everywhere.
- [P2] Colour semantics drift across widgets.
- [P2] Rendering bugs: clipped labels (300 ns, 200 µs, budget text), overlapping logic-level label, budget verdict ignores per-feed limit, wrapping segs.
- [P2] A11y: 21 unnamed sliders, keyboard-dead spotter and perfboard, no aria-live, no reduced motion, accent contrast 3.76:1, 2 rAF loops always running.

Detector: CLI 2 (side-tab, aphoristic-cadence); overlay 207 (155 line-length >80ch, 17 low-contrast, 15 all-caps, 13 tiny-text, 3 real SVG clips, skipped heading).
