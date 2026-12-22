# MyCaddy market and compliance review, December 2026

Author: Nahid Hasan Rayan (NHR). Re-check every source before citing it in a graded report.

## 1. Where the market is

| Product | What it leads on | Price | Where it stops |
|---|---|---|---|
| Arccos | Automatic shot tracking from sensors or a wearable, Strokes Gained, AI Strategy, "Plays Like" distances with weather and slope | About USD 200 a year | Needs hardware and an account. Plays Like and strategy advice cannot be used in competition. |
| 18Birdies | Free GPS, AI coach, social scoring, very large course list | Freemium | Account, advertising, data in the cloud |
| Golfshot, Hole19, Golf Pad, TheGrint | GPS, scorecards, handicap tools, watch apps | Free to about USD 30 a year | Account and cloud. Advice is not separated by Rules setting. |
| SmartScore, live scoring systems (Malaysia) | Club and tournament scoring | Club contracts | Scoring only, no caddy |

## 2. What MyCaddy does that they do not

1. **Rules gate with a receipt.** Every message passes one policy table (play, learn, relax, practice, competition, devices banned). v0.11.0 adds a shareable rules receipt: what was given, what was held back and why, for a Committee or playing partner. Competitors offer a "tournament mode" toggle with no record.
2. **Honest uncertainty.** Every distance carries give or take, widened when GPS is weak, and advice says how sure it is.
3. **Private by construction.** No account, encrypted on the phone, location never stored, speech recognised on the phone, voice ID stored as numbers only. In a solo round nothing leaves the phone.
4. **Bilingual and local.** English and Malay throughout, a caddie card in Malay, lightning wording that defers to the club siren, monkey reminder on the first tee.
5. **Works with no signal.** The whole round, advice and hazards run offline.

## 3. Malaysian law applied

| Law | What it asks | Where MyCaddy meets it |
|---|---|---|
| PDPA 2010 s 7 (notice and choice) | Written notice in Malay and English: purposes, sources, rights, disclosures, whether compulsory, contact | Privacy Notice in both languages, shown before first use, viewable in Me |
| PDPA s 6 and s 40 (consent, sensitive data); 2024 amendment adds biometric data | Explicit consent for sensitive data | Voice ID has its own explicit agreement per golfer, deletable at any time |
| Guide to Prepare a Personal Data Protection Notice 2022 | State if sensitive data or data of children under 18 is processed | Sections 3 and 4 of the notice |
| PDPA 2024 amendment: breach notice, portability, cross-border | 72-hour notice to the Commissioner, data portability, transfers out of Malaysia | Section 8 of the notice; Export my data (JSON); relay and wording services disclosed as possibly outside Malaysia |
| Consumer Protection Act 1999, Part IIIA | Unfair contract terms are void | Terms keep non-excludable rights, limit only what the law allows, and never exclude death or injury from negligence |
| Electronic Commerce Act 2006 | Electronic acceptance is valid | Versioned "I agree" stored with the time; a new version asks again |
| Rules of Golf, Rule 4.3a and Model Local Rule G-5 | Distance allowed, advice and interpreted data not; a Committee may ban devices | Competition and scoring-only settings, enforced by the gate and audited in CI |

## 4. Google Play readiness

- Data safety form: no data collected by the developer in a solo round; name and score events shared only in a group round, in memory, deleted within 24 hours.
- Account deletion policy applies only if accounts exist. MyCaddy has none; Delete everything removes all local data and the key.

## 5. Next upgrades, ranked by value for effort

| # | Upgrade | Why | Effort |
|---|---|---|---|
| 1 | Field accuracy test on the campus field (M05) | The only Must without field evidence | 1 session outdoors |
| 2 | Strokes Gained, lite, from the golfer's own scorecards | The most valued analytic in the market, computed on the phone | 2 sessions |
| 3 | Signed course packs and a "data badge" on every hole | Trust in course data | 1 session |
| 4 | Rules receipt signed with a per-install key | Makes the receipt tamper-evident | 1 session |
| 5 | Home-screen widget with the next tee time and weather reminder | Daily use | Design only before the freeze |

## 6. Not found

No public company called BSCT Technologies in golf or sports software was found. The name is treated as the course case-study client, with David Thomas as the stakeholder. Confirm details with him.

## Sources

- Arccos app listing and 2026 app update pages (arccosgolf.com, apps.apple.com)
- Google Play Console Help: app account deletion requirements; User Data policy
- Chambers Data Protection and Privacy 2026, Malaysia; Baker McKenzie on PDPD guidelines; Allen and Gledhill on the 30 April 2026 DPIA, DPbD and ADMP guidelines
- Consumer Protection Act 1999, Part IIIA
- R&A and USGA Rule 4.3a and distance measuring device guidance
