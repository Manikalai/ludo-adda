# Ludo Pasanga

Online Ludo, Snakes & Ladders and Battleship you can play with friends by sharing a link. No accounts needed.

**Play:** https://manikalai.github.io/ludo-adda/

- **Play with friends online:** create a room for 2–4 players, share the link and start once everyone has joined.
- **Play vs computer:** you play Red against 1–3 computer players.
- **Pass and play:** everyone takes turns on one device.

Live moves go through the free public HiveMQ relay (`wss://broker.hivemq.com:8884/mqtt`). The whole game is the single file `index.html`.

## Releasing changes

Run `./release.sh` before each commit. It stamps a new version in `index.html`, `sw.js` and `version.json`. Open copies of the game check `version.json` when opened, when brought back on screen and every minute while visible, then clear their saved files and reload (after the current game finishes, if one is in progress).

## More games

Pallanguzhi, Aadu Puli Attam, Carrom, Reversi, Navakankari and Daayam each live in `games/<id>.js` and plug into one shared engine. Every game has online rooms, play vs computer and pass and play.
