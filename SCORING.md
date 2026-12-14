# How the score works

## Model
MediaPipe Pose Landmarker (full), running in the phone's browser. It gives 33 body points per frame.
Chosen over MoveNet (17 points, single-person in the lightning/thunder variants) and server-side models
(which require uploading a 40 MB video and a paid GPU). Every frame is checked on its own in `IMAGE` mode
so the scoring stays free, private, and repeatable on mobile.

## Finding the release
The frame where one wrist is highest above its shoulder. That arm is the bowling arm, so left-armers
are handled by mirroring: the front leg is the opposite side.

## The four things a coach would look at (measured on the 3 frames around release)
| Part | Full marks | Points |
|---|---|---|
| Front knee (braced leg) | 170° or straighter | 30 |
| Arm from vertical | within 10° | 25 |
| Trunk lean forward | 10° to 35° | 20 |
| Hand ahead of front foot | 0.2 to 1.0 torso lengths | 25 |

These targets are hand-tuned coaching benchmarks modeled on fast-bowling biomechanics (firm braced front
leg, upright high release, controlled forward trunk drive, and late release ahead of the front foot), rather
than numbers fit from private Jasprit Bumrah footage.

## When we refuse to score
Too dark, nobody found, feet out of frame, two people, too far away, arm never goes over the top,
bent arm, no upswing, or no run-up.

## Repeatability
Frames are sampled at fixed times and each is detected on its own using the CPU delegate first (with GPU
fallback) so WebGL float jitter does not change the score across runs. The same file on the same phone
gives the same score.

## Known limits
- Side-on only. From front-on the angles are wrong.
- 20 frames per second can miss the exact release frame on a quick arm.
- A tennis serve or an overarm throw with a run-up may get through.
