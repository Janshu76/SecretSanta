# Anti-Bad-Gift Secret Santa

A mobile-first React, TypeScript, and Vite frontend for the privacy-first Secret Santa app. It connects directly to the FastAPI backend and wraps room creation, participant gift cards, private reveals, and organizer tools in vintage winter storybook scenes.

## Run locally

Requires Node.js 18 or newer. Start the FastAPI backend separately (the default API address is `http://localhost:8000`), then run:

```bash
cd frontend
npm install
npm run dev
```

Set `VITE_API_BASE_URL` in `frontend/.env` if the backend runs elsewhere:

```env
VITE_API_BASE_URL=http://localhost:8000
```

The app includes `/` (create a room), `/r/:roomCode` (claim/login and gift card), `/r/:roomCode/reveal` (private match), and `/r/:roomCode/admin?token=...` (organizer dashboard). Participant sessions use a room-scoped token in local storage; the organizer token is sent in the `X-Admin-Token` header.

## Background music

Put your audio file at `frontend/public/audio/bg-song.mp3`. The player loops it across routes and starts playback after the first interaction if the browser blocks autoplay. If you use another path, edit `AUDIO_SRC` at the top of `src/components/BackgroundMusicPlayer.tsx`.

To adjust playback, edit the configuration block at the top of that same file. `DEFAULT_PLAYBACK_RATE` is currently `0.75`; try values such as `0.65`, `0.85`, or `1.0`. `DEFAULT_VOLUME` controls volume from `0.0` to `1.0`, and `PRESERVE_PITCH` controls whether slowing the song changes its pitch.

## Build

```bash
npm run build
npm run preview
```

## Deploy to Vercel

Import the repository into Vercel and set **Root Directory** to `frontend`. Use the Vite preset, `npm run build`, and `dist` as the output directory. Add `VITE_API_BASE_URL` with the public FastAPI backend URL. `vercel.json` provides the SPA rewrite so room, reveal, and admin deep links load correctly. Configure the backend CORS origins to include the deployed frontend domain.
