# System Architecture & Design Documentation

**Purpose:** Comprehensive, deep-dive system design reference covering Domain-Driven Design (DDD), High-Level Design (HLD), and strict Low-Level Design (LLD) parameters extracted line-by-line from the source code.

---

## 1. Domain-Driven Design (DDD)

The backend is modeled around four isolated yet intercommunicating subdomains. Each subdomain manages its own state and database entities through Mongoose.

### 1.1. Identity & Access Management (User Domain)
- **Entities:** `User` Document.
- **State Managed:** Identity details (`fullname`, `email`, `contact`, `address`), Auth tokens (`password` hash, `resetPasswordToken`, `verificationToken`), and session tracking (`lastLogin`).
- **Behaviors:** 
  - **Registration Flow:** Generates a 6-character alphanumeric verification code, inserts user with `isVerified = false`, and fires Mailtrap email asynchronously.
  - **Session Issuance:** Uses JWT signed with `SECRET_KEY`, wrapping the `userId`.
  - **Profile mutation:** Overwrites profile picture via Cloudinary base64-data URI integrations.

### 1.2. Vendor Management (Restaurant Domain)
- **Entities:** `Restaurant` Document.
- **State Managed:** Business metadata (`restaurantName`, `deliveryTime`, `city`, `country`), operational flags (`isOpen`, `rating`), and relationship mapping (Owner `userId` and array of `menu` references).
- **Behaviors:** 
  - Validates 1-to-1 relationship (one User can own one Restaurant).
  - Handles robust search functionality mapping client queries to a compound text index.

### 1.3. Catalog Management (Menu Domain)
- **Entities:** `Menu` Document.
- **State Managed:** Catalog items (`name`, `description`, `price`, `image`).
- **Behaviors:** 
  - Independent lifecycle from restaurants, but dynamically orchestrates the synchronization of ObjectIDs in the parent `Restaurant.menus` array upon creation/deletion using robust `.toString()` filtering to bypass TypeScript/Mongoose casting conflicts.

### 1.4. Order & Payment Processing Domain
- **Entities:** `Order` Document.
- **State Managed:** Snapshot of the transaction (`deliveryDetails`, `cartItems`), status enum (`pending`, `confirmed`, `preparing`, `outfordelivery`, `delivered`), and payment totals.
- **Behaviors:** 
  - Transmutes internal catalog entities into Stripe `line_items` (`price * 100` for smallest currency unit).
  - Acts as a state machine updated securely via external asynchronous Webhooks.

---

## 2. High-Level Design (HLD)

The system follows a stateless, N-Tier Monolithic REST Architecture.

```mermaid
graph TD
    Client["Client (React/Vite SPA)"]
    Gateway["Express.js API (Node.js)"]
    DB[("MongoDB Atlas")]
    
    Stripe["Stripe API (Payments)"]
    Mailtrap["Mailtrap (Email Service)"]
    Cloudinary["Cloudinary (CDN Storage)"]

    Client -- "HTTPS / REST" --> Gateway
    Gateway -- "Mongoose ODM" --> DB
    Gateway -- "Create Checkout Session" --> Stripe
    Stripe -- "Async Webhook Event" --> Gateway
    Gateway -- "SMTP/API" --> Mailtrap
    Gateway -- "Base64 DataURI" --> Cloudinary
```

1. **Client Tier:** React/Vite SPA hosted externally.
2. **Ingress / Gateway:** Express.js processing dynamic CORS rules and payload limitations.
3. **Application Tier:** Node.js Controller logic processing async I/O.
4. **Data Tier:** MongoDB Atlas cloud cluster configured via Mongoose ODM.
5. **Third-Party Event Brokers:**
   - **Stripe:** Payment Gateway acting as both an egress target (Checkout API) and an ingress actor (Webhook Events).
   - **Mailtrap:** SMTP/API Gateway for transactional HTML templates.
   - **Cloudinary:** Remote CDN and Asset Blob storage.

---

## 3. Low-Level Design (LLD) & Implementation Details

This section outlines the exact, micro-level code implementations that drive the architecture.

### LLD Sequence Diagram: Secure Payment & Webhook Lifecycle
```mermaid
sequenceDiagram
    participant Client
    participant Stripe
    participant Express as Express.js Router
    participant Controller as Order Controller
    participant DB as MongoDB (Mongoose)

    Client->>Express: POST /order/checkout/create-checkout-session
    Express->>Controller: Authenticate & Parse JSON
    Controller->>DB: Fetch Restaurant & Menus
    Controller->>Stripe: Create Session (line_items * 100)
    Stripe-->>Client: Redirect to Stripe Hosted UI
    Client->>Stripe: User completes payment
    Stripe->>Express: POST /order/webhook (Signature Header)
    Note over Express: express.raw({type: "application/json"})
    Express->>Controller: stripeWebhook()
    Controller->>Controller: constructEvent() Verify Signature
    Controller->>DB: Update Order Status = "confirmed"
    Controller-->>Stripe: HTTP 200 OK
```

### 3.1. Authentication & Security Topology
- **Password Encryption:** Bcrypt.js with standard 10 salt rounds applied before Mongoose document insertion.
- **Token Cryptography:** JSON Web Tokens (JWT) issued with a strict **7-day expiration** (`expiresIn: "7d"`).
- **Cookie Mechanics:** 
  - Transport layer enforces `httpOnly: true` (preventing XSS access) and `secure: true` (mandating HTTPS).
  - Cross-domain authentication is facilitated via `sameSite: "none"`.
- **CORS Mitigation:** Dynamic CORS origin logic evaluates incoming requests. Allowed origins are explicit (`http://localhost:5173`, `https://zaika-ghar.vercel.app`), plus a dynamic Regex evaluator (`/^https:\/\/zaika-ghar-[a-zA-Z0-9\-]+\.vercel\.app$/`) specifically architected to permit Vercel's ephemeral preview deployments.

### 3.2. Data Storage & Query Optimizations (MongoDB)
- **Text Search Indexing:** The `Restaurant` model replaces inefficient Regex table scans with a dedicated compound text index: `.index({ restaurantName: "text", cuisines: "text", city: "text", country: "text" })`.
- **Complex Or-Queries:** The search controller (`searchRestaurant`) constructs a dynamic `$or` query mapping to both URL Params (`searchText`) and Query Params (`searchQuery`), falling back securely if either is missing.
- **Sorting Indices:** Queries are optimized via `{ createdAt: -1 }` indexing to fetch the latest documents without in-memory sorting.

### 3.3. Memory Management & File Streams
- **Express Payload Defenses:** Global JSON parser is hard-capped at **10MB** (`limit: "10mb"`) to prevent Node.js heap exhaustion from malicious massive JSON payloads.
- **Multer Memory Strategy:** `multer.memoryStorage()` intercepts multipart form data. Files are capped at **5MB** (`fileSize: 5 * 1024 * 1024`).
- **Base64 Translation:** Instead of writing to disk (`/tmp`), the `imageUpload` utility converts the raw RAM buffer into a base64 string, constructs a DataURI (`data:${mimetype};base64,...`), and pushes it via TCP to Cloudinary, ensuring zero disk I/O overhead on the backend.

### 3.4. Transaction Resilience (Stripe Webhooks)
- **Signature Cryptography:** Stripe Webhooks arrive at `/api/v1/order/webhook`. This route strictly uses `express.raw({ type: "application/json" })` instead of `express.json()`. Preserving the raw byte-stream is an architectural requirement to run `stripe.webhooks.constructEvent()` which computes a cryptographic hash of the payload against the `stripe-signature` header using the `WEBHOOK_ENDPOINT_SECRET`.
- **Event Idempotency:** The controller isolates the `checkout.session.completed` event, pulls the original `orderId` appended to the session `metadata`, and promotes the MongoDB document status to `confirmed`.

### 3.5. Resilient Transactional Notifications
- **Try-Catch Encapsulation:** The `signup` controller executes the Mailtrap API call inside a nested `try-catch` block. If Mailtrap rate-limits or the network fails, the error is swallowed locally. The User document is still committed to MongoDB and a `201 Created` is returned to the client, preventing critical user-acquisition flows from failing due to external SMTP limits.
- **HTML Templates:** Hardcoded HTML payload generation is isolated in `htmlEmail.ts` exposing functional wrappers (`generateWelcomeEmailHtml(name)`).

### 3.6. Frontend Architecture & LLD
- **Route Interception (RouteGuard):** React Router v7 routes are wrapped in a generic `<RouteGuard />` component which delegates to a custom `useAuthGuard` hook. This enforces `requireAuth`, `requireVerified`, and `requireAdmin` constraints dynamically, rendering loading skeletons or triggering `<Navigate />` redirects asynchronously based on Zustand state.
- **Auth Guard State Machine:** The `useAuthGuard` hook (`hooks/useAuthGuard.ts`) implements a finite state machine returning one of five explicit statuses: `checking`, `unauthenticated`, `unverified`, `authenticated`, or `unauthorized`. Each status maps to a redirect target (e.g. `unauthenticated → /login`, `unverified → /verify-email`, `unauthorized → /`). The `RouteGuard` component consumes this hook and preserves the user's intended destination via `state={{ from: location }}` for post-login redirect.
- **Search Optimization (Debouncing):** The `SearchPage` component intercepts keystrokes locally and applies a `useDebounce` hook (set to 500ms). This guarantees that real-time search queries do not hammer the backend API on every keystroke, dramatically reducing server load and MongoDB index scanning frequency.
- **State Persistence & Hydration:** To survive page reloads, Zustand stores (e.g. `useCartStore`, `useThemeStore`) wrap their state in the `persist` middleware configured with `createJSONStorage(() => localStorage)`. This hydrates the React component tree synchronously on mount.

### 3.7. Client-Side Validation Topology (Zod)
The frontend enforces schema-level validation *before* any API request is fired, using `Zod`:
- **`userSchema.ts`:** Validates `fullname` (non-empty), `email` (`.email()`), `password` (min 6 chars), and `contact` (exactly 10 digits via `/^\d+$/` regex). Exports inferred TypeScript types `SignupInputState` / `LoginInputState` for compile-time safety.
- **`restaurantSchema.ts`:** Validates `restaurantName`, `city`, `country` (non-empty), `deliveryTime` (min 0), `cuisines` (array of strings), and `imageFile` (optional `File` instance with non-zero size check via `.refine()`).
- **`menuSchema.ts`:** Validates `name`, `description` (non-empty), `price` (min 0), and `image` (File with size > 0).
- **Critical Gap:** These validations are *only* enforced on the frontend. The backend controllers accept `req.body` directly with zero Zod enforcement — a top-priority remediation item.

### 3.8. Type-Safety Contract Layer
The client maintains a strict TypeScript type system (`types/`) that mirrors the backend Mongoose schema shapes:
- **`restaurantType.ts`:** Defines `MenuItem`, `Restaurant`, `SearchedRestaurant`, and the full `RestaurantState` Zustand interface (including CRUD methods, visual state toggles, and cache-clearing utilities).
- **`cartType.ts`:** Extends `MenuItem` into `CartItem` (adding `quantity`), defines `CartState` including per-restaurant cart scoping via `restaurantId` and `restaurantName`.
- **`orderType.ts`:** Defines `CheckoutSessionRequest` (the exact payload sent to the backend's `/checkout/create-checkout-session`) and the `Orders` interface used for order-status rendering.
- **Frontend ↔ Backend Type Drift:** The frontend `CheckoutSessionRequest.deliveryDetails` includes `contact` and `country` fields, but the backend `CheckoutSessionRequest` type only expects `name`, `email`, `address`, and `city` — these extra fields are silently ignored on the server.

### 3.9. Cart State Machine & Single-Restaurant Enforcement
The `useCartStore` implements a sophisticated cart isolation pattern:
- **Single-Restaurant Lock:** When adding an item, the store checks if `state.restaurantId` differs from the incoming `restaurantId`. If so, it fires a `window.confirm()` dialog forcing the user to clear the cart before adding cross-restaurant items. This prevents mixed-restaurant checkout errors.
- **Auto-Cleanup:** Both `removeFromTheCart` and `decrementQuantity` check if the cart array becomes empty post-mutation. If so, they automatically purge `restaurantId`, `restaurantName`, and `restaurantImage` to reset the cart to a clean state.
- **Computed Getters:** `getCartTotal()`, `getCartItemsCount()`, `getDeliveryFee()`, `getTaxAmount()`, and `getGrandTotal()` are all derived from the `get()` accessor, ensuring they always reflect live state without stale closures.
- **Billing Logic:** Delivery fee is hardcoded at ₹40 (`total > 0 ? 40 : 0`). Tax is computed at 5% (`total * 0.05`). Grand total = items + delivery + tax.

### 3.10. Zustand Store Catalog & Persistence Strategy
| Store | Persisted Key | `partialize` | Cross-Store Dependencies |
|-------|---------------|--------------|--------------------------|
| `useUserStore` | `user-store` | Full state | None |
| `useCartStore` | `cart-store` | Full state | None |
| `useRestaurantStore` | `restaurant-store` | Full state | None |
| `useMenuStore` | `menu-store` | `{ menu }` only | Calls `useRestaurantStore.getState()` |
| `useOrderStore` | `order-store` | `{ orders }` only | None |
| `useThemeStore` | `theme-store` | Full state | None |

- **`partialize` Usage:** `useMenuStore` and `useOrderStore` use `partialize` to persist only data fields while excluding `loading` booleans from localStorage — a subtle optimization preventing stale loading states on page refresh.

### 3.11. Cross-Store Communication Pattern
The `useMenuStore` implements a direct cross-store mutation pattern:
- On successful `createMenu()`, it calls `useRestaurantStore.getState().addMenuToRestaurant(response.data.menu)` to synchronize the restaurant's menu array without requiring a full API refetch.
- On successful `editMenu()`, it calls `useRestaurantStore.getState().updateMenuToRestaurant(response.data.menu)`.
- **Bug:** On successful `removeMenu()`, the call to `useRestaurantStore.getState().removeMenuFromRestaurant(menuId)` is **commented out** (line 97), meaning the restaurant store becomes stale after a menu deletion until the next API refetch.

### 3.12. Application Bootstrap Lifecycle
The `App.tsx` component implements a 3-phase initialization protocol:
1. **Safety Net Phase:** A `useEffect` monitors the `justLoggedOut` flag. If set (e.g. from a prior session crash), a 10-second timeout auto-resets it to prevent the app from being permanently stuck in a "logged out" state.
2. **Initialization Phase:** A second `useEffect` runs `initializeTheme()` (non-blocking CSS class toggle), then `await checkAuthentication()` (API call to `/check-auth`). A local `initialized` flag prevents duplicate initializations on React Strict Mode double-mounts.
3. **Render Phase:** Three distinct render paths: (a) `initError` → Error page with "Retry" and "Clear & Retry" buttons, (b) `isCheckingAuth && !initialized` → Loading screen with contextual messaging, (c) Success → `<RouterProvider>`.

### 3.13. Complete Frontend Route Map

```mermaid
graph TD
    ML["MainLayout (Navbar + Outlet + Footer)"]
    
    subgraph Public
        HOME["/ → HereSection"]
        SEARCH["/search/:text → SearchPage"]
        SEARCH2["/search → SearchPage"]
        DETAIL["/restaurant/:id → RestaurantDetail"]
    end
    
    subgraph Protected["Protected (Auth + Verified)"]
        PROFILE["/profile → Profile"]
        CART["/cart → Cart"]
        STATUS["/order/status → Success"]
    end
    
    subgraph Admin["Admin (Auth + Verified + Admin)"]
        AREST["/admin/restaurant → Restaurant"]
        AMENU["/admin/menu → AddMenu"]
        AORDER["/admin/orders → Orders"]
    end
    
    subgraph Auth["Auth Pages (Standalone)"]
        LOGIN["/login → Login"]
        SIGNUP["/signup → Signup"]
        VERIFY["/verify-email → VerifyEmail"]
        FORGOT["/forgot-password → ForgotPassword"]
        RESET["/reset-password/:token → ResetPassword"]
    end
    
    ML --> Public
    ML --> Protected
    ML --> Admin
    
    NOT_FOUND["/* → NotFound (404)"]
    ML --> NOT_FOUND
```

**Route Guard Matrix:**
| Route | `requireAuth` | `requireVerified` | `requireAdmin` |
|-------|:---:|:---:|:---:|
| `/profile`, `/cart` | ✅ | ✅ | ❌ |
| `/admin/*` | ✅ | ✅ | ✅ |
| `/login`, `/signup` | ❌ (redirects if auth'd) | — | — |
| `/verify-email` | ✅ | ❌ | — |
| `/order/status` | ❌ (unguarded) | — | — |

---

## 4. Service Boundaries & Route Hierarchy

The application strictly divides logic into discrete endpoint prefixes representing bounded contexts:
- `/api/v1/user`
- `/api/v1/restaurant`
- `/api/v1/menu`
- `/api/v1/order`

**Route Execution Architecture:**
- Controller functions are decoupled from routers.
- Route declaration order is meticulously enforced to prevent route shadowing. For example, in `restaurant.route.ts`, the static path `router.route("/search/all")` is declared before the parameterized dynamic path `router.route("/search/:searchText")` so the Express routing engine does not mistakenly cast `"all"` as a search parameter.

### 4.1. Middleware Execution Pipeline
Every incoming request passes through the following middleware chain in strict order:
1. `bodyParser.json({ limit: "10mb" })` — Parses JSON payloads.
2. `express.urlencoded({ extended: true, limit: "10mb" })` — Parses form-encoded data.
3. `express.json()` — Redundant JSON parser (see note below).
4. `cookieParser()` — Extracts `req.cookies.token` for downstream auth.
5. **Custom Logger** — Logs `[timestamp] METHOD /url` to stdout.
6. `cors(...)` — Dynamic origin validation (allowlist + regex).
7. `app.options("*")` — Enhanced preflight handler for CORS.

> ⚠️ **Redundancy:** Both `bodyParser.json()` (line 20) and `express.json()` (line 22) are registered. Since Express 4.16+, `express.json()` is identical to `bodyParser.json()`. Only one should exist.

---

## 5. Utility Module Catalog

### 5.1. Backend Utilities (`server/utils/`)
| Module | Responsibility | Key Details |
|--------|----------------|-------------|
| `generateToken.ts` | JWT issuance + cookie attachment | Signs `{ userId }` with `SECRET_KEY`, sets cookie via `getCookieConfig(true)` with 7-day `maxAge`. |
| `generateVerificationCode.ts` | Email verification codes | Generates a 6-char alphanumeric string from `[A-Za-z0-9]` using `Math.random()`. **Security note:** `Math.random()` is not cryptographically secure; `crypto.randomBytes()` would be stronger. |
| `cookieConfig.ts` | Centralized cookie policy | Returns `{ httpOnly: true, secure: true, sameSite: "none", path: "/" }`. Optional 7-day `maxAge`. Domain is intentionally omitted to let browsers auto-scope. |
| `imageUpload.ts` | Multer buffer → Cloudinary pipeline | Converts the in-memory `file.buffer` to base64, constructs a DataURI, and pushes to Cloudinary. Returns `secure_url`. |
| `cloudinary.ts` | Cloudinary SDK configuration | Configures via `CLOUD_NAME`, `API_KEY`, `API_SECRET` env vars. |

### 5.2. Backend Middlewares (`server/middlewares/`)
| Module | Responsibility | Key Details |
|--------|----------------|-------------|
| `isAuthenticated.ts` | JWT verification gate | Reads `req.cookies.token`, runs `jwt.verify()`, injects `req.id = decode.userId`. Augments `Express.Request` globally via `declare global`. |
| `multer.ts` | Multipart form parser | Configures `multer.memoryStorage()` with a 5MB `fileSize` limit. |

### 5.3. Frontend Custom Hooks (`client/src/hooks/`)
| Hook | Responsibility | Key Details |
|------|----------------|-------------|
| `useAuthGuard.ts` | Route-level access control | Returns `{ status, redirect }` tuple. Evaluates `isCheckingAuth`, `isAuthenticated`, `user.isVerified`, and `user.admin` from Zustand. |
| `useDebounce.ts` | Input debouncing | Generic `<T>` hook wrapping `setTimeout`/`clearTimeout`. Default delay: 500ms in SearchPage. |

