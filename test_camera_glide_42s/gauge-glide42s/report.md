# camera_glide_42s.mp4 against Rick's Clips

8 of 21 checks lie inside the range of the ten reference Shorts. 2 shots (given), 42.0 s.

## In words

Measured, this video is still far from Rick's Clips in editing (shot length and joins), light and animation rate. 8 of 21 checks are inside the range of the ten originals.

Like theirs: loudness.

The biggest differences:

1. Shots are longer: each picture is held longer than theirs — yours 21.0 s, theirs 1.8–5.5 (median 2.6): far outside their range (4.2 times its width). Most in shot 1 (0:00.0) and shot 2 (0:33.0).
2. Fewer new pictures per second: more frames are held — yours 1.8 /s, theirs 18.7–25.5 (median 23.1): far outside their range (2.5 times its width). Most in shot 2 (0:33.0) and shot 1 (0:00.0).
3. The picture is flatter: less contrast — yours 113 Y', theirs 165–201 (median 171): far outside their range (1.4 times its width). Most in shot 2 (0:33.0) and shot 1 (0:00.0).
10 smaller differences are in the table below.

Patterns: 5 of 15 measured patterns of the style hold. Not held: P023 shot count and cutting density: 10–22 shots per video, three density levels (yours: 2.9 shots/min (2 shots)); P024 shot duration profile: short shots mixed with a few long takes that carry about half of the running time (yours: shots of ≥ 5 s hold 100 % of the time); P025 first cut arrives within the first seconds; the video opens directly on the protagonist in motion (yours: frame 0 differs by 0.1 Y′; opening camera speed 7.28 % width/s); P029 the frame is practically never locked off (yours: camera moving 100); P037 transition repertoire: the short cross-dissolve is the default join; one video is cut-led (yours: dissolves among transitions 0). 5 more in the Patterns table.

117 more patterns (drawing, sets, effects, acting) are judged from the stills, frame strips: see to_judge.md. The script was not checked: there is no transcript.

The numbers cannot judge drawing, outlines, shading or how figures and sets are built. Put the stills beside the originals before calling the video close.

## Differences, biggest first

| # | What | Yours | Theirs: range (median) | Off by |
|---|---|---|---|---|
| 1 | **Shot length (median)**: shots are longer: each picture is held longer than theirs | 21.0 s | 1.8–5.5 (2.6) | 4.2× the range |
| 2 | **New pictures per second**: fewer new pictures per second: more frames are held | 1.8 /s | 18.7–25.5 (23.1) | 2.5× the range |
| 3 | **Contrast (p95 - p05)**: the picture is flatter: less contrast | 113 Y' | 165–201 (171) | 1.4× the range |
| 4 | **Light change inside a shot (luma IQR)**: the brightness changes more inside a shot (the light itself, or the camera sweeping between light and dark parts) | 19.7 Y' | 6.1–13.5 (9.3) | 0.8× the range |
| 5 | **Shots per minute**: fewer shots per minute | 2.9 /min | 10.7–21.6 (18.3) | 0.7× the range |
| 6 | **Highlights (95th percentile luma)**: highlights are dimmer: nothing reaches near-white | 163 Y' | 178–232 (206) | 0.3× the range |
| 7 | **Fine detail (edge density)**: less fine detail: surfaces look emptier | 2.1 % | 5.9–19.6 (12.0) | 0.3× the range |
| 8 | **Sharpness (Laplacian variance)**: the picture is softer | 57  | 527–2499 (1423) | 0.2× the range |
| 9 | **Dissolves among transitions**: fewer dissolves: you cut where they dissolve | 0 % | 14–100 (93) | 0.2× the range |
| 10 | **Yellow-greens and greens (hue 60-180 deg)**: fewer green hues | 0 % | 0–23 (2) | 0.0× the range |
| 11 | **Colourfulness**: the picture is less colourful | 39 M | 40–81 (62) | 0.0× the range |
| 12 | **Camera moving (share of time)**: the camera moves more of the time | 100 % | 92–100 (98) | 0.0× the range |
| 13 | **Shadows (5th percentile luma)**: shadows are lifted: blacks look grey | 39 Y' | 2–39 (30) | 0.0× the range |

## Like theirs

| What | Yours | Theirs: range (median) |
|---|---|---|
| Camera speed (median per shot) | 22.1 % width/s | 12.0–41.4 (27.3) |
| Zoom / push-in rate (median per shot) | 11.10 %/s | 5.15–15.93 (9.66) |
| Brightness (mean luma) | 94 Y' 0-255 | 60–129 (107) |
| Saturation | 0.31 HSV S | 0.31–0.57 (0.47) |
| Green / magenta tint (G - (R+B)/2) | -3.1 R'G'B' | -18.9–11.2 (-3.9) |
| Warm / cool balance (R - B) | 3.7 R'G'B' | -42.5–66.7 (14.8) |
| Reds, oranges and yellows (hue 330-60 deg) | 28 % | 12–95 (51) |
| Cyans and blues (hue 180-270 deg) | 68 % | 3–82 (33) |

## Shots outside 90 % of their shots

| Shot | Starts | What | Yours | Their shots, 5–95 % |
|---|---|---|---|---|
| 1 | 0:00.0 | contrast: flatter | 113 | 117–231 |
| 1 | 0:00.0 | fine detail: emptier | 0.0213 | 0.0517–0.232 |
| 2 | 0:33.0 | contrast: flatter | 111 | 117–231 |
| 2 | 0:33.0 | fine detail: emptier | 0.0319 | 0.0517–0.232 |

Not measured: Dissolve length (median), Loudness (integrated), Loudness range.

## Camera Glide Checks (CAMERA_GLIDE_MASTER_SPEC.md)

| Check | Status | Detail |
|---|---|---|
| `CHECK_NO_STATIC_SLIDESHOW` | **PASS** | min active >0.45px=100%, max frozen <0.15px=0% |
| `CHECK_ZERO_CAMERA_SHAKE` | **FAIL** | high-freq flips=90, max accel var=9.234 px/f^2 — failed: shot 1 (flips=78, var=9.23), shot 2 (flips=12, var=1.58) |
| `CHECK_TRUE_3D_PARALLAX` | **PASS** | median affine parallax RMSE 0.45 px, >2px outlier fraction 18.3% |
| `CHECK_NO_DEAD_CUT_EDGES` | **FAIL** | min boundary speed ratio=35% of shot median — failed: shot 1 (35% of median) |

## Patterns

The research found 183 patterns of the style. 30 are decided here by measure: 5 hold, 10 do not, 15 could not be measured. 117 more are judged by eye (to_judge.md), and 11 need listening. Without a transcript (not requested), 25 script patterns are skipped; the rest is checked as usual.

| Pattern | Holds | Yours | Theirs |
|---|---|---|---|
| P023 Shot count and cutting density: 10–22 shots per video, three density levels | **no** | 2.9 shots/min (2 shots) | 10.7–21.6 shots/min |
| P024 Shot duration profile: short shots mixed with a few long takes that carry about half of the running time | **no** | shots of ≥ 5 s hold 100 % of the time | 26–81 % |
| P025 First cut arrives within the first seconds; the video opens directly on the protagonist in motion | **no** | frame 0 differs by 0.1 Y′; opening camera speed 7.28 % width/s | 0.0–7.0 Y′; 9–156 % width/s |
| P029 The frame is practically never locked off | **no** | camera moving 100 | 92–100 |
| P037 Transition repertoire: the short cross-dissolve is the default join; one video is cut-led | **no** | dissolves among transitions 0 | 14–100 |
| P076 Motion is rendered at the full frame rate: no stepped (on-twos / on-threes) cadence | **no** | new pictures per second 1.8 | 18.7–25.5 |
| P078 Whole-picture stills of a quarter second or more in about half of the shots, more often late in the shot | **no** | 100 % of shots hold a still of ≥ 8 frames | 35 %–86 % |
| P114 Shot-level tone, contrast and saturation sit in a narrow, repeatable band | **no** | brightness 94; contrast 113; saturation 0.31 | 60–129; 165–201; 0.31–0.57 |
| P136 Every video swings widely in brightness between shots and contains at least one dark shot | **no** | shot brightness spans 9 levels, darkest shot 94 | spans 69–112 levels; at least one shot darker than 70 |
| P141 The opening across all directions: voice, caption, music, camera move and character action all start on the first frame | **no** | first frame luma 81; camera 7.28 % width/s at the start; words not measured | first-frame luma 55–147; camera moving from frame 0; first word at 0.00 s, 6–9 words in 2 s |
| P001 One continuous voice-over carries the whole video at 200-235 words per minute | – | skipped: no transcript (not requested) |  |
| P002 No intro and no outro: voice at full level within 0.1 s, last word 0.04-0.52 s before the end of the file | – | no audio track |  |
| P003 Pauses are short, frequent and sit only at punctuation: about 26 per minute, median 0.23 s, none of 0.5 s | – | skipped: no transcript (not requested) |  |
| P004 Sentence profile: 12-21 sentences per minute, median 9-18.5 words, long sentences broken by 2-5-word beats | – | skipped: no transcript (not requested) |  |
| P007 'You see,' opens an explanation: once per video, either right after the hook or at about two thirds | – | skipped: no transcript (not requested) |  |
| P010 No call to action, greeting, narrator 'I' or closing question anywhere in the ten scripts | – | skipped: no transcript (not requested) |  |
| P013 People are called by role, not by name; no dates; at most three figures per video | – | skipped: no transcript (not requested) |  |
| P015 Spoken-style sentence openers: 29-50 % of sentences start with So / But / And / Then / You see | – | skipped: no transcript (not requested) |  |
| P017 No dramatic pause: the reveal and the last line are preceded by the ordinary 0.2 s gap, and the bed does not drop | – | skipped: no transcript (not requested) |  |
| P038 Dissolve length: about six frames (a quarter of a second), 4–8 frames in four cases out of five | – | not measured |  |
| P125 Master: about -14 LUFS integrated, loudness range 1.6-3.5 LU, true peak -1.1 to -2.9 dBTP, 48 kHz stereo, no clipping | – | no audio track |  |
| P126 Loudness is flat over the running time; the loudest moment lies in running speech in the middle, never at the final effect | – | no audio track |  |
| P127 A continuous bed fills every pause: the mix never falls silent, and the pause floor sits 15-19 dB under the voice | – | no audio track |  |
| P128 Stereo: a centred, practically mono mix (correlation 0.98-1.00, side 21-32 dB under mid) that widens only in short bursts | – | no audio track |  |
| P133 Every shot is spoken over: 163 of 164 shots contain narration, at 3.3-3.9 words per second | – | skipped: no transcript (not requested) |  |
| P027 The video ends on a settled final picture, without fade-out or end card | yes | last 12 frames at 6.11 % width/s; last frame differs by 0.2 Y′ | 0.1–7.1 % width/s (9 of 10); within 1.9 Y′ |
| P030 Shots start and end in motion; moves run through the boundaries | yes | both sides moving at 100 % of 1 joins; 0 % of shots start at rest, 0 % end at rest | 80 % of joins (119/148); 4 % start at rest, 12 % end at rest |
| P031 Push-in is the default move: seven of ten shots end closer than they began | yes | 50 % of shots grow > 3 % (push in) | 48 %–90 % |
| P041 Absent editing devices: no fades through black or white, no geometric wipes, no title or end cards | yes | no fade | no fade through black or white |
| P142 The ending across all directions: last caption word on the last frame, voice ends 0.04-0.52 s before the file, camera nearly at rest, an effect in the last shot, no fade | yes | camera 6.11 % width/s at the end, last frame step 0.2 Y′ | camera nearly at rest; no fade; last word ends 0.04–0.52 s before the end |

To judge by eye and from the transcript (statements in to_judge.md): stills P028, P044, P045, P047, P048, P049, P050, P061, P062, P063, P064, P065, P066, P067, P068, P069, P175, P070, P071, P072, P073, P074, P176, P177, P178, P179, P075, P180, P095, P096, P101, P102, P104, P105, P109, P112, P113, P119, P120, P122, P138, P145, P146, P147, P148, P150, P154, P181, P182, P165, P166, P169, P170; frames P026, P032, P033, P034, P035, P036, P039, P040, P042, P043, P046, P051, P052, P053, P054, P055, P056, P057, P058, P059, P060, P077, P079, P080, P081, P082, P083, P084, P085, P086, P087, P088, P089, P090, P091, P092, P093, P094, P097, P098, P099, P100, P103, P106, P107, P108, P110, P121, P123, P124, P139, P151, P153, P155, P156, P159, P161, P163, P164, P168, P172; context P149, P152, P183.

Skipped without a transcript: P001, P003, P004, P007, P010, P013, P015, P017, P133, P005, P006, P008, P009, P011, P012, P014, P018, P019, P020, P021, P022, P140, P167, P173, P174.

To listen to (Claude cannot hear the mix): P111, P129, P130, P131, P132, P135, P144, P157, P158, P160, P162.

Not rules of the style, so never counted: R001, R002, R003, R004, R005, R006, R007, R008, O001, R009, U001, O006, R010, R011, U002, R012, R013, U003, R014, O002, O007, O003, O004, O005, U004, R015, R019, R016, U005, R017, R018 (rejected by the research, seen once, or undeterminable).

Captions are not checked, so the caption patterns are left out: P016, P115, P116, P117, P118, P134, P137, P143, P171.

