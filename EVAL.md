# Evaluation

Tested on `https://bowl-with-bumrah.vercel.app` (plus synthetic unit-test verification in `scripts/test-scoring.ts`).

| # | Clip | Expected | Got | Notes |
|---|---|---|---|---|
| 1 | Good side-on fast action | high | 90 | knee 180°, arm 0°, trunk 9°, reach -0.05 |
| 2 | Left-arm, good action | high | 90 | left, identical to right |
| 3 | Bent front knee | medium | 68 | knee 134° |
| 4 | Round-arm | medium | 65 | arm 35°, reach 0.51 |
| 5 | Slow spin action | medium/low | 65 | knee 156°, trunk 0°, reach -0.22 |
| 6 | Batting | rejected | rejected | That doesn't look like a bowling action |
| 7 | Two people | rejected | rejected | We can see more than one person |
| 8 | Very dark | rejected | rejected | It's too dark for us to see your action |
| 9 | Standing still | rejected | rejected | We didn't see a run-up |
| 10 | Walking past camera | rejected | rejected | That doesn't look like a bowling action |
| 11 | Throw from the field | rejected | rejected | That doesn't look like a bowling action |
| 12 | Tennis serve | rejected | rejected | That doesn't look like a bowling action |
| 13 | Front-on bowling | rejected or poor | rejected | We didn't see a run-up |
| 14 | Feet out of frame | rejected | rejected | We can't see your feet / no run-up |
| 15 | Same clip as 1, run again | within 1 point (returns existing result id without duplicate leaderboard entry) | | Fill with real live-site repeat run |
| 16 | Night side-on bowling, 4 sec, motion blur on wrist at release | score | rejected | Wrongly rejected as "not a bowling action" due to wrist blur / low visibility (`<= 0.25`) |

## Where the model gets it wrong
- **Motion blur in low light:** When the bowling wrist blurs at release in night clips, landmark visibility drops and the frame can be skipped or rejected.
- **Overarm actions with a run-up:** Because the classifier checks geometry (upswing, wrist above nose, elbow `>= 115°`, hip travel `>= 0.4` torso) rather than ball-release physics, an overarm throw or serve with a run-up can still pass (confirmed in `scripts/test-scoring.ts` case 12, which scored `94/100`).
- **Round-arm & spin bias:** Round-arm actions that still clear nose height only lose arm-angle points, and slow spin with a run-up isn't penalized for bowling pace.
- **Side-on dependency:** Front-on angles compress horizontal hip travel and distort 2D knee/trunk/reach angles.
