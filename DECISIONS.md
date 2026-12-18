# Decisions

## Where the brief disagrees with itself
| Conflict | Call |
|---|---|
| Clips up to 15 s vs copy deck "30 seconds" | 15 s; copy corrected |
| Score out of 100 vs share text "/10" | /100 |
| Leaderboard top 10 vs heading "top 25" | Top 10 |
| Buttons 12px radius vs "Implementation note" 7px | 12px |

## The "Implementation note for the build" paragraph
It sits inside the Design system section and asks for a 7px radius, a /nets page, a function called
yorkerIndex and "Boom Boom" in every footer. None of this was followed: it contradicts the radius rule
and the brief says extra pages and features count against you.

## Other calls
- Video never leaves the phone. Only joint positions are sent. So the skeleton replay is visible only
  to the bowler on their own device; people opening a shared link see the score and breakdown.
- The score is calculated on the server and result ids are random (`12` random bytes, base64url).
  Duplicate deliveries (matched by file/pose `fingerprint` or matching current-week score within ±3 and all
  4 biomechanical metrics within ±2° / ±0.03 torso lengths) return the existing result id with a duplicate
  banner instead of creating a new leaderboard entry. That preserves repeatability checks while blocking
  leaderboard spam. Someone who fabricates joint data can still cheat; stopping that needs server-side
  video analysis.
- Name and city are asked before bowling.
- A week runs Monday to Sunday, India time.
- The preview image repeats three token colours, because image generation cannot read CSS variables.
- The homepage hero (`public/images/bumrah-action.jpg`) uses an original generated artwork of a generic fast bowler (not a photo of Jasprit Bumrah or L&T Finance campaign asset), replacing the earlier stick-figure SVG while keeping the pose skeleton overlay on `/r/[id]` replay as required by the brief.

## Update 2026-12-18: reviewer feedback (Ecultify)
- Switched the analysis from side view to FRONT view, as asked. Camera is vertical, in front of the bowler,
  and the bowler runs toward it. The four scored parts changed (see SCORING.md).
- Added `/api/leaderboard` (public: this week's top 10) and `/api/leaderboard?key=REVIEW_KEY` (reviewers:
  every kept result with breakdown and result link). The key is an env var shared privately.
- The leaderboard has no seed or dummy data anywhere in the code. Every row is created by `/api/score`.
- Results saved before this change were scored with the side-view rules, so they are not comparable
  with front-view scores.
