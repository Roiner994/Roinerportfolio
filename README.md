# Roiner Hernandez - Portfolio

Personal portfolio of Roiner Hernandez: a terminal-style single page (hero video, experience, projects, contact) with an AI chat mode backed by a Vercel Function.

## Stack

React 18, Vite 6, Tailwind CSS 4, motion, lucide-react, TypeScript, Vercel Functions + Vercel Analytics.

## Scripts

- `npm run dev`: Vite frontend only (the dev server also serves `/api/chat`).
- `npm run dev:vercel`: Vercel local environment with frontend and API.
- `npm run build`: production build into `dist/`.
- `npm run preview`: serve the production build locally.
- `npm run typecheck`: `tsc --noEmit`.

## AI mode with Vercel Functions

The AI terminal mode uses a root-level Vercel Function at `api/chat.ts`.

1. Copy `.env.example` to `.env.local`.
2. Add your `OPENROUTER_API_KEY`.
3. Optionally change `OPENROUTER_MODEL`.
4. Run the app with `npm run dev:vercel` or `vercel dev` to serve both the Vite frontend and the function together.

Recommended local flow:

```bash
npm i
cp .env.example .env.local
npm run dev:vercel
```

Required server env vars:

- `OPENROUTER_API_KEY`

Optional server env vars:

- `OPENROUTER_MODEL`
- `APP_URL`
- `APP_NAME`

## Folder map

- `api/`: Vercel Function (`chat.ts`) and the portfolio context it feeds the model.
- `src/app/`: `App.tsx` and the hero/terminal components (`components/hero/`, `components/ui/`).
- `src/data/`: portfolio content (profile, experience, projects, skills) in ES/EN.
- `src/lib/`: i18n (`LanguageContext`) and project media loader.
- `src/assets/projects/`: project screenshots bundled by Vite; `src/styles/`: Tailwind, theme, fonts.
- `public/`: static files served as-is (hero video, avatars, CVs, project demo media).
