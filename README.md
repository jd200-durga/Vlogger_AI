# VLOGGER_AI

VLOGGER_AI is a distraction-free, long-form-video learning platform. It intentionally avoids Shorts, reels, infinite vertical feeds, comments, and upload flows in the first version so learners can search for a topic, choose a video, and stay focused on their goal.

## What is included in this starter version

- Vanilla HTML/CSS/JavaScript frontend with a simple local login and a goal-first search experience.
- Node.js backend that keeps the YouTube API key private on the server.
- YouTube Data API search endpoint configured for long videos only via `videoDuration=long`.
- Demo fallback data so the product can run before a real API key is configured.
- Static serving path where Node.js serves the browser app from `public`.

## Project structure

```text
Vlogger_AI/
├── server/
│   ├── index.js        # Node.js API and static app server
│   └── youtube.js      # YouTube API integration and video normalization
├── public/
│   ├── index.html      # Frontend shell
│   ├── app.js          # Browser application
│   └── styles.css      # VLOGGER_AI visual design
├── test/
│   └── youtube.test.js # Backend utility tests
├── .env.example
├── package.json
└── README.md
```

## Prerequisites

- Node.js 20 or newer.
- A YouTube Data API v3 key for live video search.

## Setup from scratch

1. Create your local environment file:

   ```bash
   cp .env.example .env
   ```

2. Add your YouTube API key to `.env`:

   ```bash
   YOUTUBE_API_KEY=your_real_key_here
   PORT=4000
   CLIENT_ORIGIN=http://localhost:4000
   ```

3. Start the full stack in development:

   ```bash
   npm run dev
   ```

4. Open the app at `http://localhost:4000`.

## API endpoints

### `GET /api/health`

Returns the backend health state and whether a YouTube API key is configured.

### `GET /api/videos/search?q=web%20development&maxResults=12`

Searches YouTube for long-form videos and returns normalized video objects for the frontend player and result cards. If `YOUTUBE_API_KEY` is not configured, it returns demo learning videos with `source: "demo"`.

## Run production locally

```bash
npm start
```

The Node.js server serves the static frontend from `public` and exposes the API under `/api`.

## Next milestones

1. Replace local-only login with real authentication.
2. Add a personal learning dashboard with saved goals and watch history.
3. Add playlists, notes, and Pomodoro-style focus sessions.
4. Add stronger content filters and topic categories.
5. Add deployment configuration for the chosen cloud host.
