# How the score works

## Model
MediaPipe Pose Landmarker (full), running in the phone's browser. It gives 33 body points per frame.
Chosen over MoveNet (17 points, single-person in the lightning/thunder variants) and server-side models
(which require uploading a 40 MB video and a paid GPU). Every frame is checked on its own in `IMAGE` mode
so the scoring stays free, private, and repeatable on mobile.

## Camera view
The camera is in FRONT of the bowler, in vertical mode, and the bowler runs toward it. Clips shot side-on
are refused: the two shoulders almost overlap, so the median shoulder width over the clip is under
0.35 torso lengths.

## Finding the release
The frame where one wrist is highest above its shoulder, after the arm swung up from below. That arm is
the bowling arm, so left-armers are handled by mirroring: the front leg is the opposite side.

## Run-up
From the front, the bowler gets bigger as they run in. The shoulder-to-hip distance in the half second
before release must be at least 6% bigger than in the first frames of the 1.5 seconds before release.

## The four things a coach would look at from the front (median of the 3 frames around release)
| Part | Full marks | Points |
|---|---|---|
| Bowling arm from vertical | within 5° | 30 |
| Head over front foot (sideways gap) | within 0.3 torso lengths | 25 |
| Front foot in line with its own hip | within 0.2 torso lengths | 20 |
| Body tilt from vertical (not falling away) | within 8° | 25 |

Body tilt checks both the 3 frames around peak wrist height and the delivery window (up to 0.45 s after
peak wrist while the bowling arm is still above mid-torso, using the 75th percentile to ignore single-frame
jitter), so an upright gather followed by a sideways fall-away is still caught. Head and foot offsets are
normalized by the torso length near release (not the smaller far-away run-up median), so bowlers who run
in from farther back are not unfairly penalized.

Knee bend and forward trunk lean are NOT scored any more: from the front they point at the camera, so a
2D pose cannot measure them. These targets are hand-picked coaching benchmarks, not numbers fitted to
Jasprit Bumrah footage, and have not been tuned on real front-view clips yet.

## When we refuse to score
Too dark, nobody found, feet out of frame, two people, too far away, side view, arm never goes over the
top, bent arm, no upswing, or no run-up toward the camera.

## Repeatability
Frames are sampled at fixed times and each is detected on its own using the CPU delegate first (with GPU
fallback) so WebGL float jitter does not change the score across runs. The same file on the same phone
gives the same score.

## Known limits
- Front view only. Filmed side-on, the clip is refused.
- The front-view thresholds are untested on real clips. Run the EVAL.md table on real front-view clips.
- Depth is invisible from the front, so a very bent front knee or a bent back cannot be seen.
- 20 frames per second can miss the exact release frame on a quick arm.
- A tennis serve or an overarm throw with a run-up toward the camera may get through.
