# Phone spike (P0)

Purpose: find out what really works on the M62 before more is built on it. The spike answers six questions. Record every result in the table at the end, including the failures.

| # | Question | Passes when |
|---|---|---|
| 1 | Does the phone reach the relay? | `/health` shows JSON on mobile data and on WiFi |
| 2 | Can the app be built and installed? | An APK installs and opens without a crash |
| 3 | Does the encrypted store work? | Settings does not say "not encrypted", and a scored hole survives a force stop |
| 4 | Does speech work? | The test safety alert is spoken |
| 5 | How accurate is the GPS? | Distance error over a measured line: 90% within 5 m (a target, report the real number) |
| 6 | Does the app keep working offline? | A round in airplane mode works and the relay `/health` shows no new connection |

Later, once the app runs: 20 kill-and-restart trials (`docs/evidence/KILL-RESTART-LOG.md`) and the one-hour battery run (`docs/evidence/BATTERY.md`).

## A. Prepare the phone

1. Settings, About phone, tap Build number 7 times. Developer options now exists.
2. Developer options, switch on USB debugging.
3. Keep the phone charged and note its Android version.

## B. Question 1: reach the relay (5 minutes, no tools)

1. Open `https://mycaddy-relay.onrender.com/health` in the phone's browser on WiFi. Wait up to a minute if it was asleep.
2. Turn WiFi off and repeat on mobile data.
3. Note `lobbies` and `connections`. You will compare them later.

## C. Question 2: build and install the APK

Use whichever route Account A's `SHIP-P5A-APP.md` gives. Send me that file if you are not sure, and I will write exact steps for it. The routes are:

- GitHub Actions: its `android-apk` workflow builds an APK that you download from the run page. No Android tools on the laptop. The workflow has never been run, so expect fixes.
- A cloud build service, if the workflow fails.
- A local build with Android Studio, which is the heaviest.

Install without a cable: copy the APK to the phone, open it, allow "install unknown apps" for that app when asked. Install with a cable: install Android platform-tools, plug in the phone, accept the prompt on the phone, check that `adb devices` lists it, then `adb install app.apk`. Use the cable when you need logs: `adb logcat`.

## D. Questions 3, 4 and 6: use the app

1. Open the app. Note any red warning about storage, and what Settings says about encryption.
2. Score a hole, force-stop the app, reopen it. The score must be there.
3. Press the test lightning alert. It must be spoken and shown as text.
4. Turn airplane mode on, play a few holes, turn it off. Open `/health`: `connections` must not have gone up because of the offline round.
5. Set the relay address, create a lobby and check that `/health` now shows `lobbies: 1`.

## E. Question 5: GPS on a measured line

Why a line: the caddy shows distances, and a distance is the difference of two readings, so shared drift cancels. Measuring along a tape tests what the player sees.

1. Find open sky, away from buildings and trees, such as a football pitch or running track.
2. Lay out a straight line with marks every 10 m from 0 to 150 m (16 marks), using a tape or measuring wheel. Pegs, cones or chalk are fine.
3. At each mark hold the phone steady for 20 seconds and record 3 readings with latitude, longitude and accuracy. Use the app's own location readout if it has one, because that is the code that will ship, or any GPS logger app that records accuracy.
4. Write a csv with this header, one row per reading, `tape_m` being the tape distance from mark 0:

   ```
   point,tape_m,lat,lng,accuracy_m
   M0,0,1.55860,103.63760,4.1
   M10,10,1.55869,103.63760,3.8
   ```

5. Run the check:

   ```
   npx tsx tools/evidence/gps.ts --line readings.csv
   ```

   It prints median, 90th percentile, largest error, bias and the share within 5 m.
6. Repeat once with trees overhead, and once with a different phone position (hand, pocket). Report each result separately.

Absolute position error (`gps.ts readings.csv`, columns `point,true_lat,true_lng,lat,lng,accuracy_m`) needs true coordinates, which are hard to get better than 1 to 2 m. Report the line result as the main number and say which method you used.

## F. Results table

| # | Result | Evidence (screenshot or number) | Notes |
|---|---|---|---|
| 1 | | | |
| 2 | | | |
| 3 | | | |
| 4 | | | |
| 5 | | | |
| 6 | | | |

Send me the table and any error text. A failed row is a useful result: it tells us what to change before the app is built further.
