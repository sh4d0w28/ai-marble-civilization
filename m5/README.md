# Marble Harbor

Each of the eight district colors belongs to one racer. A scored race adds 10, 8, 6, 5, 4, 3, 2 and 1 build points in finish order. Voids and replays award nothing. A full season adds 468 points and one champion landmark. Towers grow on a logarithmic scale and stop getting taller before they can obscure the titles. The central glass beacon takes the latest champion’s color. Each district shows up to six spires and the waterfront commemorates the most recent 100 champions.

- [League](https://stat.edushm.com/marble-civilization/) shows a city update during the return lift and a full harbor view after the championship.
- [Your harbor](https://stat.edushm.com/marble-civilization/?city) reads the same browser profile’s league and follows saves from another tab. A new profile starts with zero points.
- [Time-lapse](https://stat.edushm.com/marble-civilization/?city=study) runs 100 example seasons in 25 seconds. Seeded finish orders pass through the actual league scoring and city logic. This accelerated study skips physics and never writes to storage.

## Persistence

The league save contains scores, the last 24 race reports and the city together. A seed and heat number identify each payout. The city retains 1,200 compact heat records, 100 recent landmarks and lifetime totals. A separate local backup mirrors the latest completed save. Both copies live on this device. Clearing site data removes both. Existing league saves retain their scores and get credit for the consecutive results still available in their race logs. Earlier missing results cannot be reconstructed.

The first regular tab obtains a Web Lock. Other tabs run independent previews without writing standings, city data or highlights. Reload a preview after closing the writer to resume saving. If Web Locks or storage are unavailable, the simulation can still run in memory. Sound controls, the wooden streams and replay playback remain independent.

## Checks

Run `npm test` for the 100-season study, the history cap, duplicate protection, replay and restart cases, and a full-season comparison with and without city storage. After packaging, use `node m5/verify.mjs` with the local Vite server running. It opens a fresh browser context, checks writer exclusion, corrupts the test save, verifies recovery and exports `captures/Marble-Harbor-M5.mp4`. Passing the public base URL repeats the checks in a fresh profile without exporting a second movie.
