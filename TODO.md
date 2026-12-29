# TODO

## Daily mode: leaderboard

Today's daily mode is local-only — every device tracks its own attempt and there is no
cross-player ranking. To turn it into a real Wordle-style leaderboard:

- Backend submission endpoint accepting `{ dailyDate, outcome, turns, elapsedMs, royalsDefeated, attemptCount, tutorial, ... }`.
- Anti-cheat: sign each daily run server-side (HMAC over the seed + startedAt) and require
  the signature on submission. Reject runs whose claimed seed doesn't match `seedFor(date)`.
- Server-side anti-replay: only honour the *first* submission per (player, dailyDate). Retries
  may still be allowed locally, but the leaderboard freezes the original attempt.
- Some kind of player identity — anonymous device key for v1, sign-in for cross-device.
- Display: top-N for today on the menu, your own placement, and a small "yesterday's
  results" view so people who play late aren't left out.
