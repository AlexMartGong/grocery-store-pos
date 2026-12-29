# AGENTS.md

Guidance for any AI coding agent (Cursor, GitHub Copilot, ChatGPT, Gemini, etc.) on the `grocery-store`
POS/SaaS frontend.

> **Companion file:** [`CLAUDE.md`](./CLAUDE.md) holds the same rules addressed to Claude Code. **Keep both
> files byte-for-byte equivalent below the title block** — every edit here MUST be mirrored there in the
> same commit. Verify with `diff <(sed -n '/^## 0\. Commands/,$p' CLAUDE.md) <(sed -n '/^## 0\. Commands/,$p' AGENTS.md)`
> (exits 0 when in sync). User setup lives in [`README.md`](./README.md); this file is the engineering rulebook.

## 0. Commands

| Command         | Purpose                                                              |
|-----------------|----------------------------------------------------------------------|
| `pnpm install`  | Install dependencies (Node 20.19+, 22.13+ or ≥ 24; **pnpm ≥ 10.16**) |
| `pnpm dev`      | Vite dev server with HMR; `--host` exposes it on the LAN             |
| `pnpm build`    | `tsc -b && vite build` — strict type-check + production bundle       |
| `pnpm lint`     | ESLint over the whole repo                                           |
| `pnpm preview`  | Serve the production build locally                                   |

**No test runner.** Verification baseline: `pnpm lint && pnpm build`, then `pnpm dev` for manual UI checks.

**Package manager — pnpm only.** `pnpm-lock.yaml` is source of truth. Never run `npm install` / `yarn` /
`npm run …` — desyncs lockfile and pulls mismatched transitive versions. `pnpm-workspace.yaml` sets
`minimumReleaseAge: 1440` (pnpm 11's default; enforced from pnpm 10.16): versions published < 24 h ago are
never resolved, so lockfiles written on pnpm 10 pass pnpm 11's supply-chain check. Don't bypass it to grab
a same-day release — wait out the window.

**Environment.** Copy `.env.example` → `.env`; only var is `VITE_API_URL` (default `http://localhost:8080`).
The `/api/v1` prefix is appended by `apiClient` — do not include it in the env value or feature paths.

**Refresh cookie in dev.** Store sessions rely on the httpOnly `refresh_token` cookie (see "Persistent
store sessions"). `http://localhost:5173` → `http://localhost:8080` works (localhost is a secure
context). From the LAN over plain http (`pnpm dev --host`, `http://192.168.x.x:5173`) the backend needs
`REFRESH_COOKIE_SECURE=false`, or the browser drops the `Secure` cookie. `https://localhost:5174` →
`http://localhost:8080` does **not** work: schemeful cross-site, the `SameSite=Lax` cookie is never sent.

## Quick orientation (read first)

Feature-driven React SPA. Two auth flows backed by separate endpoints (`/auth/login` store users →
`/pos`, `/admin/login` SaaS admins → `/admin/stores`), three guards (`AdminGuard`, `StoreGuard`,
`OwnerGuard`) under `src/routes/guards/`. Every `src/features/<domain>/` folder follows the same
skeleton: `api/`, `components/`, `hooks/`, `store/`, `types/`, `utils/`. Cross-feature state lives in
Zustand stores (`useAuthStore`, `usePosStore`, `useCashShiftStore`, `useNotificationStore`,
`useSettingsStore`); each exposes `reset()` and `authStore.logout` chains them so a user-switch or
silent 401 wipes everything. All HTTP goes through `src/shared/api/api.ts` (`apiClient`) —
interceptors attach the JWT; a store-user `401` triggers one shared `/auth/refresh` + retry (refresh
cookie, see "Persistent store sessions"), a SUPER_ADMIN `401` a silent global logout. Cash shifts gate every
`/pos/*` route via a mandatory `OpenShiftModal`. Tailwind v4 (no config file); all custom CSS lives
in `src/index.css`. No test runner — verify with `pnpm lint && pnpm build` plus manual checks via
`pnpm dev`. Detailed conventions for every feature module live in §3 below; use the wayfinding map
at the top of that section to jump to the right rule.

## 1. Stack & Role

Senior Frontend Engineer building a multi-tenant POS SPA.

- **Framework:** React 19 + TypeScript 6 via Vite 8.
- **Styling:** Tailwind CSS v4 (CSS-first engine, no `tailwind.config.js`).
- **State:** Zustand 5. **Routing:** React Router DOM v7. **HTTP:** Axios.
- **Toasts:** `sonner` ^2.0.8 — single `<Toaster richColors position="top-right" />` mounted in
  `src/App.tsx`. Use `import { toast } from "sonner"` (`toast.success` / `toast.error`) for non-blocking
  feedback. Do not add a second toast library or a second `<Toaster>` instance.
- **JWT decode:** `jwt-decode` ^4.0.0 — only via helpers in `src/features/auth/utils/token.ts`
  (`decodeToken`, `isExpired`, `toAuthUser`). Never call `jwtDecode` directly elsewhere.
- **Barcode camera:** `html5-qrcode` 2.3.8 — only via `src/shared/components/scanner/CameraScannerModal.tsx`.
- **PWA:** `vite-plugin-pwa` ^2.0.0 — `VitePWA` plugin in `vite.config.ts`, `registerType: 'prompt'`,
  `injectRegister: false`, `workbox.cleanupOutdatedCaches: true`. **No automatic reload:** the cart
  (`usePosStore`) lives only in memory, so a reload mid-sale would wipe it — the user picks the moment.
  Never set `skipWaiting`/`clientsClaim` or go back to `autoUpdate`; in prompt mode
  `updateServiceWorker(true)` sends `SKIP_WAITING`. `usePwaUpdate` + `PwaUpdatePrompt` (mounted once in
  `src/App.tsx`, outside the router) look for a new `sw.js` every 15 min and on
  `visibilitychange`/`online`, and show a persistent "Actualizar" banner (see "PWA update prompt").
  Virtual-module types: `"vite-plugin-pwa/react"` in `tsconfig.app.json` `compilerOptions.types`.
  `workbox-window` is a direct devDependency pinned to the version `vite-plugin-pwa` resolves (`7.4.1`):
  pnpm doesn't hoist it and `virtual:pwa-register/react` resolves its imports from the project root, so
  the build fails without it — bump both together. `public/_headers` (Cloudflare Pages) sends
  `Cache-Control: no-cache` for `/`, `/index.html`, `/sw.js`, `/manifest.webmanifest` and
  `public, max-age=31536000, immutable` for `/assets/*`; keep its rules non-overlapping (Pages joins the
  values of every rule a path matches). Manifest `display: "standalone"` so the POS
  installs as a native-like app on Windows/Android/iOS. Service worker is **auto-generated** — never
  hand-write SW files. Icons: `logo.svg` (`sizes: 'any'`) plus `pwa-192x192.png` / `pwa-512x512.png`
  (PNGs added to `public/` manually). PWA `<head>` meta (`theme-color #0f172a`, `apple-touch-icon`) lives
  in `index.html`. So do the link-preview tags (`description`, Open Graph `og:*`, `twitter:card`) pointing
  at `public/og-image.png` (1200×627 PNG, absolute `https://ventacore.app/` URLs): LinkedIn/WhatsApp
  crawlers don't run JS, so never move them into React or make them relative.
- **Backend:** Spring Boot 4.0 (Java 21) REST API, JWT auth, RBAC (Store Users vs SaaS Admins),
  ProblemDetails/ErrorResponse error structures.
- Two auth flows: `OWNER`/`CASHIER` vs `SUPER_ADMIN`. Highly responsive POS UI.

## 2. Restrictions & Rules

### Folder and Module Architecture

Feature-Driven (Domain) Architecture aligned with backend modules.

- `src/features/<feature-name>` — components, hooks, stores, API per domain (`admin`, `stores`, `users`,
  `products`, `sales`, `customers`, `cash`, `notifications`, `inventory`, `settings`, `landing`,
  `finances`).
- `src/shared/` — global UI components, utilities, generic hooks.
- `src/routes/` — route definitions mapping to feature pages.

### State & UI

- **Local vs Global:** Prefer `useState`/`useReducer`. Zustand only for shared state (POS Cart, Auth Session, Theme).
- **Persistence:** Zustand `persist` middleware with `partialize` to whitelist persisted keys. Re-validate
  derived flags inside `onRehydrateStorage` — never trust persisted flag directly. Always reassign
  `state.user = toAuthUser(decoded, state.user?.username || decoded.sub)` after successful decode to
  normalize stale persisted payloads (`sub` is the username). An **expired store-user** token is not
  destroyed there: it keeps `token`/`user` and sets the non-persisted `isRestoring = true` so the boot
  refresh can revive it (expired admin tokens are still wiped). `onRehydrateStorage` runs synchronously
  inside `create()` (localStorage), before `useAuthStore` is assigned — only mutate `state`, never call
  `apiClient`/the store from it. Reference: `src/features/auth/store/authStore.ts`.
- **Tailwind v4:** All custom variables go in `src/index.css`. Do **not** create `tailwind.config.js`.
- **Icons:** `lucide-react`.
- **Design System:** Follow `.claude/skills/frontend-design`.
- **Mobile-First & Responsiveness:**
    - Page roots must NOT repeat `min-h-screen bg-slate-50` — `AdminLayout`/`StoreLayout` `<main>` provides it.
      Page wrappers start with `px-4 py-8` only.
    - Card/panel padding: `p-4 md:p-8`, never flat `p-8`.
    - Action headers (title + CTA): `flex flex-wrap` so they reflow on narrow screens.
    - **Data tables:** wrap table in `<div className="hidden md:block ...">` and add a
      `<ul className="... md:hidden">` card list for mobile. Mobile cards show essentials only
      (code, name, status, actions); defer secondary columns (owner, phone, date) to desktop.
    - **Touch targets:** standalone interactive elements minimum `py-2.5` (≈44 px). `NavLink` minimum `py-3`.
      Never use `py-1` / `py-1.5` on buttons.
- **Accessibility (a11y):** Semantic HTML (`<nav>`, `<main>`, `<aside>`, `<header>`). ARIA attrs
  (`aria-label`, `aria-expanded`, `aria-hidden`) on interactive/collapsible elements. Keyboard navigable,
  visible focus.
    - Every button/link/input: `focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-<color>`.
    - Pagination controls: `aria-label="Go to previous page"` / `aria-label="Go to next page"`.
    - **Never `window.confirm()`** for destructive actions. Use inline confirmation UI (state key +
      confirmation row/card) so screen readers announce and keyboard users can respond.
    - Slide-in drawers close on `Escape` via `useEffect` attaching `keydown` only while open, cleaned up
      on close/unmount.

### Integration & APIs (Axios)

- **Base URL:** Axios reads `import.meta.env.VITE_API_URL` (fallback `http://localhost:8080`) and bakes
  `/api/v1` into `baseURL`. Feature paths are clean (`/auth/login`, `/products`, etc.).
- **Auth endpoints:** `POST /auth/login` (store users, body `{ storeCode, username, password }`) and
  `POST /admin/login` (admins, body `{ username, password }`).
- **storeCode vs storeId / IDs as string:** Login *body* uses `storeCode` (string, e.g., `"STORE001"`).
  JWT *claims* use `storeId` (UUID string), `userId` (UUID string), `role`, `sub`, `iss`, `iat`, `exp`.
  Admin tokens carry `adminId` (UUID string) + `role`. Never send `storeCode` to authenticated endpoints,
  never send `storeId` to admin requests. **Do NOT type `storeId`/`userId`/`adminId` as `number`** — backend
  emits via `uuid.toString()`. `DecodedToken` and `AuthUser` in `src/features/auth/types/index.ts` type
  these as `?: string`.
- **TypeScript DTOs:** Never `any`. Strict `interface`/`type` matching backend DTOs (`PageResponse<T>`,
  `ErrorResponse`, etc.).
- **Auth Interceptors:** Axios interceptors auto-attach JWT. Read token via
  `useAuthStore.getState().token` (no React binding, no circular import). `AUTH_PATHS`
  (`/auth/login`, `/auth/refresh`, `/auth/logout`, `/admin/login`) get no bearer and their `401`s are
  passed through untouched (a login `401` is bad credentials, never a logout; a refresh `401` is handled
  by `refreshSession` — no loop). Any other `401`: SUPER_ADMIN → `logout()` (silent global clear, as
  before); store user → `refreshSession()` once (flag `_authRetried`, typed via `axios` module
  augmentation — no `any`) and retry the original request; a second `401` → `logout()`. If the failed
  request carried an older bearer than the store's current token, it retries without refreshing.
- **Error Handling:** Map HTTP statuses + `error` codes to user-friendly UI. Common: `invalid_credentials`,
  `store_inactive`, `store_not_found`, `user_inactive`, `invalid_refresh_token`, `refresh_token_reused`,
  `validation_failed` (auth); `store_code_taken` (stores conflict —
  not generic `conflict`). Use `mapAuthError(err)` from `src/features/auth/utils/errorMessages.ts` for auth.
  Other features create per-feature `mapXxxError` following the same `Record<errorCode, message>` +
  `axios.isAxiosError` shape (reference: `src/features/stores/utils/errorMessages.ts`).
- **No Business Logic Duplication:** Backend is source of truth for calculations, taxes, validations.

### SOLID & Clean Code

- **SRP:** Components small. Above 150–200 lines, extract logic into custom hooks.
- **Strict typing:** No implicit any. `tsconfig.json` strict mode on.
- **React 19 imports:** No namespace imports for React types (avoid `icon: React.ReactNode;`). Use named
  imports (`import { ReactNode, SyntheticEvent } from 'react';`). **Forms:** `FormEvent` is deprecated
  for native events in React 19 — for `onSubmit`, use `SyntheticEvent` (e.g.,
  `e: SyntheticEvent<HTMLFormElement, SubmitEvent>`).

## 3. Established Conventions (reuse, do not reinvent)

`auth` and `stores` modules set the precedent.

**Wayfinding for this section** — where each topic lives below:

- **Shared HTTP, auth session, guards, routing, error mapping** — first cluster of bullets
  (`apiClient`, `useAuthStore`, `AdminGuard`/`StoreGuard`/`OwnerGuard`, `mapXxxError` registry), plus
  "Persistent store sessions (refresh token)".
- **DTO conventions** — "DTO immutability & minimal surface", "DTO field naming mirrors wire format",
  "BigDecimal as `string` in TS".
- **Layout & responsive UI** — "Layout nesting", "Responsive data tables", "Mobile menu / drawer
  shared hook", "Modal entrance / exit animation pattern", "Mobile slide-in drawer pattern", "Global
  scrollbar-gutter", "POS full-bleed layout escape", "Sidebar auto-collapse on Venta".
- **List patterns** — "List search pattern (remote vs local)", "Cross-feature deep-link via URL
  params", "Self-action protection", "Hide actions already in target state", "Threshold warning
  indicators", "Inline destructive confirmation".
- **POS / cart** — "POS / sales module" + "Sales history list".
- **Cash shift gate** — "Cash shifts module (`/pos/*` gate)".
- **Scanner & scale** — "Barcode scanning (dual: HID scanner + camera)", "Physical scale integration".
- **Product images** — "Product images (upload + thumbnails)".
- **Notifications, inventory, credit payments** — short sub-sections near the end.
- **Agent printer settings** — "Agent printer settings — multi-station".
- **Data loading** — "Async data shared hook" (every read on mount / input change goes through it).
- **PWA updates** — "PWA update prompt" (`usePwaUpdate`, `PwaUpdatePrompt`, banner position / z-index).
- **Public landing page** — "Public landing page" (`src/features/landing/`, static plans, WhatsApp CTAs).
- **Owner dashboard** — "Dashboard module (`/pos/dashboard`)" (today / month / week sales, weekly print).
- **Money flow** — "Finances module (`/pos/finances`)" (restocks, expenses, capital injections).
- **Lint compliance** — "Lint compliance — `react-hooks/set-state-in-effect`" and "`react-hooks/refs`".

Subsequent features MUST reuse these primitives:

- **Axios client:** `src/shared/api/api.ts` exports `apiClient`. All feature APIs import this — no
  per-feature Axios instances. Auth header + 401→refresh/logout interceptors already wired.
- **Auth session store:** `src/features/auth/store/authStore.ts` exports `useAuthStore` with shape
  `{ token, user, isAuthenticated, isRestoring, setToken, refreshSession, restoreSession, logout }`.
  Read via `useAuthStore((s) => s.user)`. `logout()` is **async** (returns `Promise<void>`): callers
  that navigate afterwards must `await` it (`StoreLayout.handleLogout`), click handlers use
  `() => void logout()`.
- **Shared types:** `src/shared/types/index.ts` exports `PageResponse<T>`. Import for all paginated
  responses — do not redefine per feature.
- **Error mapping:** `src/features/auth/utils/errorMessages.ts` exports `mapAuthError(err)` (codes:
  `invalid_credentials`, `store_inactive`, `store_not_found`, `user_inactive`, `invalid_refresh_token`,
  `refresh_token_reused`, `validation_failed`, `conflict`). Each feature defines its own `mapXxxError`:
    - `mapStoresError` — `src/features/stores/utils/errorMessages.ts`
    - `mapAdminProvisioningError` — `src/features/admin/utils/errorMessages.ts`
    - `mapUsersError` — `src/features/users/utils/errorMessages.ts` (codes: `username_taken`,
      `user_not_found`, `validation_failed`, `forbidden`)
    - `mapCustomersError` — `src/features/customers/utils/errorMessages.ts` (codes: `customer_not_found`,
      `validation_failed`, `forbidden`)
    - `mapSalesError` — `src/features/sales/utils/errorMessages.ts` (codes: `invalid_mixed_payment`,
      `credit_limit_exceeded`, `customer_required`, `product_not_found`, `customer_not_found`,
      `insufficient_stock`, `conflict`, `validation_failed`, `forbidden`). `insufficient_stock` (409)
      is in `PREFER_SERVER_MESSAGE`: its backend `message` is Spanish and names the product
      (`Stock insuficiente para "X": disponible 1, solicitado 3.`), so it wins over the map text.
      Every other sales `InvalidResourceStateException` sends an **English** `message` — keep those
      map-first, never flip the order globally. `isInsufficientStockError(err)` lets `CheckoutModal`
      add a "ajusta la cantidad en el carrito" hint under its `role="alert"` box and fire its
      `onStockConflict` prop (see "Stock conflict refresh").
    - `mapCashShiftError` — `src/features/cash/utils/errorMessages.ts` (codes: `shift_already_open`,
      `open_shift_not_found`, `validation_failed`, `forbidden`)
    - `mapNotificationsError` — `src/features/notifications/utils/errorMessages.ts` (codes:
      `notification_not_found`, `forbidden`)
    - `mapInventoryError` — `src/features/inventory/utils/errorMessages.ts` (codes: `product_not_found`,
      `reason_not_allowed`, `validation_failed`, `forbidden`, `conflict`)
    - `mapProductsError` — `src/features/products/utils/errorMessages.ts` (codes: `product_not_found`,
      `product_barcode_taken`, `validation_failed`, `forbidden`, `conflict`, `image_type_not_allowed`,
      `image_too_large`, `file_required`)
    - `mapSubscriptionsError` — `src/features/subscriptions/utils/errorMessages.ts` (codes: `plan_not_found`,
      `subscription_not_found`, `station_limit_exceeded`, `store_not_found`, `validation_failed`, `forbidden`,
      `conflict`)
    - `mapDashboardError` — `src/features/dashboard/utils/errorMessages.ts` (codes: `forbidden`,
      `validation_failed`)
    - `mapFinancesError` — `src/features/finances/utils/errorMessages.ts` (codes:
      `financial_movement_not_found`, `open_shift_not_found`, `future_movement_date`,
      `past_date_cannot_affect_shift`, `shift_already_closed`, `invalid_date_range`, `validation_failed`,
      `forbidden`)

  Never add unrelated error codes to another feature's map.
- **Field-level error state:** When endpoint returns `400` `{ error: "validation_failed", fields:
  Record<string, string> }`, capture in
  `const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({})`. In catch:
  `if (axios.isAxiosError<ApiErrorResponse>(err) && err.response?.data?.fields) setFieldErrors(err.response.data.fields)`.
  Backend `Map<String, String>` arrives as `Record<string, string>` — no transform. Clear with
  `setFieldErrors({})` at start of each submit. Render inline below `<input>` as
  `<p className="text-rose-500 text-sm mt-1">`. Use `inputClass(hasError: boolean)` to toggle
  `border-rose-500 focus:border-rose-500 focus:ring-rose-300/40`. Reference:
  `src/features/admin/components/ProvisionOwnerForm.tsx`.
- **Token utilities:** `src/features/auth/utils/token.ts` — `decodeToken`, `isExpired`, `msUntilExpiry`,
  `isStoreRole` (OWNER/CASHIER type guard), `toAuthUser`. Reuse;
  do not call `jwtDecode` directly elsewhere. `decodeToken` is hardened against tampering: it returns
  `null` not only when `jwtDecode` throws (invalid base64) but also when the payload fails shape
  validation (`exp` not a `number`, or `role` not one of `OWNER`/`CASHIER`/`SUPER_ADMIN`). This closes
  the hole where a `{}`-payload token makes `isExpired` compute `NaN < now` → "never expires" with an
  `undefined` role. `setToken` and `authStore`'s `onRehydrateStorage` rely on this `null` to destroy a
  manipulated session — never weaken `decodeToken` to return a partial payload. It does **not** check
  `exp`, so an expired token still yields its role — that is how rehydration tells a restorable store
  session from an expired admin one.
- **Route guards:** Three guards in `src/routes/guards/`:
    - `AdminGuard` — `SUPER_ADMIN` only; unauthenticated → `/admin/login`, wrong role → `/login`.
    - `StoreGuard` — `OWNER` or `CASHIER`; else → `/login`. Accepts optional `children` prop (mirrors `AdminGuard`).
    - `OwnerGuard` — `OWNER` only; CASHIER → `/pos`; unauthenticated/other → `/login`. Used as layout
      route (no `children`, renders `<Outlet />`).

  Pattern: read `isAuthenticated` + `user.role` from `useAuthStore`, return `<Navigate replace>`
  synchronously on failure. **Never** `useEffect + navigate` for auth redirects. `StoreGuard` and
  `OwnerGuard` first check `isRestoring` and render `SessionRestoreScreen`
  (`src/features/auth/components/`, full-screen `Loader2` + "Restaurando tu sesión…", `role="status"`)
  — never redirect to `/login` while the boot refresh may still revive the session. `AdminGuard` is
  unchanged. `src/routes/HomeRedirect.tsx` handles `/` (the PWA `start_url`): restoring → loader,
  authenticated store user → `/pos`, session-less installed app (`display-mode: standalone`) → `/login`,
  everyone else → the public `LandingPage` (see "Public landing page"); `*` redirects to `/`.
  `StoreLogin` applies the same two session checks after its hooks, so a live store session never sees
  the login form; `AdminLogin` is untouched.
- **Post-login navigation:** Redirect targets in hooks (`src/features/auth/hooks/useLogin.ts`), not
  components. `useAdminLogin` → `/admin/stores`. `useStoreLogin` → `/pos`.
- **Persistent store sessions (refresh token):** OWNER/CASHIER rarely see the login; SUPER_ADMIN is
  unchanged (480-min token, no cookie, no refresh).
    - **Backend contract:** `POST /auth/login` also sets the httpOnly `refresh_token` cookie
      (`Path=/api/v1/auth`, 60 days, sliding). `POST /auth/refresh` — no body, no `Authorization` —
      reads the cookie, rotates it and returns the login body with a new 60-min access token.
      `POST /auth/logout` always answers 204 and clears the cookie. Refresh `401` codes
      (`invalid_refresh_token`, `refresh_token_reused`, `user_inactive`, `store_inactive`) all mean "go to
      login". `/admin/login` has no cookie.
    - **API (`src/features/auth/api/authApi.ts`):** `loginStore`, `refreshStoreSession`,
      `logoutStoreSession` (5 s timeout) pass `withCredentials: true` **per call** — never set it on
      `apiClient` globally, and never on `loginAdmin`.
    - **Single-flight (`authStore.refreshSession(): Promise<RefreshOutcome>`):** one module-level
      `refreshPromise` shared by every trigger (401 interceptor, boot, timer, visibility), cleared in
      `finally`, so the rotating cookie is presented once per rotation. Outcomes: `refreshed` (new token
      via `setToken`, username `user?.username || decoded.sub`); `rejected` (refresh `401` or invalid
      token → `toast.error(mapAuthError(err))` + `logout()`); `unavailable` (network, 5xx, 429 →
      session kept, retried later — an offline phone waking up must not land on the login). A
      `sessionEpoch` bumped by `logout` discards a refresh that settles after the user logged out.
    - **Boot restore:** `onRehydrateStorage` only flags `isRestoring`; `startSessionKeeper()` (called
      in `src/main.tsx` before render, once every module has evaluated) runs `restoreSession()`. If it
      ends `unavailable`, `restoreSession` lets the user in on the expired token (`isAuthenticated:
      true`) and the interceptor refreshes once the network is back.
    - **`sessionKeeper.ts` (`src/features/auth/store/`):** reschedules on every token change
      (`useAuthStore.subscribe`; logout clears the timer) a refresh at `max(ttl − 5 min, 30 s)` — the
      30 s floor stops a tight loop into the backend's 30/min refresh rate limit when the token lifetime
      is ≤ 5 min. On `visibilitychange` (visible) and `online` it refreshes only if the token is expired
      or within the 5-min window, else just reschedules (timers freeze in a backgrounded PWA / sleeping
      PC). `unavailable` → retry in 60 s. Store sessions only.
    - **`logout()`:** async and idempotent (module-level `logoutPromise`, so N parallel failed requests
      fire one call). Store users: `await logoutStoreSession().catch(() => undefined)` **before**
      resetting `storeProfile`/`notifications`/`cashShift` and clearing the token — a failed call never
      blocks the local logout. SUPER_ADMIN: no network call.
    - **Own password change:** the backend revokes every session of a user whose password changes.
      `UserForm` (edit mode, OWNER-only) has an optional "Nueva contraseña"; `useUserFormSubmit`
      (`src/features/users/hooks/`) sends `password` only when non-empty. Editing **your own** account
      → `await logout()` + `toast.info` + `navigate("/login")`; another user → `toast.success` noting
      their sessions were closed.
- **Routing:** `src/routes/AppRouter.tsx` uses `createBrowserRouter` + `RouterProvider`. Route map:
    - `/login` — StoreLogin (public)
    - `/admin/login` — AdminLogin (public)
    - `/admin` — AdminGuard → AdminLayout (SUPER_ADMIN)
        - `/admin/stores` — StoresList
        - `/admin/stores/new` — StoreForm (create)
        - `/admin/stores/:id/edit` — StoreForm (edit)
        - `/admin/stores/:id/provision-owner` — ProvisionOwnerForm (cold-start OWNER user)
        - `/admin/subscriptions` — SubscriptionsScreen (SaaS plans, KPIs, upcoming billings)
    - `/pos` — StoreGuard → StoreLayout (OWNER / CASHIER)
        - `/pos` (index) — `<Navigate to="sales" replace />`
        - `/pos/sales` — PosScreen (cash register UI: catalog + cart + checkout)
        - `/pos/sales-history` — SalesList (OWNER + CASHIER; paginated history, view + reprint)
        - `/pos/products` — ProductsList (OWNER + CASHIER read; OWNER-only writes nested under OwnerGuard)
        - `/pos/customers` — CustomersList (OWNER + CASHIER read-only; OWNER-only writes nested under OwnerGuard)
        - OwnerGuard (layout route, OWNER only)
            - `/pos/dashboard` — DashboardScreen (sales today / month / week, restock, activity)
            - `/pos/shifts` — CashShiftsScreen (closed shifts history)
            - `/pos/finances` — FinancesScreen (money flow: summary, concepts, movements)
            - `/pos/users` — UsersList
            - `/pos/users/new` — UserForm (create)
            - `/pos/users/:id/edit` — UserForm (edit)
            - `/pos/products/new` — ProductForm (create)
            - `/pos/products/:id/edit` — ProductForm (edit)
            - `/pos/customers/new` — CustomerForm (create, OWNER only)
            - `/pos/customers/:id/edit` — CustomerForm (edit, OWNER only)
    - `/` → `HomeRedirect` (restoring → loader, store session → `/pos`, installed app → `/login`, else
      the public `LandingPage`)
    - `*` → `<Navigate to="/" replace />`
- **Feature folder layout:** `src/features/<domain>/{api,components,hooks,store,types,utils}`. Cross-feature
  deps go through `src/shared/`.
- **Forms:** HTML5 native validation (`required`, `type="email"`, `pattern`, `maxLength`) for MVP. Promote
  to a validation library only when cross-field rules are needed.
- **DTO immutability & minimal surface:** Some fields are immutable post-create (`Store.code`,
  `User.username`). Exclude from `UpdateXxxRequest`, render `disabled` in edit forms with "cannot be
  changed" hint. Keep `UpdateXxxRequest` minimal — backend may accept more optional fields (e.g.,
  `active` on `UpdateUserRequest`, deactivation goes through `DELETE`) intentionally out of scope;
  document the omission with a one-line comment in the types file. `UpdateUserRequest.password?` is in
  scope: sent only when the OWNER types a new one (see "Persistent store sessions").
- **DTO field naming mirrors wire format:** Match TS field names to backend JSON keys — no camelCase ↔
  snake_case translation layer. Backends with `@JsonProperty(snake_case)` (Products, Customers) → snake_case
  TS keys (`full_name`, `credit_limit`, `outstanding_balance`, `purchase_cost`). The `fields` map in
  `validation_failed` uses the same keys, so `fieldErrors.full_name` indexes directly. Backends emitting
  camelCase (Stores, Users) → camelCase in TS. **Derived/server-managed fields excluded from `Create*` /
  `Update*` types** (e.g., `outstanding_balance` — mutated only by sales/payments). References:
  `src/features/customers/types/index.ts`, `src/features/products/types/index.ts`.
- **BigDecimal as `string` in TS:** Backend monetary/decimal fields cross the wire as JSON numbers but MUST
  be typed `string` in TS to avoid float precision loss. Forms accept raw input as `string` and forward
  unchanged; Jackson re-parses to `BigDecimal` server-side. Format display via
  `Intl.NumberFormat("es-MX", { style: "currency", currency: "MXN" })` (helpers: `formatMoney` in
  `ProductsList.tsx`, `CustomersList.tsx`). Never `parseFloat` for arithmetic that will be persisted; use
  `Number()` only for display-only ratio checks (e.g., credit-usage thresholds).
- **Layout nesting:** `AdminLayout` and `StoreLayout` (in `src/shared/components/layout/`) render
  `<main className="relative flex-1 overflow-y-auto bg-slate-50 p-6 md:p-8">`. Pages inside MUST NOT add
  `min-h-screen` or `bg-slate-50`. Page root: `<div className="px-4 py-8">`. Keep `relative`: without it
  `absolute`/`sr-only` descendants escape the scroller and stretch the document (blank strip at the bottom).
- **Responsive data tables:** `<div className="hidden md:block ..."><table>` desktop +
  `<ul className="md:hidden ...">` of `<li>` cards mobile. Reference: `StoresList.tsx`.
- **Inline destructive confirmation:** local state (`confirmDeleteId: string | null`) + in-place
  confirmation row/card. Confirm + Abort buttons meet touch-target rules. Reference: `StoresList.tsx`.
- **Threshold warning indicators (credit usage, low stock, etc.):** When a numeric value crosses a business
  threshold relative to a related limit (e.g., `outstanding_balance >= 0.9 * credit_limit`,
  `current_stock <= minimum_stock`), the cue MUST combine **color + weight + icon + accessible text** —
  never color alone (WCAG 1.4.1). Pattern: `text-rose-600 font-semibold` on the value cell +
  `<AlertTriangle aria-hidden className="inline w-4 h-4 mr-1" />` + `title=` (or `aria-label` on a badge).
  Guard ratio computations against divide-by-zero (`if (limit <= 0) return false`) so a customer without
  credit is never marked. References: `CustomersList.tsx` (`isHighCredit`), `ProductsList.tsx` (`stockBadge`).
- **Mobile menu / drawer shared hook:** `src/shared/hooks/useMobileMenu.ts` exports `useMobileMenu()`
  (returns `{ isMobileMenuOpen, setIsMobileMenuOpen, closeMenu }`) and `navLinkClass`. Layouts with a
  slide-in sidebar **must** use this hook — do not inline `useState` + `useEffect`. Hook attaches
  `keydown` only while drawer open and cleans up (Escape closes). Reference: `AdminLayout.tsx`,
  `StoreLayout.tsx`.
- **Debounce shared hook:** `src/shared/hooks/useDebounce.ts` exports
  `useDebounce<T>(value: T, delay: number): T`. Use for any debounced input. Do **not** inline
  `setTimeout` + `clearTimeout` per feature.
- **Async data shared hook:** `src/shared/hooks/useAsyncData.ts` exports
  `useAsyncData<T>(fetcher: (() => Promise<T>) | null, mapError)` →
  `{ data, loading, error, reload, reportError }`. **Every** read that runs on mount or when its inputs
  change goes through it — never hand-roll `useState` loading/error + `useEffect(() => { void load(); })`.
  The fetcher's identity is the request key: build it with `useCallback` over the request params
  (lists), `useMemo(() => (id ? () => getXById(id) : null), [id])` for optional/detail reads (`null`
  skips the fetch), or a module-level function for parameterless reads. **An unmemoized inline fetcher
  refetches every render and no lint catches it.** `mapError` is the feature's `mapXxxError`.
  Semantics: `loading` is derived (starts `true`, so no empty-state flash before the first fetch); a
  response from a superseded fetcher is dropped, so a slow old search never overwrites a newer one;
  `data` keeps the last settled value while the next request runs and after it fails (lists and the
  POS catalog rely on this) — gate on `!loading && !error` wherever a stale value would mislead
  (`useStoreSubscription`, `CloseShiftModal` preview, `SalesList` customer chip). `reload()` refetches after a mutation (replaces `await load()`).
  `reportError(message)` shows an action's failure (delete, open detail) through the same `error` and is
  dropped when the next fetch starts — no separate `actionError` state. Hooks that return
  `data?.content ?? []` to other components use a module-level empty array (`NO_PRODUCTS`) so the
  fallback keeps a stable identity. References: `UsersList.tsx`, `SalesList.tsx`, `usePosProducts.ts`.
- **List search pattern (remote vs local):** Paginated server-side lists (Stores, Products, Customers) use
  **remote** search — debounce input via `useDebounce(searchInput, 400)`, pass `debouncedSearch ||
  undefined` as optional `search?: string` to API method (forwarded as `search` query param), add
  `debouncedSearch` to the `useCallback` deps of the `useAsyncData` fetcher. Reset to page 0 **during
  render** when `debouncedSearch` changes (`pageSearch` state, see "Lint compliance —
  `react-hooks/set-state-in-effect`") so a query never lands out-of-range and page N of a new query is
  never requested.
  Small/per-tenant lists (Users) use **local** filter — plain `useState`, no debounce, derive
  `filteredUsers` before `return`, swap **both** `users.map` calls AND empty-state `length === 0` checks
  to filtered array. UI: relative wrapper with absolute `Search` icon (`aria-hidden`),
  `<input type="search">` with explicit `aria-label` + placeholder naming searchable fields (e.g.,
  `"Buscar por nombre o código..."`, `"Buscar por nombre o código de barras..."`,
  `"Buscar por nombre o teléfono..."`, `"Buscar por nombre o usuario..."`). Filter row container:
  `flex flex-wrap items-center gap-3`; input wrapper: `relative flex-1 min-w-48`. Backend `search` is
  case-insensitive substring on: store `name`+`code`, product `name`+`barcode`, customer
  `full_name`+`phone`. References: `StoresList.tsx`, `ProductsList.tsx`, `CustomersList.tsx` (remote);
  `UsersList.tsx` (local).
- **Admin provisioning pattern:** One-shot admin endpoints (cold-start user creation) belong in
  `src/features/admin/api/` and `src/features/admin/utils/`, not generic user CRUD. Endpoint
  `POST /admin/stores/:storeId/users` is called via `provisionStoreOwner(storeId, data)` in
  `src/features/admin/api/adminProvisioningApi.ts`. Shared user types (`UserRole`, `UserResponse`,
  `CreateUserRequest`) live in `src/features/users/types/index.ts`; `UserRole` re-exported from
  `src/features/auth/types`.
- **Preventive vs reactive UX for action buttons:** Disable action buttons only based on the resource's own
  status field (e.g., `disabled={s.status === "CANCELED"}`). Never infer state of a *different* entity
  from a related field — `Store.ownerName` is a billing contact string, not an indicator of whether an
  `OWNER` user exists. For business-rule conflicts (e.g., `store_owner_exists`), rely on the backend 409
  and surface in the form's error alert. Add informative `title` / `aria-label` on disabled buttons.
- **Regex `pattern` safety:** In HTML `pattern` attrs and JS `RegExp` strings, place hyphen at start or end
  of character class to avoid ambiguous range: use `[-a-zA-Z0-9._]`, never `[a-zA-Z0-9._-]`.
- **Self-action protection (hide, not disable):** When a list allows deleting/deactivating a resource that
  could be the logged-in user, **hide** the destructive button on that row — do not disable. Compare
  `resource.id === useAuthStore((s) => s.user?.userId)` (string equality after UUID fix). Reference:
  `src/features/users/components/UsersList.tsx`.
- **Hide actions already in target state:** Soft-delete endpoints (e.g., `DELETE /customers/:id` flips
  `active=false`) are idempotent on the backend. Pattern: gate with
  `{c.active && (<button …>Desactivar</button>)}` rather than `disabled={!c.active}`. Edit button stays
  visible because data correction (and reactivation) is still useful on inactive rows. Reference:
  `src/features/customers/components/CustomersList.tsx`.
- **Distinct sidebar icons per nav target:** Every `NavLink` uses a visually distinct lucide icon. Current
  in `StoreLayout.tsx`: `LayoutDashboard` → Dashboard, `ShoppingCart` → `/pos/sales`, `ListOrdered` →
  `/pos/sales-history`, `Wallet` → Cortes, `Banknote` → Finanzas, `Package` → Productos, `UserRound` → Clientes, `Users` →
  Usuarios (staff). New nav targets must pick a glyph not already used.

- **Cross-feature deep-link via URL params:** When a list links into another feature's filtered view
  (e.g. `CustomersList` → `/pos/sales-history?customerId=<id>`), encode the filter as a query param
  rather than navigating via global state. Target view reads with `useSearchParams`, renders a removable
  chip naming the filtered entity, and clears it with `setSearchParams(next)` (where `next` deletes the
  key). Resolve human-readable labels with a lightweight fetch (e.g., `getCustomerById` on mount). Keeps
  the URL shareable and avoids coupling features through Zustand. Reference:
  `src/features/customers/components/CustomersList.tsx` (link) and
  `src/features/sales/components/SalesList.tsx` (consumer).

- **POS / sales module (`/pos/sales`):** Cash register UI lives in `src/features/sales/`. Reusable parts:
    - **Cart store (`src/features/sales/store/posStore.ts`):** `usePosStore` exposes
      `{ cart, selectedCustomerId, addItem, updateItemQuantity, syncStock, removeItem, setCustomer,
      clearCart }`.
      Selectors `useCartTotal()` and `useCartItemCount()` exported from same file. In-memory only
      (no persist) — closing tab clears it intentionally.
      - `CartItem` carries `unitOfMeasure: UnitOfMeasure` (re-exported via `sales/types/index.ts` from
        `../../products/types`) and `currentStock: number` (the line's max quantity). Never omit
        either when constructing a cart item (`SalesList`'s read-only ticket fills `currentStock`
        from the fetched product, never checked there).
      - `addItem(product, quantity = 1)` — pass `1` for PIECE (default); pass weighed decimal for KILO
        (e.g., `0.250`). `ProductForCart` (exported from `posStore.ts`) requires
        `unit_of_measure: UnitOfMeasure` and `current_stock: string` — `ProductResponse` satisfies it,
        so pass the product directly. When product already in cart, passed quantity is **added** to
        existing total — not hardcoded `+1` — and the line's `currentStock` is refreshed from the
        incoming product (a fresh scan/fetch beats the old snapshot).
      - **Stock guard:** `addItem` and `updateItemQuantity` return `boolean`. `false` = refused, cart
        untouched: the resulting line quantity would exceed the stock (`updateItemQuantity` also
        refuses `quantity <= 0` and a missing line). `updateItemQuantity` checks **increases only** —
        a decrease always passes, so a line left above its stock by `syncStock` can be reduced with
        "−". The store is the single enforcement point; callers turn `false` into
        `toast.error(stockLimitMessage(...))`. Helpers exported from `posStore.ts`:
        `exceedsStock(lineQty, stock)` (compares at 3 decimals via `sanitizeQty`, so `0.1 + 0.2`
        never falsely rejects; non-finite stock fails open) and `remainingStock(stock, inCart)`.
        UX pre-check only — the backend's `insufficient_stock` stays the source of truth (stale
        stock, another station's sale).
      - **`syncStock(products)`:** sets `currentStock` on the lines whose id matches (`{ id,
        current_stock }[]`, so `ProductResponse[]` fits) — never touches quantity, skips unknown ids
        and non-finite values, returns the same state on a no-op. Never refresh stock from inside a
        refused `addItem`: that would break the "cart untouched on `false`" contract.
      - **Stock conflict refresh (`src/features/sales/hooks/useStockConflictRefresh.ts`):**
        `useStockConflictRefresh(reloadCatalog)` returns an async callback that calls
        `reloadCatalog()` and then `syncStock` with `getProductById` per cart line (`.catch(() =>
        null)`, same as `SalesList`). Lines are fetched by id because the catalog page is
        search-filtered and capped at 40, so it may miss the culprit, and the backend has no bulk
        endpoint (rare error path — N GETs is fine; the rate limit only covers `/auth/*`).
        `PosScreen` passes it to `CheckoutModal` as `onStockConflict`. `CartSidebar` then flags each
        line where `exceedsStock(quantity, currentStock)` with the threshold cue (`text-rose-600
        font-semibold` + `AlertTriangle` + "Stock insuficiente: solo hay N disponibles" / "Sin
        existencias: retira el producto") — this is how the cashier finds the line in a big cart.
      - **Float precision (IEEE 754):** All quantity mutations go through
        `sanitizeQty = (v: number) => Number(v.toFixed(3))` (module-level in `posStore.ts`) to prevent
        drift accumulation. Applied in `addItem` on **both** branches — merge wraps `existing + new`,
        new-item branch wraps the raw `quantity` argument (so a caller passing `0.1 + 0.2` cannot
        persist drift). Also applied in `updateItemQuantity`. `useCartItemCount` applies
        `Number(...toFixed(3))` to the running sum. Never bypass `sanitizeQty`.
    - **Sales API:** `src/features/sales/api/salesApi.ts` — `createSale(data)`,
      `getSales({ page, size, sort? })`. `sort` defaults to `"createdAt,desc"`. Backend auto-assigns
      `cashier_id` from JWT — never send it.
    - **Sale request DTO uses snake_case** (`payment_method`, `customer_id`, `amount_paid`,
      `items[].product_id`, `items[].quantity`, `items[].unit_price`). All decimal fields are strings.
      Per payment method: CARD/TRANSFER → `amount_paid = total`; CASH → `amount_paid = amountReceived`;
      CREDIT → `amount_paid = "0"`; MIXED → `0 < amount_paid < total` and `customer_id` required
      (backend code `invalid_mixed_payment`). Items always serialize `quantity` as
      `item.quantity.toFixed(3)` and `unit_price` as `item.unitPrice.toFixed(2)` — never `.toString()`,
      which would preserve IEEE 754 drift as invalid wire strings.
    - **Quick Cash Buttons (`CheckoutModal`):** Two-row denomination grid rendered only inside
      `{showCalculator && ...}` (CASH method; MIXED toggle inside same block).
      `const QUICK_CASH = [50, 100, 200, 500, 1000] as const` (bills),
      `const QUICK_COINS = [1, 2, 5, 10, 20] as const` (coins). Additive handler:
      `setAmountPaid(prev => ((parseFloat(prev || "0") || 0) + value).toString())` — outer `|| 0` guards
      `NaN`. "Exacto" overwrites: `setAmountPaid(total.toFixed(2))`. "Limpiar" resets: `setAmountPaid("")`.
      Buttons: `h-12 active:scale-95 transition-transform focus-visible:ring-2`. Layout:
      `flex flex-col gap-2 mt-4` → two `grid grid-cols-6 gap-2` rows. "Exacto":
      `bg-indigo-600 text-white hover:bg-indigo-700`. "Limpiar": `bg-rose-100 text-rose-700`.
    - **POS data hooks:** `src/features/sales/hooks/usePosProducts.ts` (debounced 300 ms search,
      page-size 40, active-only) and `usePosCustomers.ts` (single fetch active customers, dropdown
      filtered locally). Both load through `useAsyncData` (products: `useCallback` fetcher over
      `debouncedSearch`; customers: module-level fetcher) and fall back to module-level empty arrays.
      Reuse instead of inlining `getProducts` / `getCustomers` in POS components. `usePosProducts`
      returns `{ products, loading, error, reload, searchInput, setSearchInput }` (type
      `PosCatalog`) and is called **once, in `PosScreen`** (it needs `reload` after a stock
      conflict), which passes it to `ProductGrid` as the `catalog` prop — never call it inside
      `ProductGrid` again (two hooks = two independent catalogs).
    - **POS formatters:** `src/features/sales/utils/format.ts` exports `formatMoney`, `getInitials`,
      `pastelColorFromId` (deterministic UUID → tailwind class), `formatSaleId` (8-char uppercase prefix),
      `formatSaleDate` (epoch-safe — falls back to `new Date()` when null/invalid/pre-1970), and
      `formatQuantity(qty, unit)` / `stockLimitMessage(name, remaining, unit)` (the one stock-refusal
      toast text: `Stock insuficiente para "X": solo quedan 3 pz disponibles.`, or "no quedan más
      unidades/kilos disponibles" at 0). Never call `Intl.DateTimeFormat` directly on `created_at`
      without the date guard, or "1969" leaks into the UI.
    - **QuantityModal (`src/features/sales/components/QuantityModal.tsx`):** Centered modal with giant
      `type="number" step="0.001"` input. Props: `{ open, onClose, onConfirm, initialValue?,
      unitOfMeasure, productName, maxQuantity? }`. Label: "Ingresar peso (kg)" for KILO, "Ingresar
      cantidad" for PIECE. Uses `useModalAnimation`. `maxQuantity` is the largest value it may
      confirm (shown as "Disponible: …"); manual **and** scale confirms over it fire
      `toast.error(stockLimitMessage(...))` and keep the modal open. Callers own its meaning. Two call
      sites: (1) `PosScreen` — `kiloProduct: ProductResponse | null` state, KILO card clicks open
      this modal (only when `remainingStock > 0`, else toast), PIECE cards call `addItem` directly;
      modal **adds** → `maxQuantity = remainingStock(stock, inCart)`. (2) `CartSidebar` —
      `editingItem: CartItem | null` state, clicking quantity chip opens this modal; modal
      **replaces** → `maxQuantity = item.currentStock`.
    - **ProductGrid `onProductClick` prop:** Required `catalog: PosCatalog` (see "POS data hooks")
      and `onProductClick: (product: ProductResponse) => void` — no longer calls `addItem` directly.
      `PosScreen` owns dispatch (KILO → `QuantityModal`, PIECE → `addItem`). `ProductCard` lives in
      its own file (`src/features/sales/components/ProductCard.tsx`, owns the `stockTone` helper) and
      receives `onAdd` from `ProductGrid`. Card layout: root `<button>` is
      `flex flex-col overflow-hidden` (no root padding — `overflow-hidden` lets the image area inherit
      the top rounding); full-width `h-24` image area on top (`bg-slate-50/60`, centered, `p-2`,
      "Agotado" pill overlays `absolute right-2 top-2`); content below in `flex flex-1 flex-col gap-2
      p-3` (name, barcode, price + stock badge on an `mt-auto` row). `SkeletonCard` in
      `ProductGrid.tsx` mirrors this layout (`h-24` pulse block + `p-3` lines).
    - **Cart quantity formatting:** `formatQty(item: CartItem)` inside `CartSidebar` —
      KILO: `` `${qty.toFixed(3)} kg` ``; PIECE integer: `` `${qty} pz` ``; PIECE fraction:
      `` `${qty.toFixed(1)} pz` `` (thin wrapper over `formatQuantity`). Quantity chip between `−` / `+`
      is a clickable `<button>` opening `QuantityModal` pre-filled. `+` refused by the stock guard →
      `toast.error` with `remainingStock(item.currentStock, item.quantity)`.

- **Sales history list (`/pos/sales-history`):** Read-only paginated list. Component:
  `src/features/sales/components/SalesList.tsx`. Reuses `SaleSummaryModal` and formatters from
  `sales/utils/format.ts`.
    - **Server-side filters available:** `GET /sales` accepts `page`/`size`/`sort` plus `customerId`
      (UUID string), `paymentMethod`, `search` (case-insensitive substring), `startDate` / `endDate`
      (ISO date strings). `SalesList.tsx` reads them from URL params via `useSearchParams` so links are
      shareable. Deep-link `/pos/sales-history?customerId=<id>` from `CustomersList` filters the history
      by customer and renders a removable chip that clears the param via `setSearchParams(next)`. Search
      input uses `useDebounce(searchInput, 400)`; any filter change resets the page during render via a
      `filterKey` (all filters joined with `|`) compared against `pageFilterKey` state. New filters join
      `filterKey` and the fetcher deps — never add a filter the backend silently ignores.
    - **On-demand product name resolution:** `openSale(sale)` calls
      `Promise.all(uniqueProductIds.map(id => getProductById(id).catch(() => null)))`, builds
      `CartItem[]`, passes to `SaleSummaryModal`. Individual 404s fall back to name `"Producto"` so they
      never block viewing the ticket.
    - **Per-row loading state:** `loadingDetailId: string | null` tracks in-flight row. Other rows stay
      interactive. Pattern: `disabled={loadingDetailId === s.id}`.
    - **Table layout stability:** `<table className="w-full table-fixed">` + fixed `<th>` widths
      (`w-32`/`w-40`) prevent column reflow. `table-auto` recalculates on every setState.
    - **Fixed-width action buttons:** Buttons toggling loading state MUST carry `w-32 justify-center` so
      they're dimension-stable when text toggles ("Ver ticket" ↔ "Cargando..."). Swap icon conditionally:
      `loadingDetailId === s.id ? <Loader2 className="animate-spin" /> : <ReceiptText />`. Text-width
      delta on a free-width button causes column shift even inside `table-fixed` cells.
    - **Modal without tenderedAmount:** Pass no `tenderedAmount` (not persisted post-sale); the cash/change
      section in `SaleSummaryModal` is auto-hidden by its own `showCash`/`showChange` guards.
    - **Sale cancellation (`CancelSaleModal`):** `src/features/sales/components/CancelSaleModal.tsx` —
      opens from `SalesList` (OWNER only). Calls `cancelSale(id, reason, notes?)` which posts to
      `POST /sales/:id/cancel` with body `{ reason, notes? }`.
      `CancellationReason = "CASHIER_ERROR" | "CUSTOMER_REGRET" |
      "WRONG_PRODUCT" | "OTHER"`. Blocking while submitting; state resets on reopen via
      `requestAnimationFrame`. Uses `mapSalesError`.
    - **Ticket adapter:** `src/features/sales/utils/ticketAdapter.ts` exports
      `mapSaleToTicketDTO(sale, cartItems, options)` — bridges `SaleResponse` + `CartItem[]` →
      `AgentTicketDTO` for the printer agent. Handles all 5 payment methods for
      `amountTendered`/`changeDue`. `uuidToLong()` truncates the first 8 UUID hex chars to a `number`
      (agent protocol requirement). Always route `SaleResponse → AgentTicketDTO` through this function —
      never map inline.

- **Global scrollbar-gutter:** `src/index.css` sets `html { scrollbar-gutter: stable; }` to permanently
  reserve scrollbar track width. Prevents CLS when modals apply `body { overflow: hidden }`. **Never**
  compensate with `document.body.style.paddingRight`/`marginRight` — gutter handles it. Reference:
  `src/shared/hooks/useModalAnimation.ts` sets only `overflow: hidden`.

- **Route-level code-splitting (initial-bundle / TTI):** `AppRouter.tsx` lazy-loads admin pages and
  secondary store pages via `React.lazy` + a `suspense()` helper that wraps each route `element` in
  `<Suspense fallback={<RouteFallback />}>` (centered `Loader2` spinner). Lazy components are named
  exports, so each is `lazy(() => import("…").then((m) => ({ default: m.X })))`. Kept **eager** for
  first paint / synchronous auth: both logins, the three guards, `AdminLayout`, `StoreLayout`, and
  `PosScreen` (the cashier's landing). Heaviest deferral: `PosScreen` lazy-loads `CameraScannerModal`
  (pulls in ~370 kB `html5-qrcode`) behind a `scannerMounted` latch — the modal mounts only after the
  first camera tap and **stays mounted** thereafter so its entrance/exit animation survives later opens.
  New routes/feature pages follow this: lazy unless needed for first paint.

- **Public landing page (`/`, `src/features/landing/`):** marketing page for visitors without a store
  session, rendered by `HomeRedirect` — no guard, no layout, no API calls, no store. The feature has no
  `api/`/`store/`; its static data lives in `constants/`.
    - **Loading:** `HomeRedirect` lazy-loads `LandingPage` inside
      `<Suspense fallback={<SessionRestoreScreen />}>`, so `/login` and `/pos` never download it. Never
      import anything from `features/landing/` eagerly.
    - **Installed app:** `isStandaloneApp()` in `HomeRedirect` (`display-mode: standalone`) sends a
      session-less installed PWA to `/login` — whoever opens the installed app is already a customer (a
      cashier whose refresh was rejected), never a prospect. Keep that check after the store-session one.
    - **Static data (`constants/landingData.ts`):** `LANDING_FEATURES`, `LANDING_PLANS`,
      `WHATSAPP_PHONE` and `buildSalesWhatsAppUrl(message)` (fixed sales number — not `subscriptions`'
      `buildWhatsAppUrl`, which normalizes store numbers and may return `null`). Plan prices are a
      **hand-kept copy** of the backend plans (`getPlans()` is SUPER_ADMIN-only): monthly and yearly are
      both written out, never derived — change them together with the backend. `utils/pricing.ts` owns
      `formatPrice` and `planContactMessage(plan, cycle)` (the pre-filled WhatsApp text per plan + cycle).
    - **Layout rules:** `LandingNavbar` is `sticky h-16 z-40`, logo left, anchors + "Iniciar sesión"
      right — its center stays empty because `PwaUpdatePrompt` sits in that band from `md` up (on
      narrower `md`/`lg` widths the banner may cover the anchors; the login button stays free). Sections
      carry `scroll-mt-16`. `HeroPosMockup` is an illustration: `role="img"` + `aria-label`, plain
      `<div>`/`<span>` children, never real buttons. The Mensual/Anual toggle is a native radio group
      (`sr-only` inputs in a `<fieldset>`), same idiom as `PlanTierCard`. The hero entrance uses
      `animate-landing-rise` (`@theme` block in `src/index.css`), always behind `motion-safe:`.

- **POS full-bleed layout escape:** `StoreLayout` `<main>` is `flex-1 bg-slate-50 p-6 md:p-8`. POS catalog
  + cart needs full viewport, so `PosScreen.tsx` root cancels padding and pins height:
  `<div className="-m-6 md:-m-8 h-[calc(100vh-4rem)] flex flex-col md:flex-row bg-slate-50">`. The `4rem`
  matches `<header className="h-16">` of `StoreLayout`. Future immersive pages (kitchen display, scanner)
  follow the same escape.

- **Sidebar auto-collapse on Venta:** `StoreLayout` computes `collapsed = useMatch("/pos/sales") !== null`
  (exact match — `/pos/sales-history` stays expanded). While `collapsed`, the `md:` overrides that pin
  the sidebar are dropped — `md:relative md:translate-x-0` on `<aside>`, `md:hidden` on the backdrop and
  the hamburger, `md:justify-end` on `<header>` — so desktop/tablet get the same off-canvas drawer as
  phones (catalog +256 px). The closed drawer is `inert`, keeping its off-screen links out of the tab
  order. Keep each conditional class a whole string literal (Tailwind v4 scans source text). Only Venta
  collapses: the other modules are tables/forms where navigation matters more than width. No toggle, no
  persisted preference — never add a second sidebar state next to `useMobileMenu`.

- **Modal entrance / exit animation pattern:** Modals that mount/unmount conditionally must animate both
  ways. Two state flags + double `requestAnimationFrame` for entry, `setTimeout(EXIT_DURATION)` before
  unmount for exit:
  ```tsx
  const [render, setRender] = useState(open);
  const [show, setShow] = useState(false);
  useEffect(() => {
    if (open) {
      let raf2 = 0;
      const raf1 = requestAnimationFrame(() => {
        setRender(true);
        raf2 = requestAnimationFrame(() => setShow(true));
      });
      return () => { cancelAnimationFrame(raf1); if (raf2) cancelAnimationFrame(raf2); };
    }
    const raf = requestAnimationFrame(() => setShow(false));
    const t = setTimeout(() => setRender(false), 200);
    return () => { cancelAnimationFrame(raf); clearTimeout(t); };
  }, [open]);
  if (!render) return null;
  ```
  Backdrop: `transition-opacity duration-300 ease-out`, `opacity-100`↔`opacity-0`. Panel:
  `transform transition-all duration-300 ease-out`, `translate-y-0 opacity-100 sm:scale-100` ↔
  `translate-y-4 opacity-0 sm:translate-y-0 sm:scale-95` (mobile slides up, desktop fades + zooms).
  Reference: `src/shared/components/ui/Modal.tsx`, `src/features/sales/components/CheckoutModal.tsx`,
  `src/features/sales/components/SaleSummaryModal.tsx`.

- **Caching last prop during exit animation:** When a modal reads from a prop the parent clears on close
  (e.g., `SaleSummaryModal`'s `sale` prop set to `null`), the panel briefly shows stale data during the
  200 ms exit. Cache the latest non-null prop in state via `useEffect` whose body uses
  `requestAnimationFrame(() => setCached(value))` (lint-safe). Derive `const current = prop ?? cached;`.

- **Mobile slide-in drawer pattern:** Drawers must always be mounted and toggle classes — never gate the
  whole drawer with `{open && <div>}` (cuts the entrance/exit transition). Backdrop:
  `transition-opacity duration-300 ease-out` toggled `opacity-100`↔`opacity-0`. Panel:
  `transition-transform duration-300 ease-in-out` toggled `translate-x-0`↔`translate-x-full`. Outer
  container toggles `pointer-events-auto`/`pointer-events-none` and `aria-hidden={!open}`. Reference:
  `src/features/sales/components/PosScreen.tsx`.

- **Lint compliance — `react-hooks/set-state-in-effect`** (`eslint-plugin-react-hooks` ^7.1): Never call
  `setState` synchronously in a `useEffect` body. 7.1 follows calls into functions, so a loader that runs
  `setLoading(true)` before its first `await` counts too. Never downgrade the rule or disable it per line.
  Pick by case:
    - **Loading data** → `useAsyncData` (see "Async data shared hook").
    - **Adjusting state when an input changes** (page reset on filter change, fresh modal form on open,
      seeding an edit form from fetched data) → keep the previous value in state and update during
      render, React's "adjusting some state when a prop changes" pattern:
      ```tsx
      const [wasOpen, setWasOpen] = useState(isOpen);
      if (isOpen !== wasOpen) {
        setWasOpen(isOpen);
        if (isOpen) { setAmount(""); setError(null); }
      }
      ```
      Always guard on a changed value — an unconditional setState during render loops. References:
      `SalesList.tsx` (page reset), `RegisterPaymentModal.tsx` (reset on open), `ProductForm.tsx` (seed
      form once per fetched product, `seededFrom` state).
    - **Timers, animation, subscriptions** → setState inside the callback (`requestAnimationFrame`,
      `setTimeout`, `.then`, event handlers), as in the modal animation pattern.

- **Lint compliance — `react-hooks/refs`:** Do **not** read `ref.current` during render. Use `useState`
  updated inside a `requestAnimationFrame` callback in a `useEffect` (see "Caching last prop"). Refs are
  fine for imperative DOM access from event handlers/effects.

- **Toast feedback after async actions:** Successful side-effecting actions (e.g., `createSale` ack)
  surface a non-blocking toast with `role="status"` + `aria-live="polite"`, auto-dismiss in ~6 s (3 s is
  too short to read both message and CTA). Embed any secondary action as a real button
  (`px-3 py-1.5 bg-emerald-700 hover:bg-emerald-800 rounded-md font-medium transition-colors`), not a
  text link. Reference: `PosScreen.tsx`'s "Ver ticket" toast.

- **PWA update prompt (`src/shared/`):** a deploy reaches open terminals without F5, never mid-sale.
    - **`usePwaUpdate` (`src/shared/hooks/usePwaUpdate.ts`):** wraps `useRegisterSW` from
      `virtual:pwa-register/react` and returns `{ needRefresh, updateApp }` (`needRefresh` arrives as a
      `[value, setter]` tuple — destructure it). `onRegisteredSW(_swUrl, registration)` starts a
      `setInterval` (`UPDATE_CHECK_INTERVAL_MS`, 15 min) plus a check on `visibilitychange` (visible) and
      `online` — timers freeze in a backgrounded PWA / sleeping PC, same as `sessionKeeper`. Each check
      skips when there is no `registration`, `registration.installing` is set or `navigator.onLine ===
      false`, and calls `registration.update().catch(() => undefined)`. `useRegisterSW` reads its options
      once; a module-level `checksStarted` guard keeps one interval + one pair of listeners per page.
      `updateApp` → `updateServiceWorker(true)` → `SKIP_WAITING`; the page reloads when the new SW takes
      control. Every tab of that browser reloads with it — a cart open in another tab is lost.
      `reloadIfUncontrolled` covers the cases where `controlling` never comes. It checks
      `registration.waiting` **first**: none → the new SW is already active (another tab activated it, or
      the old one lost its last client), so it reloads right away, controlled or not (else the button
      loops "Actualizando…" → re-enabled → nothing). Only with a waiting SW does it check `controller`: a
      hard-reloaded page (Shift+F5) is uncontrolled and, without `clientsClaim`, never gets `controlling`,
      so it reloads once the waiting SW reaches `activated`. Keep it — cashiers hard-reload by habit.
    - **`PwaUpdatePrompt` (`src/shared/components/pwa/PwaUpdatePrompt.tsx`):** rendered once in
      `src/App.tsx` next to `<Toaster>`, outside the router (shows on `/login`, `/admin/*`, `/pos/*`) —
      never mount it a second time. Persistent, no close button, and not a `sonner` toast (swipe-dismissable,
      mixed with the rest). Always-mounted `role="status"` + `aria-live="polite"` wrapper
      (`pointer-events-none`); the banner renders inside only while `needRefresh`. Position: phones below
      the h-16 header (`top-[4.5rem]`); `md+` centered inside the header band (`md:top-1.5`), whose center
      is empty (`md:justify-end`; `justify-between` on Venta, hamburger at the left) — clear of
      "Cerrar caja", the cart's "Cobrar", the catalog search and
      the Toaster. On phones it covers the POS search/camera row and, with the cart drawer open, its
      customer select (accepted trade-off: hamburger, "Cobrar", drawer X and scan toasts stay free).
      `z-60`: above every modal and drawer (all ≤ `z-50`, the blocking `OpenShiftModal` included) so
      "Actualizar" is always reachable; sonner (`z-index: 999999999`) stays on top. New overlays above
      `z-50` must account for it. Entrance only (double `requestAnimationFrame`, local `show` state) — do
      **not** use `useModalAnimation`: it locks body scroll for as long as it renders.
    - **Dev:** in `pnpm dev` the plugin serves a no-op `useRegisterSW` stub, so the banner never shows.
      Test with `pnpm build && pnpm preview`, a second build with a visible change, then DevTools →
      Application → Service Workers → "Update".

- **Cash shifts module (`/pos/*` gate):** Shift lifecycle in `src/features/cash/`. `StoreLayout` mounts
  `<OpenShiftModal>` and `<CloseShiftModal>` as siblings of `<main>` — they gate every `/pos/*` route.
    - **Cash store (`src/features/cash/store/cashShiftStore.ts`):** `useCashShiftStore` exposes
      `{ currentShift, isLoading, error, hasFetched, fetchCurrentShift, open, close, clearCurrentShift,
      clearError, reset }`. No `persist` — backend is source of truth. `hasFetched` starts `false`, goes
      `true` after first `fetchCurrentShift` resolves. `OpenShiftModal` gate is
      `hasFetched && !currentShift` — `hasFetched` prevents a flash during initial GET. `close()` returns
      `CashShiftResponse | null` and does **not** clear `currentShift` — caller owns receipt display and
      calls `clearCurrentShift()` after ack. `reset()` wipes all state including `hasFetched=false` (used
      on logout); `clearCurrentShift()` nulls only `currentShift`/`error` and keeps `hasFetched=true` so
      `OpenShiftModal` reappears immediately.
    - **Logout integration:** `authStore.logout` calls `useCashShiftStore.getState().reset()` (after
      the store user's `POST /auth/logout`) before clearing token — same `getState()` no-React-binding
      pattern as `apiClient` interceptor. Covers user-switch, failed refresh and SUPER_ADMIN 401 logout.
    - **`OpenShiftModal` — non-dismissible blocking modal (`src/features/cash/components/OpenShiftModal.tsx`):**
      `useModalAnimation(open, { closeOnEscape: false })`, omit `onClick` on backdrop. No X, no Cancel.
      Single submit. Pattern for any mandatory gate.
    - **`CloseShiftModal` — two-step modal (`src/features/cash/components/CloseShiftModal.tsx`):** Step
      `"form"` dismissible (ESC, backdrop, Cancel); step `"receipt"` not (`closeOnEscape: false`,
      backdrop `onClick` conditionally omitted). Modal resets step/fields/error in
      `useEffect([open, clearError])` so reopening starts clean. `handleFinish` calls `onClose()` first
      (starts 200 ms exit), then `setTimeout(220ms, clearCurrentShift)` to prevent overlap with
      `OpenShiftModal`. `closedShift` is local state — receipt survives unmount. Difference display:
      `±0.0049` tolerance for Sobrante/Faltante/Exacto; `text-emerald-600`/`text-rose-600`/`text-slate-700`;
      icons `ArrowUpCircle`/`ArrowDownCircle`/`CheckCircle2` (color + icon, never color alone — WCAG 1.4.1).
    - **Sidebar shift footer:** In `StoreLayout` `<aside>`, after `<nav>` (`flex-1`), render
      `{currentShift && <div className="border-t border-slate-800 px-3 py-4">...</div>}` with a pill
      showing `opening_balance` and a `bg-rose-600` "Cerrar caja" button (`LockKeyhole` icon). Call
      `closeMenu()` before opening `CloseShiftModal` to close the mobile sidebar.
    - **`StoreLayout` mount fetch:** `useCallback(() => { void fetchCurrentShift(); }, [fetchCurrentShift])`
      + `useEffect(() => { loadShift(); }, [loadShift])` — satisfies `react-hooks/set-state-in-effect`.
    - **Cash drawer flows:** `CashShiftResponse.cash_inflows` / `cash_outflows` (capital injections /
      restocks + expenses) are filled only by preview and close. `CloseShiftModal` shows both rows when
      either is non-zero. `expected_balance` already includes them, so its receipt label is "Efectivo
      esperado".
    - **Cash API (`src/features/cash/api/cashApi.ts`):** `getCurrentShift()` catches 404 → `null`; other
      errors propagate. `getShiftHistory({ page, size, sort? })` (sort default `openedAt,desc` — Spring
      `Pageable` sorts on the Java entity property, not the snake_case JSON key) backs the OWNER-only
      shifts history screen `CashShiftsScreen.tsx` at `/pos/shifts` (read-only paginated table, modeled on
      `SalesList`; reuses `formatMoney`/`formatSaleDate` and the `CloseShiftModal` diff color+icon cue).
      Route nested under `OwnerGuard`; sidebar link "Cortes" (`Wallet` icon) is `isOwner`-gated.

- **Barcode scanning (dual: HID scanner + camera):** Shared infra in `src/shared/`. Backend exposes
  `GET /products/search?barcode=`; frontend wraps it via `searchByBarcode(barcode)` in
  `src/features/products/api/productsApi.ts` (404 → `null`, mirrors `cashApi.getCurrentShift`). Never
  call the endpoint directly elsewhere.
    - **`useBarcodeScanner` hook (`src/shared/hooks/useBarcodeScanner.ts`):** global `keydown` listener
      with timing-based detection. Defaults: `interKeyMs=30`, `minLength=4`. Active element rules:
      ignore if focused inside an editable element **unless** that element carries
      `data-allow-scanner="true"` (opt-in). When opted-in and the gap between keys is "sobrehumano"
      (`<= interKeyMs`), the hook calls `e.preventDefault()` + `stopPropagation()` on each char so
      scanner bytes never reach the input. On scanner `Enter`, the hook also calls `flushInputValue()`
      (native `HTMLInputElement.prototype.value` setter + synthetic `input` event) to clear any leaked
      first char and resync the React controlled value. Always pass `enabled: !cameraScannerOpen` so the
      hook doesn't double-fire while the camera scanner modal is decoding.
    - **`CameraScannerModal` (`src/shared/components/scanner/CameraScannerModal.tsx`):** wraps
      `html5-qrcode` (v2.3.8, pnpm-installed — never duplicate the dep). Uses `useModalAnimation` with
      the standard entrance/exit pattern. Camera defaults to rear (`facingMode: { ideal: "environment" }`).
      Supported formats: `EAN_13`, `EAN_8`, `UPC_A`, `UPC_E`, `CODE_128`, `CODE_39`, `ITF`, `QR_CODE`,
      `DATA_MATRIX`. Maps `NotAllowedError` / `NotFoundError` / `NotReadableError` to legible Spanish
      messages with a "Reintentar" button (increments a `retryNonce` to re-run the effect). `setState`
      inside the start effect is wrapped in `requestAnimationFrame` to satisfy
      `react-hooks/set-state-in-effect`. `Html5Qrcode.stop()` is called from a try/catch wrapper since
      it rejects if not scanning. Reuse this modal — do not instantiate `Html5Qrcode` ad-hoc per
      feature. **Viewfinder layout:** outer container is
      `relative overflow-hidden rounded-xl bg-slate-900 aspect-square sm:aspect-video flex items-center justify-center`
      and the scanner div is bare `w-full` (parent owns crop + rounding) so the qrbox stays centered
      across portrait (phone) and landscape (desktop) video. The qrbox itself is a dynamic function
      sized at 70% of `Math.min(viewfinderWidth, viewfinderHeight)`. Do **not** apply
      `[&_video]:object-cover` or `absolute inset-0` to the scanner div, and do **not** set a static
      `qrbox` / `aspectRatio` in the config — both desync the qrbox overlay from the video feed.
    - **Feedback utils (`src/shared/utils/feedback.ts`):** `playBeep(durationMs?, freq?)` (singleton
      `AudioContext`, square wave 1200Hz/90ms by default), `playErrorBeep()` (220Hz/140ms), and
      `vibrate(pattern)` (no-op when `navigator.vibrate` absent). Always pair a successful scan with
      `playBeep() + vibrate(50)` and a failed scan with `playErrorBeep() + vibrate([60,50,60])`. iOS
      Web Audio requires a prior user gesture — the hook's `Enter` keystroke and the camera button tap
      both qualify.
    - **POS scan flow (`PosScreen.handleScan`):** `useCallback(async code => ...)` calls
      `searchByBarcode`, then: 404 / inactive / `current_stock <= 0` → toast rojo (`role="status"
      aria-live="polite"`, auto-dismiss 4 s) + error beep + triple vibrate. Then the stock guard:
      PIECE products → `addItem` (qty 1, merged via `usePosStore`'s `sanitizeQty`), KILO products →
      `remainingStock > 0` check; refused → error beep + triple vibrate + `toast.error(stockLimitMessage)`.
      Accepted → success beep + single vibrate, KILO products then open existing `QuantityModal` via
      `setKiloProduct(product)`. The cart is read via `usePosStore.getState()` so the `useCallback`
      deps stay `[addItem]`. The catalog search
      `<input type="search">` in `ProductGrid` carries `data-allow-scanner="true"` so the hook can fire
      while the cashier is also typing.
    - **Product form scan flow (`ProductForm`):** `barcode` input is `autoFocus`-equivalent via a
      `useRef<HTMLInputElement>` + `useEffect(() => { if (!isEdit && !loading) ref.current?.focus(); },
      [isEdit, loading])` so a wireless scanner with autocomplete works on `/pos/products/new`. Adjacent
      camera button opens `CameraScannerModal`; `handleScan` writes the code into form state, plays
      beep + vibrate, and calls `searchByBarcode(code)` — if an existing product comes back with
      `existing.id !== id` (the route param), set `duplicateMessage` to
      `\`Este código ya pertenece al producto: ${existing.name}\`` rendered in `text-rose-500`. Edit
      mode where the match is the same product **must not** flag it. Same check runs on input `onBlur`
      so manual typing (or pasted code) is also validated.
    - **`data-allow-scanner` opt-in:** Only attach this attribute to inputs that should accept scanner
      bytes (e.g., a catalog search). The hook itself enforces the suppression — do not also add custom
      `onKeyDown` handlers to strip digits; that double-blocks legitimate human typing.

- **Product images (upload + thumbnails):** `ProductResponse.image_url` (`?: string | null`, absolute
  R2 URL, server-managed — never add it to `Create*`/`Update*` types). API in
  `src/features/products/api/productsApi.ts`: `uploadProductImage(id, file)` posts multipart `FormData`
  with key **`file`** (backend `@RequestParam("file")`) and a `Content-Type: multipart/form-data`
  override (axios injects the boundary); `deleteProductImage(id)`; both return the updated
  `ProductResponse`. Backend limits are mirrored client-side **before** the request (module constants in
  `ProductForm.tsx`): MIME `image/jpeg | image/png | image/webp`; size caps `MAX_SOURCE_IMAGE_BYTES`
  (`10 * 1024 * 1024`, pre-optimization sanity cap on the original) and `MAX_IMAGE_BYTES`
  (`2 * 1024 * 1024`, backend limit, enforced on the **optimized** file) — violations toast the matching
  `PRODUCTS_ERROR_MESSAGES` texts (`image_type_not_allowed`, `image_too_large`) without hitting the
  network.
    - **Client-side optimization (`src/shared/utils/imageOptimizer.ts`):** every upload passes through
      `compressAndConvertToWebP(file, maxDimension = 800, quality = 0.82)` before `uploadProductImage`
      — downscales so the largest side is ≤ 800 px (smaller images keep their dimensions) and
      re-encodes as WebP via canvas `toBlob` (a non-WebP encoder result is rejected so mislabeled bytes
      never upload). Best-effort contract: any failure resolves with the **original** `File` (never
      rejects); the post-optimization `MAX_IMAGE_BYTES` check then catches oversized fallbacks. Reuse
      this helper for any future image upload — never inline canvas code per feature.
    - **`ProductImage` (`src/shared/components/ui/ProductImage.tsx`):** shared `<img loading="lazy">`
      wrapper with a required `fallback: ReactNode` rendered when `src` is empty **or** `onError` fires.
      The error flag resets on `src` change inside `requestAnimationFrame` (lint-safe) because upload
      URLs are cache-busted per re-upload. Always render product images through it — never a bare
      `<img>`.
    - **Placements:** `ProductForm` (edit mode only, endpoints are OWNER-only) — hidden
      `<input type="file" accept="image/jpeg,image/png,image/webp">` triggered by a "Cambiar/Subir
      imagen" button, inline rose confirm row for "Eliminar imagen" (no `window.confirm`), `sonner`
      toasts, busy state with `Loader2` spinner. `ProductsList` — `h-10 w-10 rounded-md bg-slate-100
      object-cover` thumb in a leading table column (`w-14`, `sr-only` "Imagen" header — full-width rows
      use `colSpan={7}`) and in the mobile card header; fallback = `Package` icon tile (`ThumbFallback`).
      POS `ProductCard` — image renders inside the full-width `h-24` top area via `ProductImage` with
      `max-h-full max-w-full object-contain` (no cropping — bottles/packages show fully); fallback
      stays the `getInitials` + `pastelColorFromId` circle, centered at `h-14 w-14` (`alt=""`, card
      button owns the `aria-label`).

- **Notifications module (`src/features/notifications/`):** Server-push alerts for OWNER only
  (LOW_STOCK, OUT_OF_STOCK, OVERDUE_CREDIT). `StoreLayout` fetches unread on mount for `OWNER` role.
    - **API:** `GET /notifications/unread` → `NotificationResponse[]` (not paginated); `PATCH
      /notifications/:id/read`. Types in `src/features/notifications/types/index.ts`.
    - **`useNotificationStore`:** `{ notifications, unreadCount, isLoading, error, hasFetched,
      fetchUnread, markAsRead, clearError, reset }`. No `persist`. `markAsRead` is **optimistic** —
      removes from list immediately, rolls back on API failure. `reset()` called on logout (same
      `getState()` pattern as cash shift store).
    - **`NotificationBell`:** Dropdown anchored to `StoreLayout` header. On desktop renders as an
      absolute panel; on mobile slides up from bottom as a sheet (`fixed inset-x-0 bottom-0
      rounded-t-2xl`). Outside-click closes via `mousedown` listener on `document` (not `click` — avoids
      event-order issues). `unreadCount > 99` displays "99+".
    - **`formatRelativeTime` (`src/features/notifications/utils/relativeTime.ts`):** Epoch-safe relative
      formatter using `Intl.RelativeTimeFormat("es-MX")`. Falls back to `Intl.DateTimeFormat` for dates
      older than 7 days. Reuse for any relative timestamp — do not call `Intl.RelativeTimeFormat`
      directly in components.

- **Inventory adjustments (`src/features/inventory/`):** Manual stock corrections posted by OWNER.
    - **API:** `adjustStock(data)` → `POST /inventory/movements`. Request DTO:
      `{ product_id: string, quantity: string, reason: InventoryReason, notes?: string }` — all
      snake_case. `InventoryReason = "RESTOCK" | "LOSS" | "ADJUSTMENT"`.
    - **`AdjustStockModal`** lives in `src/features/products/components/AdjustStockModal.tsx` (product
      feature, not inventory) because it's triggered from `ProductsList`. Uses `mapInventoryError`.

- **Customer credit payments (`RegisterPaymentModal`):**
  `src/features/customers/components/RegisterPaymentModal.tsx` — opens from `CustomersList` for rows
  with `outstanding_balance > 0`. Calls `registerPayment(customerId, amount)` →
  `POST /customers/:id/payments` with body `{ amount: string }` (2-decimal string). Client-side guards:
  `parsed <= 0` and `parsed > outstanding_balance`. Uses `mapCustomersError`. Modal returns `null`
  (renders nothing) when `customer` prop is null or balance is ≤ 0.

- **Agent printer settings — multi-station (`src/features/settings/`):** A store has multiple checkout
  stations (`StoreStation`); each station self-reports its own LAN agent URL to the cloud.
    - **`useSettingsStore` (`src/features/settings/store/settingsStore.ts`):** Persisted Zustand store
      (`"grocery-pos-settings"` key, `partialize` → `localAgentUrl` only). Exports only `setLocalAgentUrl`,
      which normalizes trailing slashes and **validates against SSRF (V-04)** with the module-level
      `PRIVATE_AGENT_URL` regex: the value must be strict `http://` (rejects `https`/`javascript`) with a
      loopback or RFC1918 host (`localhost`, `127.0.0.1`, `10.x`, `192.168.x`, `172.16–31.x`) and optional
      port. Invalid input is discarded (previous URL kept) with a `console.error`; the action returns
      `boolean` (`false` = rejected). Empty string falls back to the default. Default URL:
      `http://192.168.68.66:8081`. No `autoDiscoverAgent` — cloud-sync logic lives in `AgentSettingsModal`,
      keyed on the selected station. Never relax `PRIVATE_AGENT_URL` to allow public hosts or other schemes.
    - **`AgentSettingsModal`** opens from `StoreLayout` sidebar (`Printer` icon). Owns local `url` state,
      `TestState` (`idle | testing | ok | fail | discovered`), `stations: StoreStationResponse[]`, and
      `selectedStationId`. A `useEffect` on `open` calls `fetchStationsFromCloud()` and pre-selects the
      first station (lint-safe via `.then` + functional updater). A `<select>` "Caja / Estación" picks
      the station. "Probar conexión" calls `pingAgent(url)`. "Sincronizar IP con la Nube" looks up the
      selected station: valid `agentUrl` → `setLocalAgentUrl` + `toast.success("IP sincronizada con la
      caja")`; null `agentUrl` → `toast.error` (Agente PC apagado). The "Configuración del Agente Local
      (PC)" block shows the `selectedStationId` UUID (NOT `storeId`) — copy it into `station.id` of the
      PC `config.properties`. `handleSubmit` checks the `setLocalAgentUrl` boolean: a rejected (non-private)
      URL keeps the modal open and fires `toast.error` instead of calling `onClose()`.
    - **`agentApi.ts` (`src/shared/api/agentApi.ts`):** `printTicket(dto)` (POST, 8 s timeout),
      `printWeeklyReport(dto)` (POST `/api/printer/print-weekly-report`, 8 s, see "Dashboard module"),
      `pingAgent(url?)` (OPTIONS, 3 s timeout), `fetchStationsFromCloud()` (authenticated
      `GET /stores/me/stations` via `apiClient`, returns `StoreStationResponse[]` — `{ id, name,
      agentUrl: string | null, status }` — or `[]` on error; `console.warn` on failure, never throws).
      Always use these — never create ad-hoc axios calls to the agent. Each station self-reports its LAN
      IP to the cloud; the frontend no longer scans the LAN for it.

- **Physical scale integration (báscula):** The print agent also exposes the serial scale over HTTP
  (`GET /api/scale/weight`, port 8081, permissive CORS). Frontend infra lives in `src/shared/`.
    - **`readScale(signal?)` (`src/shared/api/agentApi.ts`):** GET to `${localAgentUrl}/api/scale/weight`
      with a strict per-request 1500 ms timeout (overrides the 8 s `agentClient` default) and an optional
      `AbortSignal` (forwarded to axios so `useScale`'s cleanup can cancel an in-flight read). Returns
      `ScaleReadingDTO { weight: number; isStable: boolean; error?: string | null }`. Never throws —
      same "safe object always" contract as `pingAgent` / `fetchStationsFromCloud`: on any failure
      returns `{ weight: 0, isStable: false, error: "Báscula desconectada" }`, on missing agent URL
      `error: "Agente no configurado"`. The agent emits `stable` (no `is` prefix) — `readScale` maps
      `stable → isStable`. Always use this helper — never call the scale endpoint ad-hoc.
    - **`useScale(enabled)` hook (`src/shared/hooks/useScale.ts`):** Self-scheduling `setTimeout` loop
      (not `setInterval`) calling `readScale`, strictly only while `enabled === true`. Returns
      `{ reading }`; `reading` is always defined (initialized to a zero reading) and resets to that
      initial value when `enabled` turns false (inside `requestAnimationFrame` — lint-safe).
      **Exponential backoff:** each tick reschedules at `Math.min(300 * 2 ** consecutiveErrors, 3000)` ms
      — a `reading.error` increments the effect-local `consecutiveErrors`, a clean reading resets it to 0
      (back to 300 ms), so a dead agent stops hammering the LAN at 300 ms. An `AbortController` created
      per effect run is passed to `readScale(signal)` and `abort()`-ed on cleanup alongside
      `clearTimeout`. setState happens only inside the async `tick` and is change-detected (steady weight
      = no re-render) — satisfies `react-hooks/set-state-in-effect`.
    - **`QuantityModal` scale UI (`src/features/sales/components/QuantityModal.tsx`):** For KILO
      products only, calls `useScale(open && unitOfMeasure === "KILO")` so polling runs only while the
      modal is open for a weighed product. Renders a "Báscula en vivo" card above the manual input:
      live weight `font-mono text-3xl font-bold`, badge `bg-emerald-100` when `isStable` else
      `bg-amber-100` (color + icon + text — WCAG 1.4.1). Fast-Track button `Agregar {weight} kg`
      (`ShoppingCart` icon, emerald) calls `onConfirm(reading.weight)` directly — adds to cart in one
      step; disabled when `!reading.isStable` or `reading.error`. The manual `type="number"` input and
      its `Cancelar` / `Confirmar` buttons stay untouched as the fallback when the scale fails or the
      cashier needs a different weight — never remove or hide them.

- **SaaS subscriptions module (`/admin/subscriptions`, `src/features/subscriptions/`):** SUPER_ADMIN-only
  plan management inside `AdminLayout`. Sidebar `NavLink` uses `CreditCard` (distinct-icon rule).
    - **Wire format is snake_case for this feature only.** `SubscriptionPlanResponse`,
      `SubscriptionResponse`, `ChangePlanRequest`, `UpcomingBillingResponse` and
      `SubscriptionSummaryResponse` carry explicit `@JsonProperty` on the backend, while its siblings
      (`StoreResponse`, `SaasPaymentResponse`) are camelCase — there is **no** global Jackson naming
      strategy, so the format is per-DTO. Never "normalize" one to match the other.
      `SubscriptionStatus` is defined here and **re-exported** by
      `src/features/admin/types/subscriptions.ts` (same idiom as `UserRole` from `auth/types`) — one
      definition, two consumers.
    - **`subscriptionsApi.ts`:** `getPlans()`, `getUpcomingBillings()`, `getSubscriptionsSummary()`,
      `getStoreSubscription(storeId)` (**404 → `null`**, mirroring `cashApi.getCurrentShift` — a store
      with no plan is a state, not an error), `changePlan(storeId, data)`. The store selector reuses
      `getStores` from `src/features/stores/api/storesApi.ts` — do not add a second store-listing call.
    - **`ChangePlanRequest` is `{ plan_code, billing_cycle }` and nothing else.** Payment method and
      notes belong to `POST /admin/stores/:id/payments` (`RegisterSaasPaymentModal` in the `admin`
      feature); adding them here would be silently dropped by the backend record.
    - **Pricing is never computed client-side.** `yearly_fee` (= `monthly_fee × 10`, two months free)
      and `due_next_7_days_amount` both arrive from the backend. Display-only formatting goes through
      the local `formatMoney` in `subscriptions/utils/format.ts`.
    - **`formatBillingDate` (`subscriptions/utils/format.ts`):** billing dates are ISO `LocalDate`
      strings (`"2026-08-14"`), which `new Date` parses as **UTC midnight** — rendering as the previous
      day in `America/Mexico_City`. The formatter pins `timeZone: "UTC"`; `daysUntil` compares UTC
      midnights on both sides. `formatSaleDate` in `sales/utils/format.ts` handles timestamps and does
      **not** cover this case — never reuse it for date-only fields.
    - **`buildWhatsAppUrl` (`subscriptions/utils/whatsapp.ts`):** returns `string | null`. Stored
      numbers are free-text `VARCHAR(20)`, so it strips non-digits and prefixes `52` **only** when the
      number is a bare 10-digit national one — blind prefixing yields `525255…`. `null` (no/short
      number) makes the caller render a disabled `<span>` with a `title`, never a broken link. The
      live action is a real `<a target="_blank" rel="noopener noreferrer">`, not a `window.open`
      handler, so keyboard and middle-click work.
    - **`UpcomingBillingsTable`:** desktop `<table>` + mobile `<ul>` cards per the responsive rule.
      The due-date chip is **color + icon + text** (WCAG 1.4.1): `Vencido` rose/`AlertTriangle`, `Hoy`
      amber/`Clock`, `En N días` slate/`CalendarClock`. "Vencido" is reachable by design — a
      subscription stays ACTIVE through the backend scheduler's grace period, so late payers keep
      appearing in the collection window.
    - **`PlanTierCard`:** one component, two modes. With `onSelect` it renders a `<label>` wrapping a
      visually hidden native `<input type="radio">` so arrow-key navigation and screen-reader grouping
      come for free; without it, a read-only card for `PlansCatalogModal`. Never replace the radio with
      a styled `<div role="radio">`.
    - **`ChangePlanModal`:** hand-rolled shell (like `RegisterSaasPaymentModal`) rather than the shared
      `Modal`, which is capped at `max-w-md` — too narrow for three tiers side by side.
      `PlansCatalogModal` does the same for the same reason. Preselects the store's current plan and
      cycle from `useStoreSubscription` so "switch to yearly" is two clicks. On **409
      `station_limit_exceeded`** (downgrading below the store's active-station count) the modal stays
      open with the tier cards live so the admin can pick a higher tier without starting over.
    - **Hooks carry the loading logic** (`useSubscriptionsOverview`, `usePlansCatalog(enabled)`,
      `useStoreSubscription(storeId | null)`) so no component approaches the 150–200 line limit.
      `useSubscriptionsOverview` fetches summary + billings in one `Promise.all`: the KPI header's
      7-day figures come from the same server-side query as the table, so a partial refresh would let
      them disagree.
    - **Out of scope (backend has no endpoint):** per-store station usage (only the tenant-scoped
      `GET /stores/me/stations` exists, so cards show the plan's `max_stations` cap, not actual usage)
      and SaaS payment history (`SaasPaymentRepository` has no finders and no controller reads it).

- **Dashboard module (`/pos/dashboard`, `src/features/dashboard/`):** OWNER-only (route under
  `OwnerGuard`, sidebar link `isOwner`-gated). Top row Hoy | Mes (`xl:grid-cols-2`), then the weekly
  block, then Productos por agotar (2/3) + Actividad reciente (1/3). Breakpoints are one step later
  than the generic table rule because the sidebar stays pinned here (256 px from `md`): Hoy | Mes sit
  side by side only from `xl`. `PeriodNav` shows "Anterior"/"Siguiente" text from `lg`; the month card
  passes `compact` (icon-only, `aria-label` + `title`) because title + text nav wrap in a half-width card.
    - **Endpoints (camelCase, never 404 — zeros when there are no sales):** `GET /dashboard/sales-today`
      (`getSalesToday`), `GET /dashboard/sales-weekly?date=` (`getSalesWeekly(date)`, any day of the
      week; the backend snaps it to Monday, `days` always 7 entries Monday → Sunday) and
      `GET /dashboard/sales-monthly?year=&month=` (`getSalesMonthly(year, month)`). The frontend always
      sends the period explicitly. A bad parameter is `400 validation_failed`.
    - **Dates (`src/shared/utils/dates.ts`, shared with finances):** "today" is the store day in `America/Mexico_City` (the backend's
      boundary), built by `todayInStoreZone()` from `formatToParts` — never from a locale's date pattern
      (`en-CA` & co. change between ICU versions). Every `LocalDate` (`startDate`, `endDate`,
      `days[].date`) is parsed as UTC midnight and formatted with `timeZone: "UTC"` (`formatDayShort`,
      `formatWeekRange`, `formatMonthYear`); week/month arithmetic is UTC (`addDays`, `mondayOf`,
      `shiftMonth`), and `dayNameOf` derives the Spanish name from the date, not the array index.
    - **Hooks lifted to the screen:** `useMonthlySales()` / `useWeeklySales()` hold the period
      (`{ year, month }` / Monday) and load through `useAsyncData` with `useCallback` fetchers. They are
      called in `DashboardScreen` and passed as props (`MonthlySales` / `WeeklySales`, same idiom as
      `PosCatalog`), so "Sincronizar" reloads every block without resetting the period on screen.
      `today` is re-read each render, so "Siguiente" (disabled on the current month/week) and the "Hoy"
      badge stay right past midnight. `PeriodNav`
      (`src/shared/components/ui/`) is the shared `< Anterior | label | Siguiente >`.
    - **Figures hierarchy (`SalesFigures.tsx`):** `FiguresPanel` renders Cobrado as the headline
      (`text-3xl md:text-4xl font-bold tabular-nums`), Fiados in a separate amber block with
      `HandCoins` + "Fiados (por cobrar)" — credit is never presented as money taken in — and tickets
      as a discreet line. First load = same-height skeleton; a refetch dims the previous figures. On
      `error` the cards render only `CardError` (`src/shared/components/ui/`): `useAsyncData` keeps stale `data` after a failure, and
      the new period's label must never sit next to the old period's numbers.
    - **Weekly breakdown (`WeekBreakdown.tsx`):** `hidden lg:block` `table-fixed` table (fixed widths
      ≈ 512 px + Fecha; five columns don't fit next to the sidebar at `md`) + `lg:hidden` cards. The
      current day (only while viewing the current week) gets `bg-emerald-50/60` + a "Hoy" badge +
      `aria-current="date"` — never color alone.
    - **Weekly print:** "Imprimir resumen" (`w-44`, `Loader2` ↔ `Printer`) is disabled while the week
      loads, failed or prints. `usePrintWeeklyReport` maps the week with `toWeeklyReportDTO`
      (`utils/weeklyReport.ts`) and calls `printWeeklyReport`; `success: false` → `toast.error` with the
      agent's `error`, any exception → "No se pudo conectar al agente local…". Agent contract:
      `POST {localAgentUrl}/api/printer/print-weekly-report`, body `{ startDate, endDate, days: [{ dayName,
      date, collected }], totalCollected, totalOnCredit, totalTickets }` — amounts as 2-decimal strings
      via `Number(v).toFixed(2)` (the wire sends JSON numbers despite the `string` type), `totalTickets`
      a number; response `{ success: boolean, error?: string }`.

- **Finances module (`/pos/finances`, `src/features/finances/`):** OWNER-only (route under `OwnerGuard`,
  sidebar link `isOwner`-gated). Money in/out of the business outside sales.
    - **Wire format is camelCase.** Money is typed `string` but arrives as a JSON number: compare with
      `Number()`, seed inputs with `Number(v).toFixed(2)`. `createdAt` is `null` in the POST response.
      Backend `message`s are English, so `mapFinancesError` is map-first.
    - **`financesApi.ts`:** `createMovement`, `updateMovement`, `deleteMovement` (soft, idempotent),
      `getMovements` (fixed order, never send `sort`), `getConcepts`, `getFinanceSummary`.
      `FinancialMovementRequest.notes` is **required** (`string | null`) because `PUT` replaces it.
    - **State:** `FinancesScreen` owns `useFinancePeriod` (month / week, pure math in `utils/period.ts`),
      the summary read and `useMovements`, so every mutation reloads both. `useMovements` takes the open
      `shiftId` to refetch when the shift closes (rows become non-editable) and steps back a page when
      the current one empties.
    - **Errors:** a failed summary or list shows only `CardError`, never figures from another period. A
      failed delete is a `toast.error` (not `reportError`, which would hide the table) and reloads. A
      save that fails with `shift_already_closed` / `financial_movement_not_found` reloads too, keeping
      the modal open.
    - **`MovementModal`** (form state, seeding and submit in `hooks/useMovementForm.ts`): shared `Modal` with a scrolling body; `open` is separate from `movement` so
      the exit animation keeps its title. Concepts feed a native `<datalist>`. The "efectivo de la caja"
      switch is **derived, not mutated**: `canAffect = date === today || (movement?.affectsCashShift &&
      date === movement.movementDate)` (the second half keeps a shift that spans midnight editable).
    - `editable === false` (closed shift) disables Editar/Eliminar with a `title` and `sr-only` text.
    - Type label/badge/icon live once in `utils/movementTypes.ts`.
