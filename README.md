# BattleSheep — LOG2990 · Équipe 111

Multiplayer **turn-based RPG** built for **LOG2990 — Projet de logiciel d'application Web** (Polytechnique Montréal, session 2025-1).

Design, implement, test, and deploy a full-stack web game: game editor, live sessions, combat, chat, and real-time sync over WebSockets.

| | |
|---|---|
| **Course** | [LOG2990](https://www.polymtl.ca/programmes/cours) — Web application software project |
| **Team** | Équipe 111 |
| **GitLab (course)** | [LOG2990-111](https://gitlab.com/polytechnique-montr-al/log2990/20251/equipe-111/LOG2990-111) |
| **GitHub (mirror)** | [`log2990-battlesheep`](https://github.com/aspectLight/log2990-battlesheep) |

## Features

- **Game editor** — create and edit maps, tiles, items, and game templates
- **Character creation** — avatars, attributes, metadata
- **Live multiplayer** — waiting room, access codes, room lock, turn-based gameplay
- **Combat system** — dice, actions, turn timer, win conditions
- **Real-time UX** — Socket.IO, in-game chat, notifications
- **Admin** — game management and session oversight
- **CI/CD** — GitLab pipeline (Pages + EC2 server deploy via tags)

## Tech stack

| Layer | Technologies |
|-------|----------------|
| **Client** | Angular 19, Angular Material, RxJS, Socket.IO client |
| **Server** | NestJS 11, Express, Socket.IO, Swagger |
| **Data** | MongoDB (Mongoose) |
| **Shared** | TypeScript monorepo (`client` / `server` / `common`) |
| **Quality** | ESLint, Prettier, Jest (unit tests), GitLab CI |
| **Deploy** | GitLab Pages (static client), AWS EC2 (server) |

## Project structure

```
├── client/          # Angular SPA (BattleSheep UI)
├── server/          # NestJS API + WebSocket game logic
├── common/          # Shared enums, DTOs, constants
├── static/          # Static assets
├── DEPLOYMENT.md    # GitLab Pages & EC2 deployment
├── CONTRIBUTING.md  # Team workflow & code review
└── README-AI.md     # AI-assisted testing (course disclosure)
```

### Server modules (high level)

- `game` — game templates and edition
- `live-session` — rooms, turns, combat, timers, game state

## Getting started

### Prerequisites

- [Node.js](https://nodejs.org/) (LTS)
- MongoDB (local or remote URI in server config)

### Install

```bash
cd client && npm ci
cd ../server && npm ci
```

### Run locally

```bash
# Terminal 1 — API + WebSockets
cd server && npm start

# Terminal 2 — Angular dev server (http://localhost:4200)
cd client && npm start
```

### Tests

```bash
cd server && npm test
cd client && npm test
```

## Deployment

Official course deployment uses **GitLab CI** (tag `deploy_*`, Pages + EC2). See [DEPLOYMENT.md](./DEPLOYMENT.md).

## Development

Team conventions: [CONTRIBUTING.md](./CONTRIBUTING.md).

## AI disclosure

Test automation and scenario generation with AI tools are documented in [README-AI.md](./README-AI.md), per course requirements.

## License & academic use

Course project — Polytechnique Montréal. Base starter code provided by LOG2990 staff; team implementation for équipe 111. Do not reuse without permission where course policy applies.
