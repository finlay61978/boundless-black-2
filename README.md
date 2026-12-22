# Boundless Black 2 player

A site and Windows app that patches your own Pokémon Black 2, shuffles it, and plays it in private rooms with friends. It contains no game files and never uploads yours.

- `server.js`: serves the site and runs the rooms. Start it with `npm start`. It has no dependencies.
- `src/`: the page (`head.part`), the patching and shuffling engine (`core.js`) and the page script (`main.js`). Run `sh build.sh` after changing them.
- `desktop/`: the Windows app. The "Windows app" workflow builds `Boundless-Black-2-Setup.exe` and adds it to Releases. Set the site address in `desktop/config.json` first.
- Raise `VER` in `src/main.js` whenever the shuffle rules change, so old saves aren't loaded into a different game.
- Optional `ICE_SERVERS` setting: a JSON list with a TURN relay, for players whose networks block direct video.

Hack by magickappy. Starter details from BB2 Randomizer (MRLN) and Universal Pokémon Randomizer. The player is EmulatorJS (GPL), loaded from its own site. Not linked to Nintendo, Game Freak or The Pokémon Company.

## Accounts

Sign-in, saved runs and cloud saves live in `accounts.js`. Set `DATABASE_URL` to a Neon Postgres connection string to switch them on; tables are created by themselves. `DATA_FILE=accounts.json` keeps them in a file instead, for testing or a home server. With neither, players just pick a name and everything stays in their browser.
