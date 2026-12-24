# CloudDesk Frontend: Build Spec

This file guides building the CloudDesk web client. Read it fully before writing code. Place it at `frontend/CLAUDE.md`.

## 1. Context

CloudDesk is a support ticketing system. The backend is already deployed (including the requester email, admin get-by-id, `allowedTransitions` and validation additions described in section 3) and must not gain further features, except where a feature was explicitly approved and is listed here: `POST /api/tickets/{id}/close` (requester closes their own ticket). The backend:

- ASP.NET Core Web API (.NET 10) on AWS Lambda behind an API Gateway HTTP API
- Cognito user pool (email as username), JWT authorizer on every route, `admin` group for admins
- DynamoDB storage, CORS already allows `http://localhost:5173`

**Source of truth for data shapes:** read the DTOs, the `TicketStatus` enum and the status transition rules in `backend/CloudDesk.Api` before building any screen. Use the exact field names and enum values found there. Never invent fields the API does not return.

## 2. Stack

- React 18 + Vite + TypeScript (strict)
- Tailwind CSS (light theme only, no dark mode)
- React Router v6 (data routers not required)
- TanStack Query for all server state (caching, loading, refetch, mutations)
- aws-amplify v6, Auth category only (`aws-amplify/auth`)
- react-hook-form + zod for forms
- Radix UI primitives (Dialog, DropdownMenu, Select, Tooltip) styled by hand, no prebuilt themed component kit
- lucide-react icons
- sonner for toasts
- motion (Framer Motion) for modal, drawer and list animations

Environment variables (`.env.local`, with a committed `.env.example`):
```
VITE_API_URL=
VITE_AWS_REGION=eu-west-1
VITE_COGNITO_USER_POOL_ID=
VITE_COGNITO_CLIENT_ID=
```

## 3. API Contract

All requests send `Authorization: Bearer <idToken>`, taken from `(await fetchAuthSession()).tokens?.idToken?.toString()`. The **ID token** is used (not the access token) because it carries the user's `email` claim, which the backend stores on tickets. Amplify refreshes it automatically.

Errors come back as ProblemDetails JSON (`title`, `status`, `detail`). Validation failures (400) also include an `errors` object keyed by field name (`Title`, `Description`); map these to inline field errors in forms.

| Method | Path | Who | Notes |
|---|---|---|---|
| GET | `/api/me` | any | `{ userId, email, groups, isAdmin }` |
| POST | `/api/tickets` | any | create ticket |
| GET | `/api/tickets` | any | current user's tickets |
| GET | `/api/tickets/{id}` | owner | 404 if missing or not owned |
| POST | `/api/tickets/{id}/close` | owner | closes the ticket; only while Open or Resolved (409 otherwise); 404 if missing or not owned |
| GET | `/api/admin/tickets/{id}` | admin | any user's ticket, 404 if missing |
| GET | `/api/admin/tickets?status=&limit=&nextToken=` | admin | token pagination |
| PATCH | `/api/admin/tickets/{id}/status` | admin | body `{ "status": "..." }`, 409 on invalid transition |

**Ticket shape** (confirm against the backend DTOs; the DTOs win if they differ):
```json
{
  "id": "guid",
  "title": "string (1 to 120 chars)",
  "description": "string (1 to 5000 chars)",
  "status": "enum string",
  "createdAt": "ISO 8601 UTC",
  "updatedAt": "ISO 8601 UTC",
  "createdByEmail": "string or null (null for tickets created before this field existed; show nothing, not 'Unknown')",
  "allowedTransitions": ["statuses this ticket can move to now"],
  "requesterCanClose": "boolean: whether the ticket's creator may close it now (Open or Resolved)",
  "history": [
    { "fromStatus": "enum or null", "toStatus": "enum", "changedAt": "ISO 8601 UTC", "changedByEmail": "string or null" }
  ]
}
```
List endpoints return the same shape (history may be omitted there; check the DTOs). Admin tickets list the same fields, so the requester email is available in the table.

Status codes to handle: 400 (show `detail`), 401 (session expired: sign out, redirect to login with a toast), 403 (redirect to My Tickets), 404 (in-place not-found state), 409 (toast with `detail`, revert optimistic change), 5xx and network errors (toast with retry).

Build one `apiClient` wrapper that attaches the token, parses ProblemDetails into a typed `ApiError`, and is the only place `fetch` is called.

## 4. Auth (Amplify, custom forms)

Infrastructure prerequisites (in `infrastructure/template.yaml`):
- App client: no client secret, `ALLOW_USER_SRP_AUTH` and `ALLOW_REFRESH_TOKEN_AUTH` enabled
- Self sign-up enabled with email auto-verification (`AdminCreateUserConfig.AllowAdminCreateUserOnly: false`, `AutoVerifiedAttributes: [email]`)

Screens, all on one centered card layout with the same width:
1. **Sign in**: email, password (show/hide toggle), "Forgot password?" link, link to sign up
2. **Sign up**: email, password with live requirement checklist matching the pool's policy, confirm password
3. **Verify email**: 6-digit code input (auto-advance boxes, paste support), resend code with a 30s cooldown
4. **Forgot password**: email, then code + new password
5. **Set new password**: handle `CONFIRM_SIGN_IN_WITH_NEW_PASSWORD_REQUIRED` for admin-created users

Rules:
- Inline field errors on blur and submit, never only a toast for form errors
- Map Cognito errors to human messages (`NotAuthorizedException` to "Incorrect email or password", `UsernameExistsException`, `CodeMismatchException`, `LimitExceededException`)
- Submit buttons show a spinner and disable while pending; Enter submits
- After sign in, call `/api/me` once and cache it; `isAdmin` drives navigation
- Protected routes redirect to `/login` and return to the original URL after sign in
- Logged-in users visiting `/login` go to `/tickets`

## 5. Layout

Inspired by Jira and a clean modern helpdesk dashboard. Desktop first, fully usable down to 375px.

**Sidebar (left, 240px, collapsible to 64px icon rail, state remembered in localStorage):**
- Small wordmark at the top (the product name appears here and in the browser tab title only)
- Nav: "My tickets" for everyone; "All tickets" for admins only
- No fake or placeholder nav items. Only links that work.
- On mobile it becomes an off-canvas drawer opened from a menu button

**Top bar (right of sidebar, 56px):**
- Left: page breadcrumb or title area
- Right: primary "Create" button, then the avatar
- **Avatar**: circle with the user's initials (from the email local part), neutral background. Click opens a dropdown with the full email, an "Admin" label when relevant, a divider, and "Sign out". Closes on outside click and Escape. Sign out also appears at the bottom of the sidebar (red on hover). Both ask for confirmation first ("Sign out?"); an automatic sign-out after a 401 does not.

**Page header:** title (for example "My tickets"), one short muted subtitle at most, and page-level actions on the right.

## 6. Screens

### 6.1 My tickets (`/tickets`)
- Toolbar: client-side search by title (this list is loaded in full), status filter chips with counts (All, then one per status), sort by created or updated date
- Table on desktop: Key (short id, monospace, for example `#A1B2C3`), Title, Status lozenge, Created, Updated
- Card list on mobile with the same info
- A "…" row menu: admins get "Move to..." (the ticket's `allowedTransitions`); requesters get "Close ticket" on rows where `requesterCanClose` is true (same confirmation as 6.3), and no menu otherwise
- Row click opens the ticket detail panel (6.3). Rows have a clear hover background and pointer cursor; keyboard focus visible
- Empty states:
  - No tickets at all: simple line illustration or icon, "No tickets yet", one sentence, "Create ticket" button
  - Filters return nothing: "No tickets match these filters" with a "Clear filters" action

### 6.2 All tickets, admin (`/admin/tickets`)
- Status filter (Select) and page size (10, 20, 50)
- Table: Key, Title, Requester (`createdByEmail`, truncated with tooltip), Status, Created, Updated
- Pagination with **Previous / Next** buttons and a "Page N" label. Implement by keeping a stack of `nextToken` values so Previous works. No numbered pages and no total count (the API cannot provide them)
- Changing a filter resets to page 1
- Inline status change from the row's action menu ("Move to..."), showing only the statuses in the ticket's `allowedTransitions`
- Filter and page state live in the URL query string so refresh and back work

### 6.3 Ticket detail (`/tickets/:id`, `/admin/tickets/:id`)
Opens as a right-side slide-over panel (about 640px wide) over the list, like Jira's issue view from a board. The URL updates, so deep links and refresh work (direct visit renders the list underneath with the panel open). Escape or clicking the overlay closes it and returns to the list URL with filters intact. Full screen on mobile.

Two-column content:
- **Main:** key and copy-link button, title, description (preserve line breaks), then an **Activity** section showing the status history as a vertical timeline (status change, who if available, relative time with exact time in a tooltip), newest first. Show `changedByEmail` as the actor; skip the actor when null
- **Details sidebar:** Status (for admins a lozenge-style dropdown button listing only the ticket's `allowedTransitions`, disabled with a tooltip when the list is empty; for users a read-only lozenge, plus a "Close ticket" button when `requesterCanClose` is true, which asks "Close this ticket?" in a centred dialog before calling the close endpoint; admins get the status dropdown on their own tickets in My tickets too, instead of the Close button), Requester (admin view only), Created, Updated

Data source: the user route (`/tickets/:id`) calls `GET /api/tickets/{id}`; the admin route (`/admin/tickets/:id`) calls `GET /api/admin/tickets/{id}`, so admins can open tickets they do not own.

Status change (admin): optimistic update of the lozenge and list row, success toast "Moved to In progress", on 409 revert and show the error `detail`.

Not found or not owned: show an in-panel "Ticket not found" state with a "Back to tickets" button.

### 6.4 Create ticket (modal, not a page)
Like Jira's create dialog: centered modal (about 560px), opened from the top bar "Create" button, the empty-state button, and the keyboard shortcut `C` (ignored while typing in an input).

- Fields: Title (required, max 120 characters, counter appears near the limit), Description (required, max 5000 characters, auto-growing textarea). The zod schema mirrors these limits; server validation errors still map to inline field errors
- Autofocus Title. `Ctrl/Cmd + Enter` submits. Escape closes
- If the form has content, closing asks "Discard your draft?" first (it discards the unsaved draft; saved tickets are closed, never deleted)
- Footer: "Cancel" (secondary) and "Create" (primary, spinner while pending)
- On success: close, toast "Ticket #A1B2C3 created" with a "View" action that opens the detail panel, and the new ticket appears at the top of My tickets with a brief highlight

## 7. Visual Design

Goal: calm, dense, professional. It should look like a real product, not a template.

**Do not:**
- Use gradients, glassmorphism, glows, or decorative blobs
- Repeat the product name in headings, empty states or copy
- Add marketing copy, hero sections, stats nobody asked for, or explanatory paragraphs on working screens
- Use emojis in the UI
- Use more than one accent color

**Tokens:**
- Background: app canvas `#F7F8FA`, surfaces white, borders `#E5E7EB`
- Text: primary `#111827`, secondary `#6B7280`
- Accent (blue): `#2563EB` for primary buttons, active nav, focus rings, links
- Font: Inter, base 14px; page titles 20px semibold; table text 13 to 14px
- Radius: 6px controls, 8px cards and modals; subtle 1px borders over heavy shadows; modals and dropdowns get one soft shadow
- Spacing on a 4px scale; generous table row height (48px)

**Status lozenges** (subtle tinted background, darker text, small dot, rounded-full, same width rhythm):
- Open: blue-50 / blue-700
- In progress: amber-50 / amber-700
- Resolved: green-50 / green-700
- Closed: gray-100 / gray-600

Map these to the real enum values from the backend.

## 8. States and Feedback

- **Skeleton loaders** that match the real layout (table rows, detail panel, avatar) for first loads. Never a full-page spinner after the app shell has loaded
- Background refetches show no skeleton; use a small inline indicator if needed
- Buttons: hover, active (pressed), focus-visible ring, disabled, loading
- Toasts: bottom-right, auto-dismiss in 4s, success and error variants, actions where useful (View, Retry)
- Errors on list load: inline error block with "Try again", not a blank screen
- Relative dates ("2h ago") with full date in a tooltip; format dates as `11 Dec 2026, 14:05`

## 9. Motion

Short and purposeful, respecting `prefers-reduced-motion`:
- Modal: fade + scale from 0.98, 150ms
- Slide-over: slide from right, 200ms ease-out; overlay fade
- Dropdowns: fade + 4px translate, 120ms
- Newly created row: background highlight that fades over 1.5s
- Status lozenge change: quick crossfade
- No bouncing, no page transition animations, nothing over 250ms

## 10. Accessibility and UX Rules

- All interactive elements reachable by keyboard; Radix handles focus traps in dialogs
- Visible focus rings (`focus-visible`), color contrast at least WCAG AA
- Labels on every input, `aria-live` for toasts, meaningful button text
- Never rely on color alone for status (lozenge text always shown)
- Preserve list scroll position and filters when closing the detail panel
- Document titles per page, for example "My tickets"

## 11. User Flows

1. **New user:** Sign up, verify email code, auto sign in, land on My tickets empty state, Create ticket, see it in the list
2. **Returning user:** Sign in, My tickets, open a ticket, read activity, close, back to list in the same position
3. **Admin triage:** Sign in, All tickets filtered to Open, open a ticket, move it to In progress, toast, next ticket
4. **Session expiry:** any 401, toast "Your session expired", redirect to login, return to the same page after sign in
5. **Forgot password:** Sign in, Forgot password, code, new password, signed in

## 12. Structure

```
frontend/src/
  api/         apiClient.ts, tickets.ts, me.ts, types.ts
  auth/        amplify.ts, AuthProvider.tsx, RequireAuth.tsx, RequireAdmin.tsx
  components/  ui/ (Button, Input, Lozenge, Skeleton, Dialog, Dropdown, Avatar), layout/ (Sidebar, TopBar, AppShell)
  features/
    tickets/   MyTicketsPage, TicketTable, TicketDetailPanel, CreateTicketModal, ActivityTimeline, statusConfig.ts
    admin/     AllTicketsPage, StatusMenu
    auth/      SignInPage, SignUpPage, VerifyPage, ForgotPasswordPage, NewPasswordPage
  hooks/       useKeyboardShortcut.ts, useMe.ts
  lib/         dates.ts, errors.ts
```

`statusConfig.ts` holds labels and lozenge styles only. Allowed transitions always come from the API (`allowedTransitions`); never duplicate the transition rules in the frontend. The backend's 409 stays the safety net.

## 13. Working Agreement

- Build in this order: project setup and design tokens, UI primitives, auth screens, app shell, My tickets, create modal, detail panel, admin list and status changes, polish pass
- After each step, stop and summarize what was built and suggest a commit message (Conventional Commits)
- Explain any non-obvious concept briefly; the developer is learning
- Do not change backend behavior. If something in the UI truly needs an API change, stop and ask
