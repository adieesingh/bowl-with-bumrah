# How the score works

## Model
MediaPipe Pose Landmarker (full), running in the phone's browser. It gives 33 body points per frame.
Chosen over MoveNet (17 points, one person in the lightning/thunder variants) and server-side models
(need uploading a 40 MB video and a paid GPU). TODO: compare on your own clips before claiming accuracy.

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

These targets are hand-picked starting values, not measured from Bumrah. Tune them on your clips.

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
