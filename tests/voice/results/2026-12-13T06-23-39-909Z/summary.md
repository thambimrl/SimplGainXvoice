# SimplGainX voice agent: noisy retail-counter test

Run: 2026-12-13T12:47:44.268Z · model: default · 156 runs · 12 spoken questions · noise: counter_babble, full_counter, pos_beeps_music

| Noise level (SNR) | Runs | Correct | Asked to repeat (safe) | Wrong | No response | Median time to answer |
|---|---|---|---|---|---|---|
| clean | 12 | 42% | 0% | 0% | 58% | 1.4 s |
| 20 dB | 36 | 33% | 0% | 0% | 67% | 1.5 s |
| 10 dB | 36 | 36% | 0% | 0% | 64% | 1.4 s |
| 5 dB | 36 | 36% | 0% | 0% | 64% | 1.5 s |
| 0 dB | 36 | 31% | 3% | 3% | 64% | 1.4 s |

SNR = how much louder the voice is than the shop noise. 20 dB is a quiet shop; 5 dB is a busy counter with music and beeps; 0 dB means noise as loud as the voice.

## Wrong answers

- en_croma_tv · full_counter 0 dB: amount 45000 vs 40000 (heard: "Which card should I use for a $40,000 Kia Chroma?")
