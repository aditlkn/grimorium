# Grimorium rooms

Lets players join a game from their own phones. One Durable Object per room.

## Run it locally

```bash
npm install
npm run dev          # in server/, on port 8787
npm run dev -- --host   # in the project folder, in a second terminal
```

No Cloudflare account is needed. To use real phones, put them on the same
Wi-Fi and open the "Network" address Vite prints on the storyteller's device.

The room's rules are tested by `npm test` in the project folder.

## Put it online

```bash
npx wrangler login
npm run deploy
```

Then build the app with `VITE_ROOMS_URL` set to the address this prints. On
GitHub, add it as a repository variable with that name. Without it, the app
hides everything about rooms.
