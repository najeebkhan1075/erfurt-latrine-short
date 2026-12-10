# Erfurt Latrine Disaster - soundtrack cue sheet

All sound is original: synthesized in numpy/scipy by `sfx_gen.py` / `instruments.py`, placed by `sfx.py` / `music.py`, mixed lean (`render_cache.py` + `lean_mix.py` + ffmpeg limiter).
Voice = `voice/voice.wav` (avocado_v2:vdc_3756, speed 135, atempo 1.04), gain only. Music +3 dB standard section targets (ducked -3 dB under speech), SFX events -6 dB under naive level, ambience beds unreduced. Respectful: music dead stop on "collapsed" through the tragedy line; no splash, no death jokes.

## Master
- mix.wav: **-14.2 LUFS** integrated, true peak **-1.3 dBFS** (ffmpeg ebur128 verified; ceiling spec -1.2 dBTP), 48 kHz stereo 24-bit, exactly 65.075 s.
- Premaster -19.9 LUFS / TP -1.7; master gain +6.2 dB into ffmpeg alimiter (limit 0.85, level=false).
- Voice stem reference -20.07 LUFS before master gain.

## Music cues
| time s | cue |
|---|---|
| 0.00 | hook: theme A1-A2 tutti, snare fill under floor gave way |
| 4.60 | setting: theme A1-A2 light, Henry/Conrad/Louis dispute |
| 12.60 | action march: crowd gathers, rotten beams, more weight |
| 23.55 | snare roll into dead stop on collapsed |
| 24.58 | DEAD STOP - music silent through tragedy, respectful |
| 32.55 | warm return pad: stone alcove, ladders, Henry leaves |
| 45.65 | analogy: music-box theme over bookshelf |
| 52.10 | physics march returns soft |
| 56.10 | warm pad: floor nobody checked |
| 61.10 | callback golden cathedral, swung vibes |
| 64.80 | final chord on rotten wood strong |

## SFX cues
| time s | frame | cue | what | kind | naive LU | applied LU | measured rel voice |
|---|---|---|---|---|---|---|---|
| 0.00 | 0 | amb_hall | hall air, distant cathedral bell breeze (hook-setting-action) | bed | -29 | -29.0 | -29.0 |
| 24.58 | 737 | amb_quiet | quiet held breath after collapse, through tragedy line | bed | -20 | -20.0 | -20.0 |
| 32.48 | 974 | amb_hall2 | warm hall/cathedral air returns (alcove-ladders-analogy-callback) | bed | -30 | -30.0 | -30.0 |
| 1.09 | 33 | bell_knock | cathedral bell knock on Erfurt (hook) | event | -10 | -16.0 | -16.0 |
| 4.54 | 136 | hall_murmur | nobles murmur in the hall (no voices made out) | event | -12 | -18.0 | -18.1 |
| 15.08 | 452 | beam_creak | rotten beams: first creak under the floor | event | -9 | -15.0 | -15.0 |
| 20.93 | 628 | weight_creak | adding weight: timber creak and rattle | event | -8 | -14.0 | -14.0 |
| 24.58 | 737 | floor_collapse | floor collapsed: timber tear and deep thud, then quiet (no splash, no voices) | event | -6 | -12.0 | -12.0 |
| 32.48 | 974 | stone_held | luckily: stone alcove held, soft stone clink | event | -11 | -17.0 | -17.0 |
| 39.22 | 1177 | ladders | rescuers with ladders: wood clatter and steps | event | -9 | -15.0 | -15.0 |
| 44.39 | 1332 | emperor_bell | became emperor: distant cathedral bell | event | -8 | -14.0 | -14.0 |
| 45.55 | 1366 | shelf_creak | bookshelf analogy: shelf creak | event | -9 | -15.0 | -15.0 |
| 47.77 | 1433 | shelf_strain | titles/weight/rot: shelf strain creak | event | -10 | -16.0 | -16.0 |
| 52.02 | 1561 | physics_clink | physics: quiet load clinks | event | -11 | -17.0 | -17.0 |
| 58.26 | 1748 | memorial_bell | floor nobody checked: soft memorial bell | event | -14 | -20.0 | -20.0 |
| 61.02 | 1830 | callback_steps | calm cathedral steps, callback | event | -16 | -22.0 | -22.0 |
| 61.82 | 1854 | theatre_step | quiet step 2/3 in callback | event | -16 | -22.0 | -22.0 |
| 62.62 | 1878 | theatre_step | quiet step 3/3 in callback | event | -16 | -22.0 | -22.0 |
| 64.18 | 1925 | final_chime | soft triangle chime on the final chord | event | -12 | -18.0 | -18.0 |
