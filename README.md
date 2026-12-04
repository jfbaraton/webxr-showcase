# Beach Volley XR

A small WebXR beach volleyball playground using Node.js and Three.js. The ball responds to gravity, the ground, net, player and hands. Hands follow Quest input poses when available and otherwise stay in front of the camera. The player is represented by a collision capsule; the headset is the player's view.

## Run locally

Install Node.js 20 or newer, then run:

```sh
npm install
npm start
```

Copy `.env.example` to `.env` and set `PORT` to choose the listening port. The `.env` value overrides an existing `PORT` environment variable; without either, the default is 3000. Open http://localhost:3000 for a desktop preview. WASD moves, left/right arrows turn, and Space serves the ball. WebXR requires a secure context: localhost works for a desktop browser, but a Quest accessing another machine needs HTTPS.

## Deploy

Copy the project to your server, install Node.js 20 or newer, run `npm install --omit=dev`, and start with `PORT=3000 npm start` (in PowerShell: `$env:PORT=3000; npm start`). Run it under your process manager and configure your HTTPS reverse proxy to forward requests to `http://127.0.0.1:3000`. Serve it from the domain root, and ensure the certificate is valid and trusted by the Quest. Allow WebXR in any applicable Permissions-Policy and iframe configuration; opening the page directly avoids iframe restrictions.

## Test on Quest 3

1. Open the HTTPS URL in Meta Quest Browser and select **Enter VR**. Grant requested permissions.
2. Use the left stick to move and the right stick to turn. Move controllers or tracked hands to strike the ball. If an input pose is unavailable, the corresponding hand stays in front of the player.
3. Check that the ball bounces on sand, contacts the net and player, and responds to hand movement. If Enter VR is unavailable, check HTTPS, browser WebXR support, and headset permissions.

This is a lightweight arcade simulation, not a full volleyball rules engine. Fast-moving objects may occasionally pass through colliders.

