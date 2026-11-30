# Gradient Descent: Sydney

A two-minute driving game for NeurIPS week. You drive from Bondi to Barangaroo,
past landmarks renamed after NeurIPS 2026 workshops, in a car that upgrades
itself. The finish line is Rekodo, where Airtree's "Off the record" social is held.
There is a public leaderboard, and a button that copies your result as a picture for social media.

It is a parody made for fun. It is not affiliated with or endorsed by the
NeurIPS Foundation. The Cryptography Incident Review Group is a real,
independent group and has nothing to do with this game.

## Play it on your own computer

You need [Node.js](https://nodejs.org) version 20 or newer. Nothing else is installed.

```
npm run dev
```

Then open http://localhost:3000. Scores are kept in memory, so they vanish when you stop it.

## Put it on the internet with Vercel

1. In Vercel, add a new project and import this GitHub repository.
   Leave the framework preset as "Other". There is no build step. Deploy.
2. In the project, open **Storage**, add an **Upstash Redis** database from the
   Marketplace, and connect it to the project. Vercel then fills in the
   database address and password as environment variables
   (`KV_REST_API_URL` and `KV_REST_API_TOKEN`).
3. Redeploy so the game picks them up. The leaderboard now works for everyone.

Until step 2 is done the game still plays; the leaderboard says it is not connected.

### Optional settings (Project Settings, Environment Variables)

| Name | What it does |
| --- | --- |
| `ADMIN_TOKEN` | A long random password of your choosing. Lets you remove a name from the board (below). |
| `BOARD_CLOSES_AT` | A date and time, e.g. `2026-12-10T18:00:00+11:00`. After it, the board stops taking new times. |

Never put these values in a file in this repository.

### Removing a name from the board

The name filter is short and will miss things. To remove every entry under a
name, run this in a terminal, with your site address and your `ADMIN_TOKEN`:

```
curl -X DELETE https://YOUR-SITE/api/scores \
  -H "Authorization: Bearer $ADMIN_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"handle": "the name"}'
```

### Link previews on social media

`public/og.png` is the picture shown when the link is posted. (`public/off-the-record.jpg` is the event poster on the finish screen; replace the file to change it.) If a platform
shows no picture, open `public/index.html` and change `/og.png` in the
`og:image` line to the full address, e.g. `https://your-site/og.png`.

## Changing the game

Almost everything you would want to change is in one file,
[`public/js/content.js`](public/js/content.js): the six legs, the sign text, the
jokes, the verdicts, and the difficulty numbers. After changing difficulty, run

```
npm run sim
```

Three robot drivers play the course and print their times. Today: a clean run
is about 74 s, a casual run about 81 s, and a driver who never touches the
controls gets home in about 107 s. If someone does worse than that, the car
takes over, so nobody takes more than two minutes.

`npm test` checks the leaderboard service.

## How it is built

The project is split so that each file has one job. That is the main idea worth
taking from it: when parts are separate, you can change or test one without
breaking the others.

| File | Its one job |
| --- | --- |
| `public/js/content.js` | **The content.** The route as a list. No logic. |
| `public/js/track.js` | Turns that list into the road: a row of short segments. |
| `public/js/game.js` | **The rules.** Where the car is, what it hit. No drawing. |
| `public/js/render.js`, `sprites.js`, `backdrops.js` | **The drawing.** Reads the game's state and paints a frame. |
| `public/js/ui.js` | Text on screen, the two menus, the leaderboard list, the score card. |
| `public/js/main.js` | The loop: read controls, advance the rules, draw. Sixty times a second. |
| `api/scores.js` | **The server.** Receives times and hands out the top 20. |
| `lib/validate.js` | Checks every score the server receives. The browser is never trusted. |
| `lib/store.js` | Where scores live. A database on Vercel, plain memory on your computer. |

A few choices, and why:

- **The road is a drawing trick, not 3D.** It is a stack of flat strips, each
  smaller and higher than the last, as in 1980s arcade racers. It loads in a
  moment and runs on any phone.
- **No image files.** The car, the signs and the skyline are drawn from shapes.
- **No installed packages.** The game uses only what browsers and Node.js
  already provide, so there is no third-party code to keep patched. The three
  fonts are open-source and served from this site (`public/fonts`).
- **Touch screens get steering help.** Holding a side of a phone is a blunt
  control, so on touch the steering is gentler, bends push the car outwards
  less, and the kerb acts as a wall. Keyboard players get none of this. The
  two numbers are `TOUCH_DRIFT` and `TOUCH_STEER` in `content.js`.
- **Everyone drives the same road.** Objects are placed from a fixed seed, so
  the leaderboard is fair.
- **The browser makes no calls to anyone else.** The site's security headers
  (`vercel.json`) forbid it.

## Known limits

- **The leaderboard is for bragging rights.** The server refuses impossible
  times, limits how often one visitor can post, and filters names. But the
  game runs in the player's browser, so a determined person could post a
  made-up time. Do not hang a prize on it without checking.
- **One best time per browser.** Each browser gets a random ID, and only its
  best time is kept. No accounts, emails or other personal details are collected.
- **The database connection has only been tested against a stand-in.** The
  first real deployment is the first real test. Post a time and check it
  appears on a second device.
