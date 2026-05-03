# Final System

**Purpose:** Definitive, end-to-end technical reference of the system. This acts as the single source of truth for how the system is built. Keep this document stable and update it only after major changes.

## 1. Complete Architecture Overview
ZaikaGhar is a full-stack food delivery platform. The backend is built using a RESTful architecture on Node.js and Express, written in TypeScript. It uses MongoDB as its primary database, managed via Mongoose. The backend handles user authentication, restaurant management, menu management, and order processing, acting as an intermediary between the client applications and third-party services (Cloudinary, Mailtrap, Stripe).

**Key Technologies:**
- **Runtime:** Node.js (v24) / TypeScript
- **Web Framework:** Express.js (v4.21.2)
- **Database:** MongoDB (via Mongoose)
- **Frontend Core:** React (v19) / Vite / TypeScript
- **State Management:** Zustand (w/ Persistence)
- **UI & Styling:** TailwindCSS / Radix UI / Lucide Icons
- **Authentication:** JWT (JSON Web Tokens) stored in HTTP-only cookies
- **File Storage:** Cloudinary (via Multer)
- **Emails:** Mailtrap / Nodemailer
- **Payments:** Stripe

## 2. Core Design Decisions (with reasoning)
- **Decoupled Frontend State:** Zustand is used for global state management (`useUserStore`, `useCartStore`) rather than React Context to avoid re-rendering entire component trees and to persist data locally (localStorage).
- **Client-Side Route Guarding:** `react-router-dom` v7 is integrated with custom `<RouteGuard />` components that securely lock pages based on Zustand's `isAuthenticated`, `isVerified`, and `admin` state.
- **JWT in Cookies:** For authentication, JWTs are stored in HTTP-only, secure cookies (`sameSite: 'none'`). This mitigates XSS attacks while allowing cross-origin requests from the frontend.
- **Image Hosting on Cloudinary:** Images (profile pictures, restaurant banners, menu items) are uploaded directly to Cloudinary using a utility service. This offloads storage and bandwidth from the primary backend server.
- **Stripe Webhooks:** Order confirmation is driven by asynchronous webhooks from Stripe rather than synchronous client requests, ensuring high reliability in payment processing.
- **Compound Text Indexes in MongoDB:** The `Restaurant` model uses a text index on `restaurantName`, `cuisines`, `city`, and `country` to optimize the search functionality across multiple fields for the frontend feeds.

## 3. Data Structures and Models
The system revolves around four core Mongoose models:
- **User:** Stores profile details, encrypted password (bcrypt), and authentication tokens (reset/verification). Features fields like `isVerified` and `lastLogin`.
- **Restaurant:** Associated with a `User` (Owner). Contains details like name, location, delivery time, cuisines, and an array of `Menu` object IDs.
- **Menu:** Represents individual items for sale (name, description, price, image).
- **Order:** Tracks the purchase lifecycle. Links a `User` and `Restaurant`, stores `deliveryDetails`, a snapshot of `cartItems`, `totalAmount`, and an enum `status` (`pending`, `confirmed`, `preparing`, `outfordelivery`, `delivered`).

## 4. Concurrency / Performance Strategies
- **Stateless REST API:** The server is fully stateless, relying on external services (MongoDB) for state, making it horizontally scalable.
- **Database Indexing:** Specialized indexing on the `Restaurant` model (`{ createdAt: -1 }` and compound text indexes) ensures fast querying for search feeds.
- **Payload Limits:** `body-parser` and `express.urlencoded` are configured with `10mb` limits to handle base64 image strings safely without exhausting memory.

## 5. Resilience Patterns
- **Try-Catch in Async Controllers:** Every controller leverages try-catch blocks to prevent unhandled promise rejections from crashing the Node process.
- **Graceful Failure in Third-Party Services:** For instance, in user registration, if the verification email fails to send via Mailtrap, the system catches the error, logs it, and continues to create the user account rather than failing the entire request.
- **Webhook Signature Verification:** Stripe webhooks are verified using cryptographic signatures (`stripe.webhooks.constructEvent`) to prevent spoofed payment confirmations.
- **Route Priority Ordering:** Static routes (`/search/all`) are declared before parameterized routes (`/search/:searchText`) in `restaurant.route.ts` to prevent Express from misinterpreting literal path segments as dynamic parameters.

## 6. Validation Topology
- **Frontend Only (Zod):** Signup, Login, Restaurant, and Menu forms are validated via Zod schemas (`client/src/schema/`) *before* API calls are fired. This provides instant UX feedback.
- **Backend Gap:** Controllers accept `req.body` directly without server-side schema validation. `parseInt()` and `JSON.parse()` are called without guards, risking unhandled exceptions.
- **Mongoose Schema Constraints:** Basic constraints (e.g. `required: true`, `min: 1`, `max: 5`, `enum`) act as a last line of defense at the database layer.

## 7. Security Architecture
| Layer | Mechanism | Implementation |
|-------|-----------|----------------|
| **Password Storage** | Bcrypt (10 salt rounds) | `bcrypt.hash(password, 10)` before DB insert. |
| **Session Tokens** | JWT (7-day TTL) | Signed with `SECRET_KEY`, stored in HTTP-only cookie. |
| **Cookie Policy** | `httpOnly`, `secure`, `sameSite: "none"` | Managed centrally via `cookieConfig.ts`. |
| **CORS** | Allowlist + Regex | Static origins + Vercel preview branch matcher. |
| **Webhook Integrity** | Stripe HMAC Signatures | `constructEvent()` with `WEBHOOK_ENDPOINT_SECRET`. |
| **File Upload** | 5MB memory cap | `multer.memoryStorage()` with `fileSize` limit. |
| **Global Request** | 10MB payload ceiling | `bodyParser.json({ limit: "10mb" })`. |

## 8. Known Architectural Limitations
1. **No Rate Limiting:** The API has no `express-rate-limit` or equivalent, making it vulnerable to brute-force login attempts and DDoS.
2. **No Global Error Middleware:** Each controller duplicates `try-catch` with identical `500` response shapes instead of using a centralized error handler.
3. **No Request Logging to Persistent Storage:** The custom logger writes only to `stdout`; there is no file or service-based log aggregation.
4. **`Math.random()` for Verification Codes:** Not cryptographically secure. Should use `crypto.randomInt()`.
5. **Profile Picture Bug:** `updateProfile` calls Cloudinary but saves the raw base64 string to MongoDB instead of the returned CDN URL.

