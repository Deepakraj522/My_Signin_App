# ChampAI - AI-Powered UI Generator

ChampAI is a full-stack web application that lets users describe a web page in plain English, and an AI generates a stunning, production-ready single-page UI design instantly. Users can then visually edit every element, export as HTML/JSON/PNG, and share pages via unique links.

---

## Table of Contents

- [Architecture Overview](#architecture-overview)
- [Tech Stack](#tech-stack)
- [Project Structure](#project-structure)
- [Implemented Features](#implemented-features)
  - [1. Redis Session Caching](#1-redis-session-caching)
  - [2. AI SDK with Tool Calling & Zod Schema Validation](#2-ai-sdk-with-tool-calling--zod-schema-validation)
  - [3. Server-Sent Events (SSE) Streaming](#3-server-sent-events-sse-streaming)
  - [4. Cross-Domain Single Sign-On (SSO)](#4-cross-domain-single-sign-on-sso)
  - [5. Single Log-Out (SLO) Detection](#5-single-log-out-slo-detection)
  - [6. Google OAuth 2.0 Integration](#6-google-oauth-20-integration)
  - [7. Email Verification System](#7-email-verification-system)
  - [8. Visual Block Editor with Undo/Redo](#8-visual-block-editor-with-undoredo)
  - [9. Inline Markdown Rendering Engine](#9-inline-markdown-rendering-engine)
  - [10. Export System (HTML / JSON / PNG)](#10-export-system-html--json--png)
  - [11. Public Share Links](#11-public-share-links)
  - [12. Rate Limiting & Security Hardening](#12-rate-limiting--security-hardening)
  - [13. TypeORM Database Migrations](#13-typeorm-database-migrations)
  - [14. SuperTest Integration Tests](#14-supertest-integration-tests)
  - [15. Playwright End-to-End Tests](#15-playwright-end-to-end-tests)
- [Database Schema](#database-schema)
- [API Endpoints](#api-endpoints)
- [Setup & Running](#setup--running)

---

## Architecture Overview

```
                        +-------------------+
                        |   User's Browser  |
                        +--------+----------+
                                 |
                  +--------------+--------------+
                  |                             |
        +---------v--------+         +---------v--------+
        | Frontend (Port   |         | Frontend (Port   |
        | 3000) deepak-1   |         | 3001) deepak-2   |
        | Next.js App      |         | Next.js App      |
        | (Pages Router +  |         | (Same codebase,  |
        |  App Router)     |         |  different port)  |
        +---------+--------+         +---------+--------+
                  |                             |
                  +----------- CORS ------------+
                                 |
                        +--------v---------+
                        |  Express Backend |
                        |  (Port 5000)     |
                        |  deepak-1.com    |
                        +--------+---------+
                                 |
                  +--------------+--------------+
                  |              |              |
           +------v---+  +------v---+  +-------v------+
           |  MySQL   |  |  Redis   |  |  OpenRouter  |
           | TypeORM  |  | Sessions |  |  AI API      |
           +----------+  +----------+  +--------------+
```

### How Requests Flow

1. **User opens browser** -> Loads Next.js frontend from `deepak-1.com:3000` or `deepak-2.com:3001`
2. **Frontend sends API calls** -> All API requests go to `deepak-1.com:5000` (Express backend)
3. **Backend authenticates** -> Checks session token from cookie (same domain) or request body (cross-domain)
4. **Session lookup** -> Redis first (fast), falls back to MySQL (backup)
5. **AI Generation** -> Backend calls OpenRouter API with GPT-5 Mini, streams response via SSE back to frontend
6. **Data persistence** -> MySQL stores users, chats, messages, generated UIs via TypeORM entities

### Dual Router Architecture

The project uses BOTH Next.js routing approaches:
- **Pages Router** (`src/pages/`): Authentication pages (signin, signup, profile, verify-email, landing page)
- **App Router** (`src/app/`): The main application (home page with chat+editor, share pages)

Pages Router handles `/, /signin, /signup, /profile, /verify-email`. App Router handles `/home, /share/[token]`.

---

## Tech Stack

### Frontend
| Technology | Purpose |
|---|---|
| **Next.js 16** | React framework (Pages Router + App Router) |
| **React 19** | UI library |
| **TypeScript** | Type safety |
| **Axios** | HTTP client with cookie credentials |
| **React Hook Form** | Form validation and handling |
| **html2canvas** | Screenshot/PNG export of generated UIs |
| **CSS Modules** | Scoped styles for auth pages |
| **Global CSS** | Editor and home page styles |

### Backend
| Technology | Purpose |
|---|---|
| **Express 5** | HTTP server and routing |
| **TypeORM** | ORM for MySQL with entity-based schema |
| **MySQL** | Primary database for all persistent data |
| **Redis (ioredis)** | Session caching for fast auth lookups |
| **bcrypt** | Password hashing (10 salt rounds) |
| **Helmet** | HTTP security headers |
| **express-rate-limit** | Rate limiting on auth endpoints |
| **Nodemailer** | Email verification via Gmail SMTP |
| **Google Auth Library** | Google OAuth2 authentication |
| **Vercel AI SDK** | AI model integration with tool calling |
| **@ai-sdk/openai** | OpenRouter provider for GPT-5 Mini |
| **Zod** | Schema validation for AI-generated UIs |

### Testing
| Technology | Purpose |
|---|---|
| **Playwright** | End-to-end browser testing |
| **Jest + SuperTest** | Backend unit/integration tests |

---

## Project Structure

```
my-signin-app/
+-- src/                          # Frontend source code
|   +-- pages/                    # Pages Router (auth pages)
|   |   +-- _app.tsx              # App wrapper (global axios config)
|   |   +-- _document.tsx         # HTML document structure
|   |   +-- index.tsx             # Landing page (/)
|   |   +-- signin.tsx            # Sign in page (/signin)
|   |   +-- signup.tsx            # Sign up page (/signup)
|   |   +-- profile.tsx           # Profile management (/profile)
|   |   +-- verify-email.tsx      # Email verification redirect (/verify-email)
|   +-- app/                      # App Router (main app)
|   |   +-- layout.tsx            # Root layout with metadata
|   |   +-- home/
|   |   |   +-- page.tsx          # Main chat + editor workspace (/home)
|   |   +-- share/
|   |       +-- [token]/
|   |           +-- page.tsx      # Public shared UI viewer (/share/[token])
|   +-- components/
|   |   +-- blocks/
|   |   |   +-- UIRenderer.tsx    # Renders complete UI document
|   |   |   +-- BlockRenderer.tsx # Renders individual block types
|   |   +-- editor/
|   |       +-- EditPanel.tsx     # Main edit panel (sidebar)
|   |       +-- ContentEditor.tsx # Block content editing
|   |       +-- StyleEditor.tsx   # CSS property editing
|   |       +-- PageEditor.tsx    # Page-level settings
|   |       +-- ColorPicker.tsx   # Color swatch picker
|   +-- lib/
|   |   +-- markdown.ts           # Inline markdown parser
|   |   +-- exportHtml.ts         # HTML export generator
|   |   +-- schema/
|   |   |   +-- system-prompt.ts  # Frontend system prompt (reference)
|   |   +-- types/
|   |       +-- ui.ts             # TypeScript type definitions
|   +-- styles/
|   |   +-- globals.css           # Global styles + editor styles
|   |   +-- Home.module.css       # Auth page styles (CSS Module)
|   |   +-- Profile.module.css    # Profile page styles (CSS Module)
|   +-- utils/
|       +-- api.ts                # API URL config + domain helpers
+-- server/                       # Backend source code
|   +-- server.ts                 # Express server entry point
|   +-- app.ts                    # App factory for testing
|   +-- data-source.ts            # TypeORM MySQL configuration
|   +-- redis.ts                  # Redis connection
|   +-- email.ts                  # Email sending (Nodemailer)
|   +-- entities/                 # TypeORM entities (DB tables)
|   |   +-- User.ts
|   |   +-- Session.ts
|   |   +-- ActivityLog.ts
|   |   +-- EmailVerificationToken.ts
|   |   +-- SSOToken.ts
|   |   +-- Chat.ts
|   |   +-- ChatMessage.ts
|   |   +-- GeneratedUI.ts
|   +-- routes/                   # Express route handlers
|   |   +-- index.ts              # Route barrel export
|   |   +-- auth.routes.ts        # Signup, login, logout
|   |   +-- verification.routes.ts # Email verification
|   |   +-- oauth.routes.ts       # Google OAuth flow
|   |   +-- sso.routes.ts         # Cross-domain SSO
|   |   +-- profile.routes.ts     # Profile management
|   |   +-- chat.routes.ts        # Chat CRUD + AI generation
|   +-- middleware/
|   |   +-- auth.middleware.ts     # Session authentication
|   +-- utils/
|   |   +-- session.ts            # Session create/delete/cookie helpers
|   |   +-- validation.ts         # Input validation (password, username, email)
|   +-- lib/
|   |   +-- ai-provider.ts        # OpenRouter AI SDK config
|   |   +-- system-prompt.ts      # AI system prompt for UI generation
|   +-- schemas/
|   |   +-- ui.schema.ts          # Zod schema for UI document validation
|   +-- __tests__/                # SuperTest integration tests
|       +-- helpers.ts            # Test utilities (create user, cleanup)
|       +-- test-data-source.ts   # Test DB config (swapped via Jest)
|       +-- test-redis.ts         # Test Redis config (swapped via Jest)
|       +-- auth.test.ts          # Auth endpoint tests
|       +-- chat.test.ts          # Chat endpoint tests
|       +-- sso.test.ts           # SSO endpoint tests
|       +-- profile.test.ts       # Profile endpoint tests
+-- tests/                        # Playwright E2E tests
|   +-- fixtures/
|   |   +-- test-data.ts          # Shared test data and selectors
|   +-- auth/
|   |   +-- auth.setup.ts         # Auth setup (creates test user)
|   |   +-- signin.test.ts
|   |   +-- signup.test.ts
|   |   +-- logout.test.ts
|   +-- chat/
|   |   +-- chat.test.ts
|   +-- editor/
|       +-- editor.test.ts
+-- playwright.config.ts
+-- next.config.ts
+-- tsconfig.json
+-- package.json
```

---

## Implemented Features

### 1. Redis Session Caching

**What:** A dual-layer session storage system where Redis serves as the primary fast-access cache and MySQL acts as a persistent backup. Every session lives in both stores.

**Why:** Database lookups on every authenticated request are slow. Redis provides sub-millisecond in-memory reads, and MySQL ensures sessions survive Redis restarts.

**How it works:**

```
Login Request
     |
     v
createSession(user)
     |
     +---> Generate 256-bit random token (crypto.randomBytes)
     |
     +---> Store in Redis:  SET session:{token} = {userId, username, expiresAt}  TTL 86400s
     |
     +---> Store in MySQL:  INSERT INTO sessions (token, user_id, expires_at)
     |
     v
Return token + Set httpOnly cookie
```

```
Authenticated Request
     |
     v
authMiddleware reads sessionToken from cookie or body
     |
     +---> Try Redis first: GET session:{token}
     |         |
     |         +---> HIT  → parse JSON, check expiry → attach req.user → next()
     |         |
     |         +---> MISS → fall through to MySQL
     |
     +---> MySQL fallback: SELECT * FROM sessions WHERE token = ?
     |         |
     |         +---> FOUND + not expired → re-populate Redis cache → attach req.user → next()
     |         |
     |         +---> NOT FOUND or expired → 401 "Session invalid or expired"
     |
     v
Route handler executes with req.user available
```

```
Logout Request
     |
     v
deleteSession(token)
     |
     +---> DEL session:{token} from Redis
     +---> DELETE FROM sessions WHERE token = ?
     +---> Clear sessionToken cookie
```

**Key implementation details:**
- Redis client: `ioredis` with lazy connect and max 3 retries per request
- Session token: 32 random bytes → 64-char hex string
- Session TTL: 24 hours (auto-expires in Redis, manually checked in MySQL)
- Cookie: `httpOnly: true`, `secure: true` in production, `sameSite: 'none'` (prod) / `'lax'` (dev)
- On MySQL fallback hit, the session is re-written to Redis to restore the cache

**Files:**
- `server/redis.ts` — ioredis client connection with error/connect logging
- `server/utils/session.ts` — `createSession()`, `deleteSession()`, `setSessionCookie()`
- `server/middleware/auth.middleware.ts` — Redis-first, MySQL-fallback auth check
- `server/entities/Session.ts` — TypeORM entity (MySQL backup table)

---

### 2. AI SDK with Tool Calling & Zod Schema Validation

**What:** The AI generates UI documents using a structured tool call. The Vercel AI SDK's `streamText()` invokes a `generateUI` tool whose input schema is defined with Zod. The AI's JSON output is automatically validated against the Zod schema before the tool's `execute()` function runs — malformed responses are rejected at the SDK level.

**Why:** Letting the AI return freeform JSON is unreliable. By defining a strict Zod schema as the tool's `inputSchema`, the AI SDK validates the structure automatically. The AI is forced to produce valid, typed output or the tool call fails gracefully.

**How it works:**

```
User sends "Create a portfolio page"
     |
     v
POST /api/chats/:chatId/messages
     |
     v
Backend builds message history from all previous ChatMessages
     |
     v
streamText({
   model:    openai/gpt-5-mini (via OpenRouter)
   system:   SYSTEM_PROMPT (block types, layout rules, design rules)
   messages: conversation history
   tools: {
     generateUI: {
       description: "Generate a complete UI document"
       parameters:  UIDocumentSchema  <-- Zod schema
       execute:     (uiDocument) => uiDocument  <-- only runs if Zod passes
     }
   }
   toolChoice: 'auto'
})
     |
     +---> AI streams text description ("I'll create a modern portfolio...")
     |         |
     |         +---> Each chunk sent as SSE text_delta to frontend
     |
     +---> AI calls generateUI tool with JSON payload
               |
               +---> Zod validates automatically against UIDocumentSchema
               |         |
               |         +---> VALID   → execute() captures UIDocument
               |         +---> INVALID → tool call rejected, fallback parsing
               |
               +---> UIDocument saved to generated_uis table
               +---> SSE complete event sent with validated UI
```

**Zod Schema structure:**

```
UIDocumentSchema
  +-- page: { title, theme (dark|light), background }
  +-- blocks: array of discriminated union:
        +-- HeaderBlockSchema   { type:"header", name, tagline, containerStyle, nameStyle, taglineStyle }
        +-- BioBlockSchema      { type:"bio", content, style }
        +-- TextBlockSchema     { type:"text", content, style }
        +-- CardBlockSchema     { type:"card", title, content, containerStyle, titleStyle, contentStyle }
        +-- TagsBlockSchema     { type:"tags", items[], containerStyle, tagStyle }
        +-- LinksBlockSchema    { type:"links", items[{text,url,style}], containerStyle }
        +-- SocialBlockSchema   { type:"social", links[{platform,url,style}], containerStyle }
        +-- GridBlockSchema     { type:"grid", columns, containerStyle, children[] (cards only) }
        +-- SectionBlockSchema  { type:"section", title, containerStyle, titleStyle, children[] }
        +-- DividerBlockSchema  { type:"divider", style }
        +-- SpacerBlockSchema   { type:"spacer", height }
```

**Fallback parsing:** If the AI skips tool calling (some models do this), the backend extracts JSON from the raw streamed text — strips thinking tags, finds `{"page"` boundaries, fixes trailing commas, and validates with the same Zod schema.

**The same Zod schema is reused in three places:**
1. AI tool input validation (automatic via Vercel AI SDK)
2. Manual edit validation (`PUT /api/chats/:chatId/ui` — user saves edited UI)
3. Fallback text parsing validation (when AI returns JSON as plain text)

**Files:**
- `server/schemas/ui.schema.ts` — All 11 block Zod schemas + UIDocumentSchema
- `server/lib/ai-provider.ts` — OpenRouter SDK config, forces Chat Completions API via `.chat()`
- `server/lib/system-prompt.ts` — System prompt defining block types, layout order, design rules
- `server/routes/chat.routes.ts` — `streamText()` call, tool definition, fallback parsing

---

### 3. Server-Sent Events (SSE) Streaming

**What:** AI responses are streamed to the frontend in real-time using SSE (Server-Sent Events). Each text chunk from the AI is pushed to the client as it arrives, giving a live typing effect. The stream ends with a `complete` event carrying the final validated UI document.

**Why:** AI generation takes 5-15 seconds. Without streaming, the user stares at a spinner. With SSE, they see the AI's thinking process character by character.

**How it works:**

```
Frontend                              Backend                              AI (OpenRouter)
   |                                     |                                      |
   |-- POST /chats/:id/messages -------->|                                      |
   |                                     |-- streamText() -------------------->|
   |                                     |                                      |
   |                                     |<--- text chunk: "I'll create" ------|
   |<-- SSE: {type:"text_delta"} --------|                                      |
   |                                     |<--- text chunk: " a modern..." -----|
   |<-- SSE: {type:"text_delta"} --------|                                      |
   |   (append to streaming display)     |                                      |
   |                                     |<--- tool_call: generateUI({...}) ---|
   |                                     |     Zod validates → PASS             |
   |                                     |     Save to DB                       |
   |<-- SSE: {type:"complete", ui:{...}} |                                      |
   |   (render UI in preview panel)      |                                      |
   |                                     |-- res.end() ----------------------->|
```

**SSE Protocol (what the frontend receives):**
```
data: {"type":"text_delta","text":"I'll create "}

data: {"type":"text_delta","text":"a modern portfolio..."}

data: {"type":"status","message":"Generating your design..."}

data: {"type":"complete","success":true,"ui":{"page":{...},"blocks":[...]},"message":{...}}
```

**Response headers set by the backend:**
```
Content-Type: text/event-stream
Cache-Control: no-cache
Connection: keep-alive
X-Accel-Buffering: no
```

**Frontend SSE parsing (`src/app/home/page.tsx`):**
```
fetch(url, { method: 'POST', body })
     |
     v
reader = response.body.getReader()
     |
     v
Loop: read chunks → decode → split by "data: " → JSON.parse each line
     |
     +---> text_delta  → append to streamingText state (blinking cursor effect)
     +---> status      → show status message
     +---> complete    → set uiDocument state → UIRenderer re-renders preview
     +---> error       → show error message
```

**Timeout:** Backend enforces a 120-second timeout. If the AI hasn't responded by then, the stream closes with an error event.

**Files:**
- `server/routes/chat.routes.ts` — SSE response setup, chunk streaming loop, timeout handling
- `src/app/home/page.tsx` — `ReadableStream` reader, chunk parsing, state updates

---

### 4. Cross-Domain Single Sign-On (SSO)

**What:** Seamless authentication across two separate domains (`deepak-1.com:3000` and `deepak-2.com:3001`). When a user logs in on one domain, they can access the other without re-authenticating, using a one-time token exchange mechanism.

**Why:** Cookies are scoped to their domain. A `sessionToken` cookie set on `deepak-1.com` is never sent to `deepak-2.com`. SSO bridges this gap with a short-lived, one-time-use token passed via URL.

**How it works:**

```
User on deepak-2.com (not logged in)
     |
     v
Frontend checks localStorage → no session found
     |
     v
Redirect to deepak-1.com/signin?returnUrl=http://deepak-2.com:3001/profile
     |
     v
User logs in on deepak-1.com
     |  (session cookie set on deepak-1.com)
     |
     v
signin.tsx detects returnUrl is cross-domain
     |
     v
POST /api/sso/generate (with deepak-1 session cookie)
     |
     +---> Backend generates 16-byte random hex token
     +---> Stores in sso_tokens table (60-second expiry)
     +---> Returns { ssoToken: "abc123..." }
     |
     v
Frontend redirects to: deepak-2.com:3001/profile?ssoToken=abc123...
     |
     v
profile.tsx on deepak-2 reads ssoToken from URL
     |
     v
GET /api/sso/validate?ssoToken=abc123...
     |
     +---> Backend finds SSOToken in DB
     +---> Checks expiry (must be within 60 seconds)
     +---> Deletes token (one-time use)
     +---> Finds linked Session via session_token field
     +---> Sets sessionToken cookie for deepak-2.com domain
     +---> Returns user data
     |
     v
User is now authenticated on BOTH domains
```

**Loop prevention:**
- `sessionStorage` tracks `sso_attempts` counter
- After 2 failed attempts, stops redirecting and sends user to fresh login
- `sso_processing` flag prevents concurrent SSO validations

**Files:**
- `server/routes/sso.routes.ts` — `GET /sso/check`, `POST /sso/generate`, `GET /sso/validate`
- `server/entities/SSOToken.ts` — One-time token entity (60s TTL)
- `src/pages/signin.tsx` — Cross-domain detection, SSO token generation on login
- `src/pages/profile.tsx` — SSO token validation on mount
- `src/utils/api.ts` — `isDeepak1()`, `isDeepak2()`, domain helpers

---

### 5. Single Log-Out (SLO) Detection

**What:** When a user logs out from any domain, all other domains detect this and auto-logout within seconds.

**Why:** Without SLO, a user could log out on deepak-1 but still appear logged in on deepak-2 until their session expires.

**How it works:**

```
deepak-1.com (same origin as API)          deepak-2.com (cross-origin)
     |                                           |
     |  profile.tsx polls GET /api/sso/check     |  profile.tsx sends sessionToken
     |  every 5 seconds (cookie-based)           |  in request body every 5 seconds
     |                                           |
     v                                           v
If user logs out from ANY domain:
  → Session deleted from Redis + MySQL
  → Next poll returns { authenticated: false }
  → Frontend clears localStorage + sessionStorage
  → Redirect to landing page
```

**Files:**
- `src/pages/profile.tsx` — 5-second polling interval with `setInterval`, cleanup on unmount
- `server/routes/sso.routes.ts` — `GET /api/sso/check` reads cookie, checks Redis → MySQL

---

### 6. Google OAuth 2.0 Integration

**What:** Users can sign up and log in with their Google account. Google users are auto-verified (no email verification needed). Existing email-based accounts are automatically linked if the email matches.

**How it works:**

```
User clicks "Sign in with Google"
     |
     v
GET /api/auth/google?returnUrl=...  (optional returnUrl for SSO)
     |
     +---> Backend generates Google OAuth URL
     |     Scopes: openid, email, profile
     |     State: base64-encoded returnUrl
     |
     v
Redirect to Google consent screen
     |
     v
User grants permission → Google redirects to:
GET /api/auth/google/callback?code=xxx&state=yyy
     |
     v
Backend exchanges code for tokens (google-auth-library)
     |
     v
Verify ID token → extract googleId, email, name, avatar
     |
     v
Find user by googleId?
     +---> YES → update lastLogin
     +---> NO  → find by email?
               +---> YES → link Google account to existing user
               +---> NO  → create new user (authProvider: 'google', isVerified: true)
     |
     v
Create session (Redis + MySQL), set cookie
     |
     v
If returnUrl present → generate SSO token → redirect with ssoToken
Else → redirect to /home
```

**Account linking:** If a user signed up with email/password as `john@example.com`, and later clicks "Sign in with Google" using the same email, the accounts merge — the existing user gains a `googleId` and can log in either way.

**Files:**
- `server/routes/oauth.routes.ts` — Google OAuth redirect + callback handler
- `server/entities/User.ts` — `googleId`, `avatar`, `authProvider` fields

---

### 7. Email Verification System

**What:** After signing up with email/password, users must verify their email before they can log in. A verification email with a one-time link is sent via Gmail SMTP.

**How it works:**

```
POST /api/signup
     |
     v
Create User (isVerified: false)
     |
     v
Generate 32-byte random hex token
     |
     v
Save EmailVerificationToken (24-hour expiry)
     |
     v
sendVerificationEmail() via Nodemailer
     |
     +---> Gmail SMTP transport
     +---> Styled HTML email with CTA button
     +---> Link: {API_BASE_URL}/api/verify-email?token=xxx
     |
     v
User clicks link in email
     |
     v
GET /api/verify-email?token=xxx
     |
     +---> Find token in DB
     +---> Check expiry (delete if expired → redirect with error)
     +---> Mark User.isVerified = true
     +---> Delete token (one-time use)
     +---> Log EMAIL_VERIFIED activity
     +---> Redirect to /signin?verified=true
```

**Resend flow:** `POST /api/resend-verification` deletes old tokens, generates a new one, and re-sends. Response is always generic ("If the email exists...") to prevent email enumeration.

**Files:**
- `server/email.ts` — Nodemailer transport, `sendVerificationEmail()`, `verifyEmailConfig()`
- `server/routes/verification.routes.ts` — Verify + resend endpoints
- `server/entities/EmailVerificationToken.ts` — Token entity (24hr TTL)
- `src/pages/signin.tsx` — Verification status messages, resend button

---

### 8. Visual Block Editor with Undo/Redo

**What:** After AI generates a UI, users can click any block to select it. A side panel appears with content editing and CSS style editing. Blocks can be added, removed, reordered. All edits support undo/redo with keyboard shortcuts and persist to the database.

**How it works:**

```
User clicks "Edit" → enters edit mode
     |
     v
Clicks a block in preview → selectedBlockId state set
     |
     +---> Blue outline appears on block
     +---> EditPanel opens with:
              +---> ContentEditor (text, titles, tags, links)
              +---> StyleEditor (typography, spacing, background, borders, layout, size)
     |
     v
User modifies content/styles
     |
     +---> Immutable state update via tree operations
     +---> Previous state pushed to undo stack (max 50 entries)
     +---> Preview re-renders immediately
     +---> "Unsaved changes" indicator appears
     |
     v
User saves → PUT /api/chats/:chatId/ui
     |
     +---> Zod validates the entire UIDocument
     +---> Saves to generated_uis table
```

**Tree operations (immutable, recursive):**
| Function | Purpose |
|---|---|
| `findBlockRecursive()` | Search blocks tree including grid/section children |
| `updateBlockInTree()` | Return new tree with updated block (spread merge) |
| `removeBlockFromTree()` | Return new tree without the target block |
| `moveBlockInTree()` | Swap block position with sibling |
| `addBlockToTree()` | Insert new block after target at any depth |
| `addChildToContainer()` | Append child inside grid/section |

**Undo/Redo system:**
- History stack capped at 50 entries
- `Ctrl+Z` → undo (pop from undo stack, push current to redo)
- `Ctrl+Shift+Z` / `Ctrl+Y` → redo (pop from redo stack)
- Debounced: rapid edits are batched into single history entries
- State persisted to `sessionStorage` (survives page refresh and HMR)

**Context-aware block insertion:**
| Parent Context | Allowed Block Types |
|---|---|
| Top-level | header, bio, card, tags, links, social, grid, section, divider, spacer |
| Grid children | card only |
| Section children | bio, card, tags, links, divider, spacer |

**Editable CSS property groups in StyleEditor:**
| Group | Properties |
|---|---|
| Typography | fontSize, fontWeight, color, textAlign, lineHeight, letterSpacing |
| Spacing | padding, margin, gap |
| Background | backgroundColor, background (gradients), backdropFilter (blur), opacity |
| Border | border, borderRadius |
| Layout | display, flexDirection, alignItems, justifyContent, flexWrap |
| Size | width, height, maxWidth, minHeight |

**16 gradient presets in PageEditor:**
Cyber, Purple, Blue, Warm, Green, Sunset, Ocean, Midnight, Rose, Aurora, Ember, Slate, Neon, Indigo, Teal, Charcoal

**Files:**
- `src/app/home/page.tsx` — Edit state, tree operations, undo/redo, sessionStorage persistence
- `src/components/editor/EditPanel.tsx` — Edit panel UI with toolbar
- `src/components/editor/ContentEditor.tsx` — Per-block content forms, InlineTextStyle, tag/link editors
- `src/components/editor/StyleEditor.tsx` — CSS property groups, dropdown/number/color inputs
- `src/components/editor/PageEditor.tsx` — Page title, background, gradient presets
- `src/components/editor/ColorPicker.tsx` — Text input + 12 color swatches
- `src/components/blocks/UIRenderer.tsx` — Page renderer with selection callbacks
- `src/components/blocks/BlockRenderer.tsx` — 11 block types with markdown, selection outline

---

### 9. Inline Markdown Rendering Engine

**What:** All text content in the UI supports inline markdown formatting. A custom regex-based parser converts markdown syntax to HTML, which is rendered in blocks via `dangerouslySetInnerHTML` (with HTML entity escaping for XSS prevention).

**Supported syntax:**

| Syntax | Output | HTML |
|---|---|---|
| `**Bold**` | **Bold** | `<strong>` |
| `*Italic*` or `_Italic_` | *Italic* | `<em>` |
| `***Bold Italic***` | ***Bold Italic*** | `<strong><em>` |
| `__Underline__` | Underlined | `<u>` |
| `` `Code` `` | `Code` | `<code>` |
| `~~Strike~~` | ~~Strike~~ | `<del>` |
| `==Highlight==` | Highlighted | `<mark>` |
| `^Superscript^` | Superscript | `<sup>` |
| `~Subscript~` | Subscript | `<sub>` |
| `[Link text](url)` | Clickable link | `<a target="_blank">` |
| `[Text]{red}` or `[Text]{#ff0}` | Colored text | `<span style="color:...">` |
| `\n` | Line break | `<br>` |
| `\s` | Non-breaking space | `&nbsp;` |

**Security:** HTML entities (`&`, `<`, `>`) are escaped before markdown parsing to prevent XSS via user-typed HTML.

**Files:**
- `src/lib/markdown.ts` — `parseMarkdown()` and `hasMarkdown()` functions
- `src/components/blocks/BlockRenderer.tsx` — `MdText` helper renders parsed HTML
- `src/components/editor/ContentEditor.tsx` — `MarkdownHelp` collapsible reference
- `src/styles/globals.css` — `.md-code`, `.md-highlight`, `.md-link` styles

---

### 10. Export System (HTML / JSON / PNG)

**What:** Users can export their AI-generated UIs in three formats from the canvas header dropdown.

**How each format works:**

```
Export Dropdown
     |
     +---> "HTML" → generateHTML(uiDocument)
     |       +---> Converts UIDocument to complete standalone HTML file
     |       +---> Full DOCTYPE, meta tags, inline CSS, centered layout (960px max)
     |       +---> Markdown content pre-rendered to HTML
     |       +---> All block types recursively rendered (grid/section children)
     |       +---> Downloads as .html file (Blob + anchor click)
     |
     +---> "JSON" → JSON.stringify(uiDocument)
     |       +---> Raw UI document structure
     |       +---> Downloads as .json file
     |
     +---> "PNG" → html2canvas(previewContainer)
             +---> Screenshots the live preview DOM node
             +---> Converts canvas to PNG data URL
             +---> Downloads as .png file
```

**Files:**
- `src/lib/exportHtml.ts` — `generateHTML()` with recursive `renderBlock()`
- `src/app/home/page.tsx` — Export dropdown, download triggers, html2canvas integration

---

### 11. Public Share Links

**What:** Users can generate a unique share link for any design. Anyone with the link can view the rendered UI without authentication.

**How it works:**

```
User clicks "Share" button
     |
     v
POST /api/chats/:chatId/share-token (auth required)
     |
     +---> Find latest GeneratedUI for this chat
     +---> If no shareToken exists → generate 16-byte random hex
     +---> Save shareToken to DB
     +---> Return { shareToken: "abc123..." }
     |
     v
Frontend shows share URL: {origin}/share/{token}
     |
     v
Anyone visits /share/{token}
     |
     v
GET /api/share/:token (public, no auth)
     |
     +---> Find GeneratedUI by shareToken
     +---> Parse uiDocument JSON
     +---> Return { ui: {...}, title: "..." }
     |
     v
share/[token]/page.tsx renders UI with UIRenderer
     +---> Read-only (no editing)
     +---> "Built with ChampAI" footer
```

**Files:**
- `server/routes/chat.routes.ts` — `POST /share-token`, `GET /share/:token`
- `src/app/share/[token]/page.tsx` — Public share page with UIRenderer
- `server/entities/GeneratedUI.ts` — `shareToken` column (unique, nullable)

---

### 12. Rate Limiting & Security Hardening

**What:** Multi-layer security with Helmet headers, rate limiting, CORS whitelisting, bcrypt hashing, httpOnly cookies, and input validation.

**Implementation:**

| Layer | Configuration |
|---|---|
| **Helmet** | CSP, X-Frame-Options, X-Content-Type-Options, and other security headers |
| **Auth Rate Limit** | 100 requests per 15 minutes on `/api/signup`, `/api/login`, `/api/logout` |
| **Global Rate Limit** | 100 requests per 1 minute on all other routes |
| **CORS** | Whitelist: `FRONTEND_URL` and `FRONTEND_URL_2` only, with `credentials: true` |
| **Body Size** | 10kb JSON limit |
| **Password Hashing** | bcrypt with 10 salt rounds |
| **Session Tokens** | 256-bit cryptographic random (32 bytes → 64-char hex) |
| **Cookies** | `httpOnly: true`, `secure: true` (prod), `sameSite: 'none'` (prod) / `'lax'` (dev) |
| **Token Expiry** | Sessions: 24h, Email tokens: 24h, SSO tokens: 60s |
| **One-Time Tokens** | Email verification and SSO tokens are deleted after first use |
| **Input Validation** | Password (8+ chars, upper+lower+digit), username (3-30 chars, `[a-zA-Z0-9_]`), email (regex) — validated on both client and server |
| **Activity Logging** | All auth actions (SIGNUP, SIGNIN, EMAIL_VERIFIED, SIGNUP_GOOGLE, SIGNIN_GOOGLE) logged to `activity_log` table |

**Files:**
- `server/server.ts` — Helmet, rate limiters, CORS, body limit configuration
- `server/utils/validation.ts` — `validatePassword()`, `validateUsername()`, `validateEmail()`
- `server/utils/session.ts` — Secure token generation and cookie settings

---

### 13. TypeORM Database Migrations

**What:** Schema changes are managed through TypeORM migrations instead of `synchronize: true`. Migrations are versioned, reversible, and safe for production.

**Migration workflow:**

```bash
# After modifying an entity file:

# 1. Generate migration (TypeORM diffs entity vs current DB)
cd server && npm run migration:generate -- ./migrations/MigrationName

# 2. Review the generated SQL in migrations/

# 3. Apply migration to database
npm run migration:run

# 4. Check migration status
npm run migration:show

# 5. Rollback if needed
npm run migration:revert
```

**Existing migrations:**
- `1768878547875-InitialSchema` — Creates users, sessions, activity_log, email_verification_tokens, chats, chat_messages, generated_uis tables
- `1768878547876-AddSSOTokens` — Adds sso_tokens table

**8 entities registered:** User, Session, ActivityLog, EmailVerificationToken, SSOToken, Chat, ChatMessage, GeneratedUI

**Files:**
- `server/data-source.ts` — TypeORM DataSource with `synchronize: false`, migrations path configured
- `server/migrations/` — Timestamped migration files

---

### 14. SuperTest Integration Tests

**What:** Backend API endpoints tested with Jest + SuperTest. Tests run against a real MySQL + Redis instance using a dedicated test app factory that strips security middleware (helmet, rate limiting) to avoid test interference.

**How the test infrastructure works:**

```
jest.config.cjs
     |
     +---> moduleNameMapper:
              "data-source" → __tests__/test-data-source.ts  (test DB config)
              "redis"       → __tests__/test-redis.ts        (test Redis config)
     |
     v
Routes import "data-source" and "redis" → Jest swaps them with test versions
     |
     v
helpers.ts provides:
     +---> makeTestUser(prefix)     → unique user data with timestamp
     +---> setupTestApp()           → cached Express app via createApp()
     +---> cleanupTestUsers(names)  → deletes test users and related records
     +---> createVerifiedUser()     → signup + force isVerified=true
     +---> loginUser()              → login and return sessionToken
     +---> createAndLoginUser()     → both combined
```

**Test suites:**

| Suite | File | What it tests |
|---|---|---|
| **Auth** | `server/__tests__/auth.test.ts` | Signup validation, duplicate detection, login, logout, session creation |
| **Profile** | `server/__tests__/profile.test.ts` | Get profile, change username (uniqueness check), change password (current password verification, Google user rejection) |
| **Chat** | `server/__tests__/chat.test.ts` | Create chat, list chats, get chat with messages, delete chat, save UI edits with Zod validation |
| **SSO** | `server/__tests__/sso.test.ts` | SSO check (authenticated/unauthenticated), generate token, validate token, expired token handling |

**Running:**
```bash
cd server
npm test                # All suites
npm run test:auth       # Auth tests only
npm run test:profile    # Profile tests only
npm run test:chat       # Chat tests only
npm run test:sso        # SSO tests only
```

**Key design decisions:**
- `app.ts` exports `createApp()` — builds Express app WITHOUT helmet/rate-limiting (prevents test flakiness)
- Jest `moduleNameMapper` swaps `data-source.ts` → `test-data-source.ts` and `redis.ts` → `test-redis.ts` so routes use test DBs without code changes
- Test users use timestamped names (`test_1709123456789`) to avoid collisions between parallel runs
- Cleanup functions delete test users and cascade-delete related sessions, tokens, chats

**Files:**
- `server/app.ts` — `createApp()` factory (no security middleware)
- `server/jest.config.cjs` — ts-jest config with module swaps
- `server/__tests__/helpers.ts` — Test utilities
- `server/__tests__/test-data-source.ts` — Test DB DataSource
- `server/__tests__/test-redis.ts` — Test Redis client

---

### 15. Playwright End-to-End Tests

**What:** Browser-level E2E tests using Playwright. Tests cover authentication flows, chat interface, and editor functionality. Uses a setup project to create authenticated state that all tests share.

**How the test infrastructure works:**

```
playwright.config.ts
     |
     +---> Project "setup": runs auth.setup.ts first
     |       +---> Creates test user via API (POST /api/signup)
     |       +---> Force-verifies via test endpoint (POST /api/test/verify-user)
     |       +---> Logs in through the actual UI (fills form, clicks submit)
     |       +---> Saves auth state to playwright/.auth/user.json
     |
     +---> Project "chromium": runs all test files
             +---> Uses saved storageState (starts authenticated)
             +---> Auth tests clear storageState to test unauthenticated flows
```

**Test suites:**

| Suite | File | Tests |
|---|---|---|
| **Sign In** | `tests/auth/signin.test.ts` | Form display, empty field validation, invalid credentials, wrong password, successful login, navigate to signup |
| **Sign Up** | `tests/auth/signup.test.ts` | Form display, empty fields, short username, invalid email, weak password, password mismatch, special chars in username, navigate to signin |
| **Logout** | `tests/auth/logout.test.ts` | Logout redirect, session cleared, /home access denied after logout |
| **Chat** | `tests/chat/chat.test.ts` | Chat interface display, send button visible, sidebar with history, create new chat, send a message |
| **Editor** | `tests/editor/editor.test.ts` | Preview panel display, edit panel opens on block click, export options visible |

**Configuration:**
- Base URL: `http://deepak-1.com:3000`
- Browser: Chromium
- Screenshots and videos captured on failure
- Trace recorded on first retry
- Shared test data and CSS selectors in `tests/fixtures/test-data.ts`

**Running:**
```bash
npm run test:e2e              # Run all Playwright tests
npm run test:e2e:ui           # Open Playwright UI mode
npm run test:e2e:headed       # Run with visible browser
npm run test:e2e:debug        # Debug mode
npm run test:e2e:report       # Show HTML report
```

**Files:**
- `playwright.config.ts` — Projects, base URL, reporter config
- `tests/fixtures/test-data.ts` — Test user credentials, CSS selectors
- `tests/auth/auth.setup.ts` — Authentication setup project
- `tests/auth/*.test.ts` — Auth E2E tests
- `tests/chat/chat.test.ts` — Chat E2E tests
- `tests/editor/editor.test.ts` — Editor E2E tests

---

## Database Schema

```
+---------------------+       +---------------------+
|       users         |       |     sessions        |
+---------------------+       +---------------------+
| id (PK)             |<------| id (PK)             |
| username (unique)   |       | token (unique)      |
| password (nullable) |       | user_id (FK)        |
| google_id (unique)  |       | expires_at          |
| email               |       | created_at          |
| avatar              |       +---------------------+
| auth_provider       |
| created_at          |       +---------------------+
| last_login          |       | email_verification  |
| is_verified         |       |     _tokens         |
+---------------------+       +---------------------+
       |                      | id (PK)             |
       |                      | token (unique)      |
       +--------------------->| user_id (FK)        |
       |                      | expires_at          |
       |                      | created_at          |
       |                      +---------------------+
       |
       |                      +---------------------+
       |                      |     activity_log    |
       |                      +---------------------+
       |                      | id (PK)             |
       |                      | username            |
       |                      | action_type         |
       |                      | created_at          |
       |                      +---------------------+
       |
       |  +---------------------+     +---------------------+
       +->|       chats         |     |    chat_messages     |
          +---------------------+     +---------------------+
          | id (PK)             |<----| id (PK)             |
          | user_id (FK)        |     | chat_id (FK)        |
          | title               |     | role (user/assistant)|
          | created_at          |     | content             |
          | updated_at          |     | attachments         |
          +---------------------+     | created_at          |
                 |                    +---------------------+
                 |
                 |                    +---------------------+
                 +------------------->|    generated_uis     |
                                      +---------------------+
                                      | id (PK)             |
                                      | chat_id (FK)        |
                                      | title               |
                                      | ui_document (JSON)  |
                                      | share_token (unique) |
                                      | created_at          |
                                      +---------------------+

+---------------------+
|     sso_tokens      |
+---------------------+
| id (PK)             |
| token (unique)      |
| session_token       |
| expires_at          |
| created_at          |
+---------------------+
```

---

## API Endpoints

### Authentication
| Method | Endpoint | Auth | Description |
|---|---|---|---|
| POST | `/api/signup` | No | Create account (username, email, password) |
| POST | `/api/login` | No | Login with credentials, returns session token |
| POST | `/api/logout` | No | Destroy session (token from cookie or body) |

### Email Verification
| Method | Endpoint | Auth | Description |
|---|---|---|---|
| GET | `/api/verify-email?token=` | No | Verify email, redirects to signin |
| POST | `/api/resend-verification` | No | Resend verification email |

### Google OAuth
| Method | Endpoint | Auth | Description |
|---|---|---|---|
| GET | `/api/auth/google` | No | Redirect to Google consent screen |
| GET | `/api/auth/google/callback` | No | Handle Google callback, create/link user |

### SSO (Cross-Domain)
| Method | Endpoint | Auth | Description |
|---|---|---|---|
| GET | `/api/sso/check` | No | Check if session cookie is valid |
| POST | `/api/sso/generate` | Yes | Generate one-time SSO token (60s expiry) |
| GET | `/api/sso/validate?ssoToken=` | No | Exchange SSO token for session cookie |

### Profile
| Method | Endpoint | Auth | Description |
|---|---|---|---|
| GET | `/api/profile` | Yes | Get current user profile |
| PUT | `/api/profile/username` | Yes | Change username |
| PUT | `/api/profile/password` | Yes | Change password |

### Chat & AI
| Method | Endpoint | Auth | Description |
|---|---|---|---|
| GET | `/api/chats` | Yes | List all user's chats |
| POST | `/api/chats` | Yes | Create new chat |
| GET | `/api/chats/:chatId` | Yes | Get chat with messages and latest UI |
| DELETE | `/api/chats/:chatId` | Yes | Delete chat (cascades messages + UIs) |
| POST | `/api/chats/:chatId/messages` | Yes | Send message, get AI response (SSE stream) |
| PUT | `/api/chats/:chatId/ui` | Yes | Save edited UI document (Zod validated) |

### Share
| Method | Endpoint | Auth | Description |
|---|---|---|---|
| POST | `/api/chats/:chatId/share-token` | Yes | Generate share token for a chat's UI |
| GET | `/api/share/:token` | No | Get shared UI (public) |

### Dev/Test Only
| Method | Endpoint | Auth | Description |
|---|---|---|---|
| POST | `/api/test/verify-user` | No | Force-verify a user (non-production only) |

---

## Setup & Running

### Prerequisites

1. **Node.js** (v18+)
2. **MySQL** server running
3. **Redis** server running
4. **Gmail account** with App Password for email verification
5. **Google Cloud Console** project for OAuth (optional)
6. **OpenRouter API key** for AI features

### Environment Variables

Create `server/.env`:
```env
# Database
DB_HOST=localhost
DB_PORT=3306
DB_USER=root
DB_PASSWORD=your_password
DB_NAME=mysignin

# Redis
REDIS_HOST=localhost
REDIS_PORT=6379

# Email (Gmail)
EMAIL_USER=your_email@gmail.com
EMAIL_PASSWORD=your_app_password

# Google OAuth (optional)
GOOGLE_CLIENT_ID=your_client_id
GOOGLE_CLIENT_SECRET=your_client_secret
GOOGLE_CALLBACK_URL=http://deepak-1.com:5000/api/auth/google/callback

# AI (OpenRouter)
OPENROUTER_API_KEY=your_openrouter_key

# URLs
FRONTEND_URL=http://deepak-1.com:3000
FRONTEND_URL_2=http://deepak-2.com:3001
API_BASE_URL=http://deepak-1.com:5000
```

### /etc/hosts Setup

Add to `/etc/hosts`:
```
127.0.0.1   deepak-1.com
127.0.0.1   deepak-2.com
```

### Installation & Database Setup

```bash
# Install frontend dependencies
npm install

# Install backend dependencies
cd server && npm install

# Run database migrations
cd server && npm run migration:run
```

### Running the Application

Open 3 terminals:

**Terminal 1 - Backend (Port 5000):**
```bash
cd server && npm run dev
```

**Terminal 2 - Frontend Domain 1 (Port 3000):**
```bash
npm run dev
```

**Terminal 3 - Frontend Domain 2 (Port 3001):**
```bash
npm run dev:3001
```

### Server Addresses

| Server | URL | Description |
|---|---|---|
| Backend API | http://deepak-1.com:5000 | Express server |
| Frontend 1 | http://deepak-1.com:3000 | Primary domain |
| Frontend 2 | http://deepak-2.com:3001 | SSO-enabled second domain |

### Database Migrations

```bash
cd server

# Show migration status
npm run migration:show

# Generate new migration after entity changes
npm run migration:generate -- ./migrations/MigrationName

# Apply pending migrations
npm run migration:run

# Rollback last migration
npm run migration:revert
```

### Running Tests

```bash
# Start servers first (backend + frontend), then:

# E2E tests
npm run test:e2e
npm run test:e2e:ui        # Visual UI mode
npm run test:e2e:headed    # Watch tests run in browser
npm run test:e2e:report    # View HTML test report

# Backend tests
cd server && npm test
npm run test:auth          # Auth tests only
npm run test:profile       # Profile tests only
npm run test:chat          # Chat tests only
npm run test:sso           # SSO tests only
```
