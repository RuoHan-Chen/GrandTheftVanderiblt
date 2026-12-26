# Multiplayer relay

A Cloudflare Durable Object, one room per name. It tells players who is in the room and passes poses between them. Clients adapt their send rate by distance to the nearest other real player (8 Hz close, stepped down by 1 Hz per 10 players to a 3 Hz floor; 4 Hz mid; 1 Hz far; 0.5 Hz idle heartbeat). Rooms hold up to 50 players. `GET /status?room=lobby` returns `{ online, max }` so the client can distinguish a full lobby from other connection failures.

The wire format is in `src/net/protocol.ts`, shared with the game.

Guests and signed in players can chat, and every line is filtered. Guest lines are not recorded. A signed in client sends its login token with each line, and the relay records the line in Supabase (`log_chat`, see
[supabase](../supabase/README.md)) before anyone sees it. The token is sent only to the relay in `src/core/config.ts`, or a local one in development.

A room also remembers two shared things: the helicopters, and where the one FSAE car was left.

The `k1-speed` room also runs go-kart races (`src/net/kartSession.ts`, messages in `src/net/kart.ts`): check in, vote, grid, lights, laps and results. Punches do nothing to anyone in a race.

The lobby also has fake players (`CONFIG.bot`, `src/npc/botLobby.ts`). There are up to `count` of them however
many real players are in, and they take nobody's place. Who is online comes from the clock, so an empty lobby does no work. While somebody is in, the relay works out a
second of movement at a time and sends it as one message a second (`src/net/botWire.ts`), to games that join with `&bots=1`. Set `count` to 0 and
run the deploy workflow by hand to turn them off. One in ten goes looking for real players (`seekOdds`), the rest do their own thing.
They give lifts on their bikes and scooters, and take up some invites to tag (`tagOdds`). They find their way with `src/campus.bin`, a map of what is solid at body height: run `npm run build:botmap` in the repo root and
commit it after moving buildings, trees or paths.

```bash
cd server && npm install
npm run dev          # local server on http://localhost:8788
npx tsx test.mjs     # checks against it (URL=wss://... to test a deployed one)
npm run deploy       # needs `npx wrangler login` once
```

## Limits

Set in `src/limits.ts`, `wrangler.toml` and `ROOMS` in `src/net/lobby.ts`:

- Only the rooms in `ROOMS` exist. An interior with a new `networkRoom` must be added there. `npm run dev` allows any room, for the tests.
- A connection is closed if it does not say hi within 10 seconds, sends nothing for 5 minutes, or sends more than about 40 messages a second.
- Each address may join 120 times and ask for the status or news 600 times a minute. Campus wifi shares addresses, so keep these generous.
- A mute follows the account, not the connection.
- What a player's ball or disc does (`src/net/sports.ts`) is passed on up to 8 times a second, only from someone on foot and near where the throw starts. The last one is kept for whoever joins next. Scores never come from it.
- A kart lap counts only from a racer whose poses went round the track, in a time that fits the relay's clock. The ten fastest ever, one a player, stay in the room's storage for the hall's all time screen.
- A race time counts only on the day's route, from someone the relay saw on foot at the start and then the finish, in a time that fits its own clock.
- A basketball streak counts only from someone the relay saw on foot near a hoop for long enough to score it.
- A round of disc golf counts only from the ring on Alumni Lawn, and the relay times it from the first target and scores it from the throws the player reports. It does not see the disc fly.

To point the game at a local server: `http://localhost:5173/?mp=ws://localhost:8788/ws`. `?name=Ann` sets the name used when joining the shared lobby.

The [relay workflow](../.github/workflows/deploy-relay.yml) deploys the Worker
on every push to `main` that changes the relay or a file it imports. A deploy
disconnects everyone who is playing, so the list of paths in that file is worth keeping.
The secrets `CLOUDFLARE_ACCOUNT_ID` and `CLOUDFLARE_API_TOKEN` belong in the
`production` environment (repository settings, Environments), which only `main` can use. Do not add them as repository secrets: any branch's workflow could read those.
