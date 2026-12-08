# Royal Dartwords

An open-source, cross-device **semantic word-darts** game inspired by Dartwords—featuring a royal velvet-and-gold animated dartboard, **Sir Darty** AI/offline hints, a progressive **Clue Ladder**, and real-time **2-Player & 4-Player** multiplayer!

## Features

- **Play Offline (Solo):** 10 darts per puzzle, progressive Clue Ladder (Category, Type & Length, First Letter, Oracle Hint), Puzzle Archive, and shareable emoji grids.
- **Play Online (2P & 4P Quick Match):** Turn-based duels where players throw one by one—first to hit the Bullseye wins! Includes optional Royal AI Bot rivals.
- **Play Multiplayer (Private & Public Rooms):**
  - **Private Rooms:** Create a 6-character room code to invite friends.
  - **Public Global Rooms:** Browse and join open rooms from any device.
- **Dual Semantic Engine:**
  - Works out-of-the-box with a built-in **Offline Semantic Engine**.
  - Optionally add a **Google Gemini API key** (`gemini-3.5-flash-lite`) in Settings or `.env` for real-time AI scoring and dynamic Sir Darty hints on any English word.
- **Cross-Device & Touch Friendly:** Responsive layout for mobile, tablet, and desktop with tap-to-inspect darts and Web Audio synthesized sound effects.

## Quick Start

```bash
# 1. Install dependencies
npm install

# 2. Run in development (two terminals)
npm run server      # Starts WebSocket server on port 5174
npm run dev:lan     # Starts Vite dev server accessible on LAN & all devices
```

## Production / Single-Port Deployment (All Devices)

Build the frontend and serve both the static app and WebSocket multiplayer server from one port:

```bash
npm run build
npm start
```

Open `http://localhost:5174` (or your server/LAN IP) on any phone, tablet, or desktop browser.

## Deploy to Render (Free Hosting)

This repository includes a [`render.yaml`](render.yaml) Blueprint:

1. Push this folder to a GitHub repository.
2. Go to [Render Dashboard](https://dashboard.render.com/) → **New +** → **Blueprint** (or **Web Service**).
3. Connect your GitHub repo—Render automatically detects `render.yaml` (`npm install && npm run build` and `npm start`).
4. Optionally add `VITE_GEMINI_API_KEY` in Environment Variables and click **Apply**!

## Environment Variables (Optional)

Copy `.env.example` to `.env` if you want to pre-configure keys:

```env
VITE_GEMINI_API_KEY=
VITE_WS_URL=
PORT=5174
```

## License

Licensed under the [MIT License](LICENSE). Contributions are welcome!
