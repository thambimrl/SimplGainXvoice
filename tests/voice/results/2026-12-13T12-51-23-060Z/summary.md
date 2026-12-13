# SimplGainX voice agent: noisy retail-counter test

Run: 2026-12-13T13:33:19.755Z · model: default · 156 runs · 12 spoken questions · noise: counter_babble, full_counter, pos_beeps_music

| Noise level (SNR) | Runs | Correct | Asked to repeat (safe) | Wrong | No response | Median time to answer |
|---|---|---|---|---|---|---|
| clean | 12 | 92% | 0% | 8% | 0% | 1.7 s |
| 20 dB | 36 | 86% | 0% | 14% | 0% | 1.6 s |
| 10 dB | 36 | 94% | 0% | 6% | 0% | 1.7 s |
| 5 dB | 36 | 92% | 0% | 8% | 0% | 1.6 s |
| 0 dB | 36 | 72% | 11% | 14% | 3% | 1.6 s |

SNR = how much louder the voice is than the shop noise. 20 dB is a quiet shop; 5 dB is a busy counter with music and beeps; 0 dB means noise as loud as the voice.

## Wrong answers

- hi_amazon_laptop · pos_beeps_music 20 dB: amount 55 vs 55000 (heard: "Amazon pe 55,000 ka laptop le raha hun, kaun sa card use karun?")
- en_petrol · full_counter 20 dB: card CheQ AU Credit Card vs BPCL SBI Card Octane (heard: "Filling petrol for ₹3,000 at Indian Oil. Which card?")
- ta_bpcl_diesel · full_counter 0 dB: spoke an amount without calling the engine (heard: "₹1000 க்கு பீஸ் எவ்வளவு? எந்த கார்டு?")
- en_myntra · none clean: card CheQ AU Credit Card vs Kiwi YES Bank RuPay (heard: "Mintre shopping 6,500 rupees. Which card gives the most back?")
- en_myntra · counter_babble 20 dB: card CheQ AU Credit Card vs Kiwi YES Bank RuPay (heard: "Myntra shopping, 6,500 rupees. Which card gives the most back?")
- en_myntra · counter_babble 10 dB: card CheQ AU Credit Card vs Kiwi YES Bank RuPay (heard: "Myntra shopping 6,500 rupees. Which card gives the most back?")
- en_myntra · counter_babble 5 dB: card CheQ AU Credit Card vs Kiwi YES Bank RuPay (heard: "Myntra shopping 6,500 rupees. Which card gives the most back?")
- en_myntra · counter_babble 0 dB: card CheQ AU Credit Card vs Kiwi YES Bank RuPay (heard: "Myntra shopping 6,500 rupees. Which card gives the most back?")
- en_myntra · full_counter 20 dB: card CheQ AU Credit Card vs Kiwi YES Bank RuPay (heard: "Mantra shopping, 6,500 rupees. Which card gives the most back?")
- en_myntra · full_counter 5 dB: card CheQ AU Credit Card vs Kiwi YES Bank RuPay (heard: "Mintrè shopping 6.500 rupees, which card gives the most back?")
- en_myntra · full_counter 0 dB: card CheQ AU Credit Card vs Kiwi YES Bank RuPay (heard: "Mintriss shopping 6,500 rupees. Which card gets the most back?")
- en_myntra · pos_beeps_music 20 dB: card CheQ AU Credit Card vs Kiwi YES Bank RuPay (heard: "Mintre shopping 6,500 rupees. Which card gives the most back?")
- en_myntra · pos_beeps_music 10 dB: card CheQ AU Credit Card vs Kiwi YES Bank RuPay (heard: "Mintriss shopping 6,500 rupees. Which card gives the most back?")
- en_myntra · pos_beeps_music 5 dB: card CheQ AU Credit Card vs Kiwi YES Bank RuPay (heard: "Mantra shopping 6,500 rupees. Which card gives the most back?")
- hi_jio · counter_babble 0 dB: amount 4799 vs 799 (heard: "4799 का कौन सा कार्ड?")
- hi_jio · pos_beeps_music 0 dB: card CheQ AU Credit Card vs Airtel Axis Bank Card (heard: "रिचार्ज 799 का। कौन सा कार्ड?")
