# Copilot Instructions

Personal portfolio site (React 18 + TypeScript SPA, Create React App, MUI v5, `react-query` v3, React Router v6). The entire app lives in `site/` — run all npm commands from there. The Express backend (`haldave-github-pages-webapp`, Azure App Service) is a separate repo; this repo is frontend only.

## Commands (run in `site/`)

```bash
npm install
npm start                 # dev server on http://localhost:3000
npm run build             # production build -> site/build
npm test                  # react-scripts test (Jest, watch mode)
npm test -- --watchAll=false                                   # single run
npm test -- --watchAll=false src/Services/hooks/AddStatus.test.tsx   # one file
npm test -- --watchAll=false -t "book save"                    # one test by name
```

No separate lint script; ESLint runs through CRA (`react-app`, `react-app/jest` config) during `start`/`build`.

## Deployment

Pushing to `main` triggers `.github/workflows/main.yml`: `npm ci && npm run build` in `site/`, gzips `build/*.js`, and deploys `site/build` to GitHub Pages via `actions/deploy-pages`. (`npm run deploy` / `gh-pages` also exists in `package.json` and the README, but CI uses the Pages artifact flow.)

## Architecture

- `src/index.js` wraps `<App />` in **`HashRouter`** (required for GitHub Pages; URLs are `#/work`, etc.). Routes are declared in `src/App/App.tsx`; nav entries (icon/link/title) come from `getPage()` in `src/Services/PageService.tsx` — adding a page means updating both.
- `App.tsx` also owns the `QueryClientProvider` (`Services/api/ItemsQueryClient.tsx`, `staleTime` 60s) and picks the MUI light/dark theme from `useThemeDetector` (OS preference).
- Folders: `Content/` = page-level components (books/games dashboards & collections under subfolders), `UI/` = reusable components (each in its own folder, with optional `*.module.css`), `Services/hooks/` = all data access, `Types/types.ts` = shared types.
- **Dashboard auth**: `/dashboard` is wrapped in `ProtectedRoute`, which validates the JWT in `sessionStorage` (`dashboard_token`) with `GET /auth/session`. `Login` sends the password and authenticator code via `useLogin` (`POST /auth/login`); sign-out calls `POST /auth/logout` to revoke the session.
- **Diary**: the authenticated dashboard's Diary tab uses `Services/api/diaryApi.ts` and private backend `/diary` routes. Its rich-text document is validated server-side and rendered through React elements, never arbitrary HTML. Diary contents stay in component memory, not browser storage or the shared query cache; logout unmounts the dashboard. Preserve drafts on conflicts and local-date changes.

## Data-fetching conventions

- API base URL comes from `process.env.REACT_APP_API_BASE_URL` (`.env.development` is empty so requests go through the CRA `proxy` in `package.json`; `.env.production` points at the Azure backend; override locally via `.env.local`).
- Reads go through `useItems(type)` → `GET /Items/{type}`; the query key is the `type` string. Books and games both read the shared `"Hobbies"` key (`useBooks` / `useGames`), and "current" items use `"currentRead"` / `"currentGame"`.
- Mutations are hand-written hooks in `Services/hooks/books/` and `Services/hooks/games/` (not `useMutation`). Each hook uses plain `fetch`, manages its own `isLoading`/`error`/`success` state, reads the token from `sessionStorage` (`dashboard_token`, redeclared per file) and sends `Authorization: Bearer <token>`. On success they must call `queryClient.invalidateQueries` for the relevant current-item key **and** `"Hobbies"`.
- Component tests (`src/Content/AddStatus.test.tsx`) render the dashboards with the add hooks mocked. Tests for hooks use `renderHook` with a `QueryClientProvider`, mock `global.fetch` via `jest.spyOn`, and assert on the request body and the invalidated query keys (see `src/Services/hooks/AddStatus.test.tsx`).
