# Secret Santa, Sorted — Production Engineering Guide

> **Hackathon:** WeMakeDevs Winter Hacks (December 17–20, 2026 · Submission deadline: Sunday, Dec 20, 2026, 11:59 PM IST)  
> **Deliverables:** Live HTTPS App (AWS Amplify Hosting) + GitHub Repository + `<3`-minute Demo Video  
> **Prototype Reference:** `secret_santa_sorted_app.html`

---

## 1. Project Overview & Goals

**Secret Santa, Sorted** is a multi-city Secret Santa gift exchange web application designed for distributed friend groups across India (e.g., New Delhi, Bengaluru, Mumbai, Kolkata, Pune, Chennai) with INR (`₹`) budget tracking, privacy-masked shipping addresses, and anonymous Q&A.

### Core Architectural Guarantees

1. **Zero-Peek Privacy (Row-Level Isolation):**  
   Unlike spreadsheet or script-based draws where the organizer sees every pair, **not even the group host** can read anyone else's assigned recipient—neither in the UI nor by inspecting GraphQL payloads in the browser Network tab. Matches are computed inside an isolated AWS Lambda function and stored with Cognito owner-scoped DynamoDB/AppSync authorization (`allow.ownerDefinedIn('giverUserId').to(['read'])`).
2. **Zero-Leak Late Dropout Recovery:**  
   When a participant drops out after the draw has run, the system performs a **local chain splice** (`A → B → C` becomes `A → C`) instead of resetting the entire group's draw. If `(A, C)` violates an exclusion rule, the Lambda performs a single 2-edge swap with one other giver `X` (`A → X.target` and `X → C`), updating and notifying **only** the affected giver(s) without leaking any unrelated matches.

### 4-Day Sprint Cadence (Dec 17–20, 2026)

| Day | Date | Focus | Milestone |
| :--- | :--- | :--- | :--- |
| **Day 1** | Thu, Dec 17 | Stage 1 & Stage 2 | Next.js + Tailwind tokens, Cognito Auth, DynamoDB schema, live `ampx sandbox` |
| **Day 2** | Fri, Dec 18 | Stage 3 & Stage 4 | `santa-engine` Lambda (MRV + Dropout Repair) + unit tests, modular React UI port |
| **Day 3** | Sat, Dec 19 | Stage 5 & Stage 6 | Live Amplify Data/Lambda wiring, multi-browser Zero-Peek audit, Amplify Hosting deploy |
| **Day 4** | Sun, Dec 20 | Stage 7 | Seed 6-city demo group, record `<3`-min demo video, polish README, submit before 11:59 PM IST |

---

## 2. Complete UI & Design System Details

Everything below is extracted verbatim from `secret_santa_sorted_app.html` so the production Next.js + Tailwind app preserves the exact look, feel, and micro-interactions.

### Color Palette (Classic Santa Dress + Christmas Tree + Snow)

#### Light Mode (Default)

| Token Name | Hex / Value | Usage |
| :--- | :--- | :--- |
| `parchment` | `#F8FAFC` | Page background (`Snowy White`), subtle row/badge surfaces |
| Surface (`bg-white`) | `#FFFFFF` | Cards, sticky header, modals, desktop nav bar |
| `ink` | `#1A2420` | Primary typography, toast background |
| `stoneMuted` | `#5B6762` | Secondary labels, inactive tab text, subtitles |
| `warmBorder` | `#DCE5E1` | 1px card, input, table, and header borders |
| `crimson` | `#B22222` | Primary CTAs, Santa suit emblem, active tab underline, wax seal |
| `crimsonHover` | `#8F1B1B` | Hover state for primary buttons and wax seal |
| `crimsonSoft` | `#FDF2F2` | Active mobile pill bg, Q&A badge, outbound Q&A bubble, over-budget bar |
| `pine` | `#1E5631` | Progress bars, chain repair CTA, invite Done button, wishlist count badge |
| `pineHover` | `#164024` | Hover state for `Simulate Late Dropout` button |
| `pineSoft` | `#EDF5F0` | Inbound Q&A bubble, `Zero-Peek Protected` pill, stepper active step |
| `gold` | `#C49A45` | Empty wishlist warning text, festive confetti accent |
| `goldSoft` | `#FBF6EA` | Empty wishlist pill background |

#### Dark Mode ("Midnight Winter")

Persisted in `localStorage` under key `sss_theme` (`'dark'` | `'light'`) with `window.matchMedia('(prefers-color-scheme: dark)').matches` fallback. Applied on `<html>` (`class="dark"`) in an inline `<head>` script before paint to prevent Flash of Unstyled Content (FOUC).

| Element | Dark Mode Value | Notes |
| :--- | :--- | :--- |
| Base background (`html.dark`, `bg-parchment`) | `#0F1713` | Deep pine-charcoal base, also used for `<pre>` AWS code block |
| Surface (`bg-white`, header/nav/cards/modals) | `#16221C` | Header & mobile nav use `dark:bg-[#16221C]/90` or `/95` + `backdrop-blur-md` |
| Borders (`border-warmBorder`) | `#25362E` | Inputs/selects/textareas use `#2D4238` |
| Primary text (`text-ink`) | `#F2F5F3` | High-contrast warm off-white |
| Muted text (`text-stoneMuted`) | `#9FB0A8` | Secondary labels and inactive tabs |
| Lifted `crimson` (`text-crimson`, active tab bar) | `#F07B7B` | Soft background `rgba(178, 34, 34, 0.22)`; border `rgba(240, 123, 123, 0.35)` |
| Lifted `pine` (`text-pine`) | `#6EE79E` | Soft background `rgba(30, 86, 49, 0.28)` |
| Lifted `gold` (`text-gold`) | `#E8C574` | Soft background `rgba(196, 154, 69, 0.18)` |

### Typography

- **Editorial Serif (`font-serif`):** `Fraunces` (`opsz,wght@9..144,500;9..144,600;9..144,700`, fallback `Georgia, serif`)  
  Used for: Brand title (`Secret Santa, Sorted`), Hero title (`Winter Crew Gift Exchange`), 4-Stat numbers, section/modal headings, and revealed recipient name (`Priya Nair`).
- **UI Sans-Serif (`font-sans`):** `Plus Jakarta Sans` (`wght@400;500;600;700`, fallback `Inter, system-ui, sans-serif`)  
  Used for: Body copy, tables, `₹` prices, pills, form inputs, and buttons.
- **Monospace (`font-mono`):** Used for invite code `SANTA-2026-IN`, the `Aarav → Rohan → Priya` chain repair diagram, and the Amplify Gen 2 schema snippet.

### Signature Visual Elements & Keyframes

1. **Paper-Grain Overlay (`.paper-grain`):**  
   Fixed full-screen layer (`inset: 0`, `pointer-events: none`, `z-index: 40`, `opacity: 0.028`) using an inline SVG `feTurbulence` noise filter (`type="fractalNoise" baseFrequency="0.8" numOctaves="3" stitchTiles="stitch"`).
2. **Diagonal Stationery Stripe (`.stationery-stripe`):**  
   `6px`-tall airmail/gift-wrap ribbon placed at the top of the **Participants Table**, **Sealed Envelope Card**, and **Revealed Match Card**:
   - Light mode: `-45deg` repeating gradient of `#B22222` (10px), `#FFFFFF` (7px), `#1E5631` (10px), `#FFFFFF` (7px).
   - Dark mode: replaces `#FFFFFF` with `#E2E8F0` and `#1E5631` with `#236B3B`.
3. **Toggleable Snowfall Canvas (`#snowCanvas`):**  
   Fixed `<canvas>` at `z-30` (`pointer-events: none`) animating 45 particles (`r: 0.8–3.0px`, `s: 0.3–1.1`, horizontal drift `d: -0.3 to +0.3`). Uses `rgba(255, 255, 255, 0.9)` in light mode and `rgba(248, 250, 252, 0.55)` in dark mode.
4. **Wax-Seal Break Animation (`@keyframes sealPress`):**  
   `0.45s cubic-bezier(0.22, 1, 0.36, 1) forwards` (`scale(1)` → `scale(0.9)` at `45%` → `scale(1.18); opacity: 0` at `100%`) applied to `#waxSealBtn` (`w-24 h-24 rounded-full bg-crimson border-4 border-white/40`).
5. **Slide-Up Reveal (`@keyframes slideUp`):**  
   `0.45s cubic-bezier(0.16, 1, 0.3, 1) forwards` (`opacity: 0; translateY(14px)` → `opacity: 1; translateY(0)`).
6. **Confetti Burst Canvas (`#confettiCanvas`):**  
   Fixed `<canvas>` at `z-50` launching 55 rectangular particles from screen center using `['#B22222', '#1E5631', '#FFFFFF', '#C49A45', '#F07B7B']` with gravity `0.35` over `65` frames when the wax seal breaks.

### Navigation & Responsive Layout

- **Sticky Top Header (`h-16`, `z-40`):**
  - Left: `w-9 h-9 rounded-xl bg-crimson` gift-box icon + `Secret Santa, Sorted` + subtitle `AWS Amplify Gen 2 · India Edition`.
  - Right controls:
    1. **Snowfall Toggle (`#snowToggleBtn`)** — `w-9 h-9 rounded-xl border`, pauses/resumes `#snowCanvas` with toast (`Snowfall enabled` / `Snowfall paused`).
    2. **Dark Mode Sun/Moon Toggle (`#themeToggleBtn`)** — swaps Sun (`hidden dark:block`) and Moon (`block dark:hidden`) SVGs.
    3. **Profile Dropdown (`#profileMenuWrapper`):** Rounded-full pill with `32×32` avatar, display name (`hidden sm:inline`), and chevron. Clicking outside closes `#profileDropdown` (`w-64 rounded-2xl shadow-xl z-50`), which contains:
       - Header: Name + `email · role`
       - *Demo Mode only:* **Switch Demo User** quick-switcher (`Aarav Sharma (New Delhi) · Host`, `Priya Nair (Bengaluru) · Member`, `Rohan Verma (Mumbai) · Member`) — replaced in production by real Cognito session user info.
       - **Profile & Settings** (opens `#settingsModal`)
       - **Dark Mode** quick toggle with live `On` / `Off` pill (`#dropdownThemeState`)
       - **My Wishlist** shortcut (switches to `wishlist` tab & closes menu)
       - **Sign Out / Reset Demo** (`text-crimson`, opens `#resetModal` in demo or calls Cognito `signOut()` in production)
- **Desktop Sub-Nav (`hidden md:block`, `.tab-btn`):**  
  Horizontal tabs with `16px` (`w-4 h-4`) inline SVG icons (`strokeWidth="1.75"`) and a `2px` bottom crimson underline on `.active`:
  1. `Overview & Lobby` (`lobby`)
  2. `My Wishlist` (`wishlist`)
  3. `Blind Match Reveal` (`match`)
  4. `Anonymous Q&A` (`qa`) — includes unread badge (`#qaBadgeDesktop`, `bg-crimsonSoft text-crimson`)
  5. `AWS Architecture` (`aws`)
- **Mobile Sticky Bottom Nav (`md:hidden fixed bottom-0 inset-x-0 z-40 grid-cols-5`):**  
  5 compact icon+label buttons (`Lobby`, `Wishlist`, `Match`, `Q&A`, `AWS`). Active button highlights `.m-icon-wrap` (`w-8 h-7 rounded-xl`) with `bg-crimsonSoft text-crimson` (or dark mode equivalent).

### Tabs, Modals & Micro-Interactions Inventory

| Component | Exact Behavior & Visual Details |
| :--- | :--- |
| **Festive Hero Banner** | Rounded-3xl (`min-h-[220px] sm:min-h-[240px]`), Christmas tree cover image with placeholder fallback, gradient overlay `from-[#0F2A1A]/90 via-[#1E5631]/60 to-[#B22222]/30`, date badge `December 24, 2026`, status pill (`Lobby Open` → `Draw Complete`), `SANTA-2026-IN` one-click copy button (`Copied SANTA-2026-IN! Share on WhatsApp.`), and `+ Invite Friend` CTA. |
| **4-Stat Bar** | `grid-cols-2 lg:grid-cols-4`: **Participants** (`6` · `6 cities connected`), **Budget Cap** (`₹1,000` · `Per gift exchange`), **Exclusions** (`2` · `Off-limits pairs`), **Draw Status** (`Open` / `Ready to run Lambda` → `Drawn` / `Encrypted in DynamoDB`). |
| **Participants Table** | Columns: `Member` (avatar + name + role), `City`, `Wishlist` (`X items` pine pill or `Empty` gold pill), `Assignment` (`Waiting` or `Assigned · Hidden` crimson pill). Host actions: `Run Secret Santa Draw` + `Reset Draw`. |
| **Exclusion Rules Card** | Lists `Name A × Name B` chips with `×` delete button; two `<select>` dropdowns (`exFrom`, `exTo`) + `+ Add Off-Limits Pair` button (prevents self-exclusion). |
| **Chain Repair Demo Card** | `Lambda` pine pill, monospace diagram `Aarav → Rohan → Priya` updating on click to `Aarav →→→` ~~`Rohan`~~ `→ Priya` with pine confirmation banner (`Repaired! Only Aarav was notified. Zero other matches reset.`). Toggle button `Simulate Late Dropout` / `Restore Chain`. |
| **My Wishlist Grid** | `grid-cols-1 sm:grid-cols-2 lg:grid-cols-3`, `+ Add Wishlist Item` button, delete `×`, **Smart ₹1,000 Budget Progress Bar** (`width = min(100, round(price/1000 * 100))%`; `bg-pine` + `Within budget` if `<= ₹1,000`, `bg-crimson` + `Over ₹1,000 cap` if `> ₹1,000`). |
| **Blind Match Reveal** | 3 states: (1) `Draw Not Run Yet` locked card; (2) Sealed envelope with `Cognito Zero-Peek Protected` badge & crimson `#waxSealBtn`; (3) `revealedMatchCard` with avatar/name/city+PIN, **Privacy-Masked Shipping Address** (`••• •••••••, Indiranagar, Bengaluru 560038` ↔ full address via `Reveal`/`Hide` button), **Optimistic Gift Status Stepper** (`Pending` → `Ordered` → `Shipped` → `Delivered` buttons + `25%`/`50%`/`75%`/`100%` pine progress bar + timestamp), and recipient's wishlist items. |
| **Anonymous Q&A** | 2-column grid: **Ask Your Recipient** (outbound `bg-crimsonSoft text-crimson` bubbles, quick-prompt chips `T-shirt size?`, `Coffee or tea?`, `Allergies?`, input + `Send`) and **From Your Secret Santa** (inbound `bg-pineSoft text-pine` bubbles). |
| **AWS Architecture Tab** | 4-tile pipeline (`Amplify Hosting`, `Amazon Cognito`, `AWS Lambda`, `Amazon DynamoDB`) + `#0F1713` monospace snippet displaying the `Assignment` Zero-Peek schema rule. |
| **Modals & Toast** | `#wishlistModal` (title, `₹` price, note), `#inviteModal` (`SANTA-2026-IN` copy box), `#settingsModal` (display name, city, plus address/PIN in prod), `#resetModal` (confirm reset/sign out), `#toast` (`bottom-24 md:bottom-6 right-6`, 2.6s auto-hide). |

---

## 3. Exact Tech Stack & Project Structure

### Tech Stack

- **Frontend:** Next.js 15+ (App Router, TypeScript) + Tailwind CSS v3/v4 (`darkMode: 'class'`)
- **Authentication:** Amazon Cognito via Amplify Gen 2 (`defineAuth`) — email/password sign-up & login, JWT identity (`sub`), row-level owner auth
- **API & Database:** AWS AppSync (GraphQL + real-time subscriptions) backed by Amazon DynamoDB via Amplify Gen 2 (`defineData`)
- **Compute:** AWS Lambda (Node.js 20 / TypeScript) via Amplify Gen 2 (`defineFunction`) — `santa-engine` for MRV backtracking draw & dropout chain repair
- **Hosting:** AWS Amplify Hosting (GitHub push → automatic CI/CD build & live HTTPS URL)
- **Local Development:** `npx ampx sandbox` (spins up real ephemeral Cognito, AppSync, DynamoDB, and Lambda in your AWS dev account with hot reload; optional LocalStack for offline Lambda unit-testing)

### Recommended Project Structure

```text
secret-santa-sorted/
├── amplify/
│   ├── auth/
│   │   └── resource.ts                 # Cognito email login + user attributes
│   ├── data/
│   │   └── resource.ts                 # AppSync/DynamoDB models + Zero-Peek auth rules
│   ├── functions/
│   │   └── santa-engine/
│   │       ├── resource.ts             # defineFunction({ name: 'santa-engine' })
│   │       ├── handler.ts              # AppSync mutation resolver (runDraw, repairDropout, updateGiftStatus)
│   │       ├── solver.ts               # Pure TypeScript MRV backtracking & chain-repair algorithms
│   │       └── solver.test.ts          # Vitest / Node unit tests for edge cases
│   └── backend.ts                      # Wires auth, data, and santa-engine IAM permissions
├── app/
│   ├── layout.tsx                      # Fraunces & Plus Jakarta Sans fonts, anti-FOUC theme script, paper-grain
│   ├── globals.css                     # Stationery stripe, sealPress, slideUp, dark mode surface overrides
│   ├── providers.tsx                   # Amplify.configure + Auth & Group context providers
│   ├── page.tsx                        # Main authenticated shell + Lobby/Create/Join gate
│   └── login/
│       └── page.tsx                    # Festive Cognito Sign-In / Sign-Up screen
├── components/
│   ├── layout/
│   │   ├── Header.tsx                  # Brand emblem, Snow toggle, Theme toggle, ProfileDropdown
│   │   ├── DesktopNav.tsx              # 5-tab bar with 16px inline SVGs & Q&A unread badge
│   │   ├── MobileBottomNav.tsx         # 5-column sticky bottom nav with active pill
│   │   └── AmbientCanvases.tsx         # SnowCanvas + ConfettiCanvas + Toast portal
│   ├── tabs/
│   │   ├── LobbyTab.tsx                # Hero banner, 4-Stat bar, Participants table, Exclusions, Chain Repair Demo
│   │   ├── WishlistTab.tsx             # Wishlist grid + ₹1,000 budget progress bars
│   │   ├── MatchRevealTab.tsx          # Locked notice, Wax-seal envelope, Revealed match, Masked address, Gift stepper
│   │   ├── QaTab.tsx                   # Outbound & Inbound anonymous threads + quick prompts
│   │   └── AwsArchitectureTab.tsx      # Architecture diagram + live Zero-Peek schema card
│   └── modals/
│       ├── WishlistModal.tsx
│       ├── InviteModal.tsx
│       ├── SettingsModal.tsx
│       └── ResetOrSignOutModal.tsx
├── lib/
│   ├── amplify-client.ts               # generateClient<Schema>() typed client
│   └── types.ts                        # Shared UI & status enums
├── guide.md
├── package.json
└── tailwind.config.ts
```

---

## 4. Complete Feature Matrix & Security Model

### MVP vs. Polish Breakdown & UI-to-Backend Mapping

| UI Element / Feature | Priority | Backend API / Amplify Operation | Notes |
| :--- | :--- | :--- | :--- |
| Email Sign Up / Sign In | **MVP** | Cognito `signUp` / `signIn` / `getCurrentUser` | JWT `sub` becomes `userId` |
| Create / Join Group (`SANTA-2026-IN`) | **MVP** | `client.models.Group.create` / `Group.list({ filter: { inviteCode } })` + `Member.create` | Generates 1-click WhatsApp invite code |
| Lobby 4-Stat Bar & Participants Table | **MVP** | `client.models.Member.observeQuery({ filter: { groupId } })` | Shows `Assigned · Hidden` once `Group.status === 'DRAWN'` |
| Exclusion Rules (`A × B`) | **MVP** | `client.models.Exclusion.create` / `.delete` | Host-only mutations |
| `Run Secret Santa Draw` | **MVP** | `client.mutations.runDraw({ groupId })` → `santa-engine` Lambda | Validates host, runs MRV solver, writes `Assignment` rows |
| `My Wishlist` CRUD + `₹1,000` bar | **MVP** | `client.models.WishlistItem.create` / `.delete` / `.list` | Owner-scoped write; readable by group members |
| `Blind Match Reveal` (Wax Seal + Card) | **MVP** | `client.models.Assignment.list({ filter: { groupId } })` | Zero-Peek rule returns **only** caller's 1 row |
| Privacy-Masked Address Toggle | **MVP** | `Member.maskedAddress` vs `Member.fullAddress` | Only revealed in UI on click; fetched only for matched receiver |
| Optimistic Gift Status Stepper | **MVP** | `client.mutations.updateGiftStatus({ assignmentId, giftStatus })` | Optimistic UI update + Lambda/owner check |
| Anonymous Q&A (Outbound & Inbound) | **MVP** | `client.models.QaMessage.create` / `.observeQuery` | Direction tagged (`GIVER_TO_RECEIVER` / `RECEIVER_TO_GIVER`), sender identity stripped |
| Zero-Leak Late Dropout Repair | **MVP** | `client.mutations.repairDropout({ groupId, droppedMemberId })` | Splices `A → B → C` to `A → C` without touching others |
| Snowfall / Dark Mode / Confetti / Grain | **Polish** | Client-side (`localStorage.sss_theme` + `<canvas>`) | Matches prototype 1:1 |
| Interactive Chain Repair Demo Widget | **Polish** | Local animation on Lobby + real `repairDropout` trigger for host | Great for live hackathon demo |
| Profile & Settings Modal | **Polish** | `client.models.Member.update({ id, displayName, city, fullAddress })` | Updates avatar initials & city immediately |

### Complete DynamoDB Schema & Zero-Peek Auth Rules (`amplify/data/resource.ts`)

Notice how `Assignment` uses `allow.ownerDefinedIn('giverUserId').to(['read'])`. Even the group host **cannot** read another user's `Assignment` row via GraphQL, AppSync, or DynamoDB queries from the client—and cannot mutate `receiverMemberId`.

```ts
import { type ClientSchema, a, defineData } from '@aws-amplify/backend';
import { santaEngine } from '../functions/santa-engine/resource';

const schema = a.schema({
  Group: a.model({
    name: a.string().required(),
    inviteCode: a.string().required(),
    budgetInr: a.integer().default(1000),
    exchangeDate: a.string().default('2026-12-24'),
    hostUserId: a.string().required(),
    status: a.enum(['OPEN', 'DRAWN', 'COMPLETED']),
    members: a.hasMany('Member', 'groupId'),
    exclusions: a.hasMany('Exclusion', 'groupId'),
    assignments: a.hasMany('Assignment', 'groupId'),
    qaMessages: a.hasMany('QaMessage', 'groupId'),
  }).authorization((allow) => [
    allow.authenticated().to(['read', 'create']),
    allow.ownerDefinedIn('hostUserId').to(['update', 'delete']),
  ]),

  Member: a.model({
    groupId: a.id().required(),
    group: a.belongsTo('Group', 'groupId'),
    userId: a.string().required(),
    displayName: a.string().required(),
    email: a.string().required(),
    city: a.string().required(),
    pinCode: a.string(),
    fullAddress: a.string(),
    role: a.enum(['HOST', 'MEMBER']),
    isActive: a.boolean().default(true),
    wishlistItems: a.hasMany('WishlistItem', 'memberId'),
  }).authorization((allow) => [
    allow.authenticated().to(['read']),
    allow.ownerDefinedIn('userId').to(['create', 'update', 'delete']),
  ]),

  WishlistItem: a.model({
    groupId: a.id().required(),
    memberId: a.id().required(),
    member: a.belongsTo('Member', 'memberId'),
    userId: a.string().required(),
    title: a.string().required(),
    priceInr: a.integer().required(),
    note: a.string(),
  }).authorization((allow) => [
    allow.authenticated().to(['read']),
    allow.ownerDefinedIn('userId').to(['create', 'update', 'delete']),
  ]),

  Exclusion: a.model({
    groupId: a.id().required(),
    group: a.belongsTo('Group', 'groupId'),
    fromMemberId: a.id().required(),
    toMemberId: a.id().required(),
    hostUserId: a.string().required(),
  }).authorization((allow) => [
    allow.authenticated().to(['read']),
    allow.ownerDefinedIn('hostUserId').to(['create', 'delete']),
  ]),

  Assignment: a.model({
    groupId: a.id().required(),
    group: a.belongsTo('Group', 'groupId'),
    giverUserId: a.string().required(),     // Cognito sub of the Secret Santa
    giverMemberId: a.id().required(),
    receiverMemberId: a.id().required(),
    giftStatus: a.enum(['PENDING', 'ORDERED', 'SHIPPED', 'DELIVERED']),
    revealedAt: a.datetime(),
    updatedAtLabel: a.string(),
  }).authorization((allow) => [
    // ZERO-PEEK RULE: Only the giver can read their own row.
    // Writes happen exclusively through the santa-engine Lambda IAM role.
    allow.ownerDefinedIn('giverUserId').to(['read']),
  ]),

  QaMessage: a.model({
    groupId: a.id().required(),
    group: a.belongsTo('Group', 'groupId'),
    assignmentId: a.id().required(),
    senderRole: a.enum(['SANTA', 'RECIPIENT']),
    visibleToUserId: a.string().required(), // Recipient's userId or Santa's userId
    authorUserId: a.string().required(),
    body: a.string().required(),
  }).authorization((allow) => [
    allow.ownerDefinedIn('visibleToUserId').to(['read']),
    allow.ownerDefinedIn('authorUserId').to(['read', 'create']),
  ]),

  // Custom Lambda-backed Mutations
  runDraw: a.mutation()
    .arguments({ groupId: a.id().required() })
    .returns(a.json())
    .authorization((allow) => [allow.authenticated()])
    .handler(a.handler.function(santaEngine)),

  repairDropout: a.mutation()
    .arguments({
      groupId: a.id().required(),
      droppedMemberId: a.id().required(),
    })
    .returns(a.json())
    .authorization((allow) => [allow.authenticated()])
    .handler(a.handler.function(santaEngine)),

  updateGiftStatus: a.mutation()
    .arguments({
      assignmentId: a.id().required(),
      giftStatus: a.enum(['PENDING', 'ORDERED', 'SHIPPED', 'DELIVERED']),
      markRevealed: a.boolean(),
    })
    .returns(a.ref('Assignment'))
    .authorization((allow) => [allow.authenticated()])
    .handler(a.handler.function(santaEngine)),
}).authorization((allow) => [
  // Grant santa-engine Lambda privileged backend access to write Assignments
  allow.resource(santaEngine),
]);

export type Schema = ClientSchema<typeof schema>;

export const data = defineData({
  schema,
  authorizationModes: {
    defaultAuthorizationMode: 'userPool',
  },
});
```

> **Why custom mutations for `Assignment`?**  
> Putting `allow.ownerDefinedIn('giverUserId').to(['read'])` with **no** client `update` permission guarantees a malicious client can never tamper with `receiverMemberId`, while `updateGiftStatus` validates `event.identity.sub === assignment.giverUserId` inside Lambda before updating `giftStatus` or `revealedAt`.

---

### Core Lambda Algorithms (`santa-engine`)

#### Algorithm 1: Constrained Draw (Randomized MRV Backtracking)

1. Build candidate list `candidates[u]` for every active member `u`: all active members `v` where `v !== u` and `(u, v)` is not in `exclusions` (treat exclusions symmetrically or directed based on UI; the prototype displays `A × B`, so treat `A × B` as bidirectional exclusion unless specified).
2. Quick feasibility check: if any member has `candidates[u].length === 0`, immediately throw `IMPOSSIBLE_EXCLUSIONS` with the member's name.
3. **MRV (Minimum Remaining Values) heuristic:** At each recursion depth, pick the unassigned giver `u` with the **fewest** remaining valid unassigned receivers.
4. Shuffle `u`'s available candidates with Fisher–Yates to guarantee uniform randomness across valid derangements.
5. Assign `u -> v`, recurse, and backtrack if a dead end is reached.
6. Return `{ ok: true, count }` and persist all `Assignment` items via DynamoDB batch/transactional write without returning the map to the caller!

```ts
// amplify/functions/santa-engine/solver.ts
export interface ExclusionEdge {
  fromMemberId: string;
  toMemberId: string;
}

export interface AssignmentPair {
  giverMemberId: string;
  receiverMemberId: string;
}

function shuffle<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export function solveConstrainedDraw(
  memberIds: string[],
  exclusions: ExclusionEdge[],
  bidirectional = true
): AssignmentPair[] {
  if (memberIds.length < 2) {
    throw new Error('NEED_AT_LEAST_TWO_MEMBERS');
  }

  const blocked = new Set<string>();
  for (const ex of exclusions) {
    blocked.add(`${ex.fromMemberId}->${ex.toMemberId}`);
    if (bidirectional) blocked.add(`${ex.toMemberId}->${ex.fromMemberId}`);
  }

  const allowed = new Map<string, string[]>();
  for (const g of memberIds) {
    const opts = memberIds.filter((r) => r !== g && !blocked.has(`${g}->${r}`));
    if (opts.length === 0) {
      throw new Error(`IMPOSSIBLE_EXCLUSIONS: No valid match available for ${g}`);
    }
    allowed.set(g, opts);
  }

  const assigned = new Map<string, string>();
  const usedReceivers = new Set<string>();

  function backtrack(): boolean {
    if (assigned.size === memberIds.length) return true;

    // MRV: choose unassigned giver with fewest remaining valid receivers
    let bestGiver: string | null = null;
    let bestOptions: string[] = [];

    for (const g of memberIds) {
      if (assigned.has(g)) continue;
      const remaining = (allowed.get(g) ?? []).filter((r) => !usedReceivers.has(r));
      if (remaining.length === 0) return false; // Forward-checking prune
      if (bestGiver === null || remaining.length < bestOptions.length) {
        bestGiver = g;
        bestOptions = remaining;
      }
    }

    if (!bestGiver) return false;

    for (const receiver of shuffle(bestOptions)) {
      assigned.set(bestGiver, receiver);
      usedReceivers.add(receiver);
      if (backtrack()) return true;
      usedReceivers.delete(receiver);
      assigned.delete(bestGiver);
    }
    return false;
  }

  if (!backtrack()) {
    throw new Error('IMPOSSIBLE_EXCLUSIONS: Constraint graph has no valid Secret Santa matching.');
  }

  return Array.from(assigned.entries()).map(([giverMemberId, receiverMemberId]) => ({
    giverMemberId,
    receiverMemberId,
  }));
}
```

#### Algorithm 2: Zero-Leak Late Dropout Repair

Suppose member `B` drops out. Find the incoming assignment `A → B` and outgoing assignment `B → C`:

1. **Case 1 (Direct Splice):** If `A !== C` and `(A, C)` is **not** excluded, splice directly:
   - Delete `B`'s assignment (`B → C`).
   - Update `A`'s assignment from `B` to `C` (reset `giftStatus` to `PENDING`).
   - **Affected givers:** `[A]` only (1 person).
2. **Case 2 (Single Local Swap):** If `A === C` (2-cycle `A ↔ B`) or `(A, C)` is excluded, find one other active giver `X` (`X ∉ {A, B}`) with `X → D` such that:
   - `(A, D)` is valid (`A !== D` and not excluded), AND
   - `(X, C)` is valid (`X !== C` and not excluded).
   - Update `A → D` and `X → C`, delete `B → C`.
   - **Affected givers:** `[A, X]` only (at most 2 people; everyone else's match remains untouched).
3. **Case 3 (Fallback):** Only if neither direct splice nor a 2-edge swap exists (rare dense exclusion graph), throw `REPAIR_REQUIRES_REDRAW` so the host is explicitly informed.

```ts
export function repairDropoutChain(
  assignments: AssignmentPair[],
  droppedMemberId: string,
  exclusions: ExclusionEdge[],
  bidirectional = true
): {
  updated: AssignmentPair[];
  removedGiver: string;
  affectedGivers: string[];
} {
  const blocked = new Set<string>();
  for (const ex of exclusions) {
    blocked.add(`${ex.fromMemberId}->${ex.toMemberId}`);
    if (bidirectional) blocked.add(`${ex.toMemberId}->${ex.fromMemberId}`);
  }
  const isAllowed = (g: string, r: string) => g !== r && !blocked.has(`${g}->${r}`);

  const incoming = assignments.find((a) => a.receiverMemberId === droppedMemberId);
  const outgoing = assignments.find((a) => a.giverMemberId === droppedMemberId);

  if (!incoming || !outgoing) {
    throw new Error('DROPPED_MEMBER_NOT_IN_DRAW');
  }

  const A = incoming.giverMemberId;
  const C = outgoing.receiverMemberId;

  // Case 1: Direct splice A -> C
  if (isAllowed(A, C)) {
    return {
      updated: [{ giverMemberId: A, receiverMemberId: C }],
      removedGiver: droppedMemberId,
      affectedGivers: [A],
    };
  }

  // Case 2: Local swap with a single giver X -> D
  for (const candidate of assignments) {
    const X = candidate.giverMemberId;
    const D = candidate.receiverMemberId;
    if (X === A || X === droppedMemberId) continue;

    if (isAllowed(A, D) && isAllowed(X, C)) {
      return {
        updated: [
          { giverMemberId: A, receiverMemberId: D },
          { giverMemberId: X, receiverMemberId: C },
        ],
        removedGiver: droppedMemberId,
        affectedGivers: [A, X],
      };
    }
  }

  throw new Error('REPAIR_REQUIRES_REDRAW: No single-swap repair satisfies exclusions.');
}
```

---

## 5. Stage-by-Stage Build Roadmap (From Scratch to Deployment)

### Stage 1: Project Setup & Design Tokens

- [ ] **Step 1: Scaffold Next.js (App Router, TypeScript, Tailwind CSS)**
  ```bash
  npx create-next-app@latest secret-santa-sorted --typescript --tailwind --eslint --app --no-src-dir --import-alias "@/*"
  cd secret-santa-sorted
  ```
- [ ] **Step 2: Install dependencies (`aws-amplify`, `@aws-amplify/backend`, `vitest`)**
  ```bash
  npm install aws-amplify @aws-amplify/ui-react
  npm install --save-dev @aws-amplify/backend @aws-amplify/backend-cli tsx vitest
  ```
- [ ] **Step 3: Configure `tailwind.config.ts` with exact prototype tokens**
  ```ts
  import type { Config } from 'tailwindcss';

  const config: Config = {
    darkMode: 'class',
    content: ['./app/**/*.{ts,tsx}', './components/**/*.{ts,tsx}'],
    theme: {
      extend: {
        colors: {
          parchment: '#F8FAFC',
          ink: '#1A2420',
          stoneMuted: '#5B6762',
          warmBorder: '#DCE5E1',
          crimson: '#B22222',
          crimsonHover: '#8F1B1B',
          crimsonSoft: '#FDF2F2',
          pine: '#1E5631',
          pineHover: '#164024',
          pineSoft: '#EDF5F0',
          gold: '#C49A45',
          goldSoft: '#FBF6EA',
        },
        fontFamily: {
          serif: ['var(--font-fraunces)', 'Georgia', 'serif'],
          sans: ['var(--font-jakarta)', 'Inter', 'system-ui', 'sans-serif'],
        },
      },
    },
    plugins: [],
  };
  export default config;
  ```
- [ ] **Step 4: Load `Fraunces` & `Plus Jakarta Sans` + anti-FOUC dark mode script in `app/layout.tsx`**
  - Use `next/font/google` for `Fraunces` (`weight: ['500', '600', '700']`, `variable: '--font-fraunces'`) and `Plus_Jakarta_Sans` (`weight: ['400', '500', '600', '700']`, `variable: '--font-jakarta'`).
  - Include the inline `localStorage.getItem('sss_theme')` check on `<html>` and `<div className="paper-grain" aria-hidden="true" />`.
- [ ] **Step 5: Port all custom CSS into `app/globals.css`**
  - Copy `.paper-grain`, dark mode overrides (`#0F1713`, `#16221C`, `#25362E`, `#F2F5F3`, `#9FB0A8`, `#F07B7B`, `#6EE79E`, `#E8C574`, `#2D4238`), `.tab-btn`, `.mobile-tab-btn`, `.stationery-stripe`, `@keyframes sealPress`, and `@keyframes slideUp` verbatim from `secret_santa_sorted_app.html`.
- [ ] **Verification:** Run `npm run dev` and confirm `Fraunces` + `Plus Jakarta Sans` render, `document.documentElement.classList.toggle('dark')` switches to Midnight Winter `#0F1713`, and `.stationery-stripe` renders crisp diagonal bands.

---

### Stage 2: AWS Amplify Gen 2 Backend Setup

- [ ] **Step 6: Initialize Amplify Gen 2 directory**
  ```bash
  npm create amplify@latest -- --yes
  ```
- [ ] **Step 7: Configure Cognito Auth (`amplify/auth/resource.ts`)**
  ```ts
  import { defineAuth } from '@aws-amplify/backend';

  export const auth = defineAuth({
    loginWith: {
      email: true,
    },
    userAttributes: {
      givenName: { required: false, mutable: true },
    },
  });
  ```
- [ ] **Step 8: Create `amplify/functions/santa-engine/resource.ts`**
  ```ts
  import { defineFunction } from '@aws-amplify/backend';

  export const santaEngine = defineFunction({
    name: 'santa-engine',
    entry: './handler.ts',
    timeoutSeconds: 15,
  });
  ```
- [ ] **Step 9: Write `amplify/data/resource.ts` with the complete schema from Section 4**
- [ ] **Step 10: Register resources in `amplify/backend.ts`**
  ```ts
  import { defineBackend } from '@aws-amplify/backend';
  import { auth } from './auth/resource';
  import { data } from './data/resource';
  import { santaEngine } from './functions/santa-engine/resource';

  defineBackend({
    auth,
    data,
    santaEngine,
  });
  ```
- [ ] **Step 11: Boot the cloud sandbox**
  ```bash
  npx ampx sandbox
  ```
  *(Leave this terminal running during development; it generates `amplify_outputs.json` automatically.)*
- [ ] **Verification:** Confirm `amplify_outputs.json` exists in the project root with `auth`, `data.url`, and `model_introspection` containing `Assignment`, `Group`, `Member`, `WishlistItem`, `Exclusion`, and `QaMessage`.

---

### Stage 3: Core Lambda Engine (`santa-engine`)

- [ ] **Step 12: Add `amplify/functions/santa-engine/solver.ts`** with `solveConstrainedDraw` and `repairDropoutChain` from Section 4.
- [ ] **Step 13: Write unit tests in `amplify/functions/santa-engine/solver.test.ts`**
  - Test 6-city group with 2 exclusions (`u1 × u3`, `u2 × u4`): verify `6` assignments, no self-matches, no excluded pairs, every member gives once and receives once.
  - Test impossible exclusions (e.g., 3 members where `A` excludes both `B` and `C`): assert `IMPOSSIBLE_EXCLUSIONS` error is thrown cleanly.
  - Test direct dropout repair (`A → B → C`): verify only `A` is in `affectedGivers` and `A → C`.
  - Test swap dropout repair (`A → B → C` where `(A, C)` is excluded): verify `affectedGivers.length === 2` and all remaining givers keep their exact original matches.
- [ ] **Step 14: Run solver tests**
  ```bash
  npx vitest run amplify/functions/santa-engine/solver.test.ts
  ```
- [ ] **Step 15: Implement `amplify/functions/santa-engine/handler.ts`**
  - Inspect `event.info.fieldName` (`runDraw`, `repairDropout`, `updateGiftStatus`).
  - Use `generateClient<Schema>()` configured via `@aws-amplify/backend/function/runtime` (`env.AMPLIFY_DATA_GRAPHQL_ENDPOINT` + IAM signing) to read `Group`, `Member`, `Exclusion`, and `Assignment` records.
  - On `runDraw`: verify `identity.sub === group.hostUserId`, check `memberIds.length >= 2`, invoke `solveConstrainedDraw`, write `Assignment` rows with `giftStatus: 'PENDING'`, and set `Group.status = 'DRAWN'`. **Never return the assignment pairs in the response** — return `{ ok: true, assignedCount }`.
  - On `repairDropout`: verify `identity.sub === group.hostUserId`, mark dropped `Member.isActive = false`, run `repairDropoutChain`, update only the 1–2 affected `Assignment` rows and delete the dropped member's row. Return `{ ok: true, affectedCount: affectedGivers.length }` (never return who got whom!).
  - On `updateGiftStatus`: verify `identity.sub === assignment.giverUserId`, update `giftStatus` and optional `revealedAt`.
- [ ] **Verification:** Check `npx ampx sandbox` logs to ensure `santa-engine` bundles and deploys cleanly with zero TypeScript errors.

---

### Stage 4: Porting the UI Prototype to Modular Components

Break `secret_santa_sorted_app.html` into modular React components while keeping every Tailwind class, icon, modal, and animation intact:

- [ ] **Step 16: Create `components/layout/AmbientCanvases.tsx`**
  - Mount `<canvas id="snowCanvas" />`, `<canvas id="confettiCanvas" />`, and `<div id="toast" />`.
  - Export an `AmbientContext` (`snowEnabled`, `toggleSnow`, `fireConfetti`, `showToast`).
- [ ] **Step 17: Create `components/layout/Header.tsx`, `DesktopNav.tsx`, and `MobileBottomNav.tsx`**
  - Preserve the exact `h-16` sticky header, `SnowToggle` + `ThemeToggle` + `ProfileDropdown`, desktop 5-tab bar with `16px` `1.75px`-stroke SVGs + `#qaBadgeDesktop`, and mobile `grid-cols-5` bottom bar.
- [ ] **Step 18: Create `components/tabs/LobbyTab.tsx`**
  - Festive hero banner (`December 24, 2026`, `Lobby Open`/`Draw Complete`, `SANTA-2026-IN` clipboard copy button, `+ Invite Friend` button).
  - 4-Stat bar (`Participants`, `Budget Cap ₹1,000`, `Exclusions`, `Draw Status`).
  - Participants table with `.stationery-stripe`, `Run Secret Santa Draw` / `Reset Draw` host buttons.
  - Exclusion Rules card + **Chain Repair Demo** (`Aarav → Rohan → Priya` interactive diagram + host-triggered real dropout option).
- [ ] **Step 19: Create `components/tabs/WishlistTab.tsx` & `WishlistModal.tsx`**
  - 3-column grid, delete `×`, Smart `₹1,000` budget progress bar (`Within budget` in `pine` vs `Over ₹1,000 cap` in `crimson`).
- [ ] **Step 20: Create `components/tabs/MatchRevealTab.tsx`**
  - Locked view → Sealed envelope (`Cognito Zero-Peek Protected`, `#waxSealBtn` with `seal-breaking` + `fireConfetti()`) → `revealedMatchCard` with `animate-slide-up`, Privacy-Masked Address toggle, Optimistic 4-step Gift Status Stepper (`Pending` → `Ordered` → `Shipped` → `Delivered`), and Recipient Wishlist.
- [ ] **Step 21: Create `components/tabs/QaTab.tsx` & `AwsArchitectureTab.tsx`**
  - 2-column Q&A (`Ask Your Recipient` with quick-prompt chips + `From Your Secret Santa`) and 4-card AWS Architecture overview + `#0F1713` schema code block.
- [ ] **Step 22: Create `components/modals/*`**
  - Port `InviteModal`, `SettingsModal`, and `ResetOrSignOutModal`.
- [ ] **Verification:** Run `npm run dev` and visually diff all 5 tabs, light + Midnight Winter dark mode, mobile `375px` bottom nav, wax seal animation, and modals against `secret_santa_sorted_app.html`.

---

### Stage 5: Wiring Frontend to Live AWS Backend

- [ ] **Step 23: Configure Amplify in `app/providers.tsx`**
  ```ts
  'use client';
  import { Amplify } from 'aws-amplify';
  import outputs from '@/amplify_outputs.json';

  Amplify.configure(outputs, { ssr: true });
  ```
- [ ] **Step 24: Create `app/login/page.tsx`**
  - Style a festive Cognito Auth card (`.stationery-stripe`, `Fraunces` heading, `crimson` submit button) using `signIn`, `signUp`, `confirmSignUp`, and `fetchAuthSession`.
- [ ] **Step 25: Add Group Onboarding Gate in `app/page.tsx`**
  - If the authenticated user has no `Member` record yet, show a clean 2-option card: **Create Exchange Group** (generates `SANTA-2026-XX`) or **Join with Invite Code** (`SANTA-2026-IN`) collecting `displayName`, `city`, `pinCode`, and `fullAddress`.
- [ ] **Step 26: Replace mock `state` with live AppSync subscriptions & mutations (`lib/amplify-client.ts`)**
  - `LobbyTab`: subscribe to `Member`, `Exclusion`, and `Group` changes via `observeQuery`. Wire `Run Secret Santa Draw` to `client.mutations.runDraw({ groupId })` with loading state and impossible-exclusion toast handling.
  - `WishlistTab`: wire `+ Add Wishlist Item` and `×` delete to `client.models.WishlistItem.create` / `.delete`.
  - `MatchRevealTab`: query `client.models.Assignment.list({ filter: { groupId: { eq: groupId } } })` — AppSync returns **only** the caller's single row. Fetch matched receiver's `Member` + `WishlistItem`s. Wire wax seal click and stepper clicks to optimistic state + `client.mutations.updateGiftStatus(...)`.
  - `QaTab`: query/subscribe `QaMessage`, derive `visibleToUserId` from the assignment's `receiverMemberId`'s `userId` (when asking) or `giverUserId` (when replying from `From Your Secret Santa` card).
- [ ] **Verification:** Create a group as User A, join via invite code as User B and User C, add wishlists, run draw as User A, and verify live updates propagate across browser tabs.

---

### Stage 6: Testing, Security Audit & AWS Amplify Deployment

- [ ] **Step 27: Zero-Peek Security Audit (Multi-Browser Incognito Test)**
  1. Sign in as **Host (User A)** in Chrome normal window and **Member (User B)** in Chrome Incognito.
  2. Open DevTools → **Network** tab on **Host (User A)**.
  3. Trigger `Run Secret Santa Draw`, then navigate to `Blind Match Reveal`.
  4. Inspect the AppSync GraphQL `listAssignments` response: verify **only 1 item** (`giverUserId === User A's sub`) is returned.
  5. Manually run a raw GraphQL `listAssignments` query without filters in DevTools/AppSync console as User A: verify DynamoDB/AppSync owner filter still returns **only** User A's own assignment—never User B's or User C's.
- [ ] **Step 28: Late Dropout Verification**
  - Trigger `repairDropout` for User C (`A → C → B`). Confirm User A's match updates seamlessly to `B`, while unrelated members (`D`, `E`, `F`) keep their exact previous recipients.
- [ ] **Step 29: Production Build Check**
  ```bash
  npm run build
  ```
- [ ] **Step 30: Push to GitHub & Deploy on AWS Amplify Hosting**
  1. Commit and push to your GitHub repository (`git push origin main`).
  2. Open **AWS Console → AWS Amplify → Create new app → Host web app → GitHub**.
  3. Select the repository & `main` branch. Amplify Gen 2 auto-detects `amplify.yml` (`ampx pipeline-deploy` + `next build`).
  4. Wait for Provision → Build → Deploy to turn green and open the live `https://main.<app-id>.amplifyapp.com` URL.
- [ ] **Verification:** Test the live Amplify HTTPS URL on both desktop and mobile (`375px` viewport) with snowfall, dark mode, sign-up, draw, and wax-seal reveal.

---

### Stage 7: Winter Hacks Submission & Demo Video Checklist

#### Pre-Demo Seed Checklist

- [ ] **Step 31: Seed the 6-city demo group & test browsers**
  - Seed 6 realistic participants across India (`New Delhi`, `Bengaluru`, `Mumbai`, `Kolkata`, `Pune`, `Chennai`) with `₹1,000` budget cap and `December 24, 2026` exchange date.
  - Pre-populate 2–3 wishlist items per member (include one `> ₹1,000` item like `Specialty Filter Coffee Trio · ₹1,150` to showcase the crimson budget alert).
  - Add 2 exclusion pairs (`Aarav × Rohan`, `Priya × Ananya`).
  - Prepare 2 browser profiles side-by-side (Host in normal window, Member in Incognito) for the Zero-Peek Network tab proof.

#### `<3`-Minute Demo Video Script & Timestamps

- [ ] **Step 32: Record and upload the `<3`-minute demo video**

| Timestamp | Visual on Screen | Narration Talking Points |
| :--- | :--- | :--- |
| **0:00 – 0:25** | Hero Banner + Lobby (Light & Midnight Winter Dark Mode toggle) | Introduce **Secret Santa, Sorted** for WeMakeDevs Winter Hacks: built for multi-city Indian friend groups (`₹1,000` cap, WhatsApp invite code `SANTA-2026-IN`) with two guarantees—**Zero-Peek Privacy** and **Zero-Leak Dropout Recovery**. |
| **0:25 – 0:55** | Add Wishlist Item + Exclusion Rules + `Run Secret Santa Draw` | Show smart `₹1,000` budget meter, add an off-limits pair, and click **Run Secret Santa Draw** powered by our `santa-engine` AWS Lambda (MRV backtracking). |
| **0:55 – 1:35** | **DevTools Network Tab Proof** + Blind Match Reveal Wax Seal | Show the live AppSync `listAssignments` payload as the Host—proving even the host only receives their own 1 row (`allow.ownerDefinedIn('giverUserId').to(['read'])`). Tap the crimson wax seal for confetti + slide-up reveal, toggle **Privacy-Masked Address**, and advance the **Gift Status Stepper**. |
| **1:35 – 2:10** | Anonymous Q&A + Chain Repair (`Simulate Late Dropout`) | Send an anonymous quick-prompt (`Coffee or tea?`) and trigger **Late Dropout Repair** (`Aarav → Rohan → Priya` becomes `Aarav → Priya`)—only Aarav updates; zero leaks, zero full-group reset. |
| **2:10 – 2:45** | AWS Architecture Tab + Mobile View + Closing | Highlight Cognito + AppSync + DynamoDB + Lambda on AWS Amplify Gen 2, flash the responsive mobile bottom nav, and share the live HTTPS link. |

#### Final GitHub README & Submission Checklist

- [ ] **Step 33: Finalize `README.md`, verify no secrets are leaked, and submit**
  - Include live AWS Amplify Hosting HTTPS URL at the top of `README.md`.
  - Embed the `<3`-minute demo video link (YouTube / Loom) and screenshots of Light Mode, Midnight Winter Dark Mode, and Blind Match Reveal.
  - Document the Zero-Peek Amplify Gen 2 authorization rule and MRV + Chain Repair Lambda design.
  - Verify no `.env` secrets or `amplify_outputs.json` private keys are exposed (keep only safe public client config if needed, or let Amplify Hosting generate `amplify_outputs.json` during CI build).
  - Submit project before **Sunday, December 20, 2026, 11:59 PM IST**.
