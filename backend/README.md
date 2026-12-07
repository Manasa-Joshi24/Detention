# DETENTION: THE MIDNIGHT ESCAPE — Backend

Server-authoritative Node.js + Express.js + TypeScript REST API for **DETENTION: THE MIDNIGHT ESCAPE**.

## Setup

1. Install dependencies:
   ```bash
   npm install
   ```
2. Copy `.env.example` to `.env` and adjust values as needed:
   ```bash
   cp .env.example .env
   ```

## Commands

| Command | Description |
|---|---|
| `npm run dev` | Start development server with hot reload (`tsx watch src/server.ts`) |
| `npm run build` | Compile TypeScript to `dist/` (`tsc`) |
| `npm start` | Run compiled production server (`node dist/server.js`) |
| `npm run typecheck` | Run TypeScript type checking without emitting files (`tsc --noEmit`) |
| `npm test` | Run Vitest test suite (`vitest run`) |
