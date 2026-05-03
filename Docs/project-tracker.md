# Project Tracker

**Purpose:** Track overall project progress, execution state, and a highly detailed backlog of architectural improvements, technical debt, and redundancy resolutions extracted from a deep codebase scan.

---

## 1. Phases (Planned / In-Progress / Completed)

### ✅ Completed Phases
- **Backend Architecture Setup:** Node.js, Express, Mongoose configuration.
- **Authentication System:** JWT, Bcrypt, Mailtrap Email Verification.
- **Restaurant & Menu API:** CRUD operations, Cloudinary integrations, advanced search queries with text indexing.
- **Order & Payments API:** Stripe checkout integration, secure webhooks.

### 🔄 In-Progress Phases
- **Frontend Development:** Connecting the Vite React application to the fully functional backend APIs.
- **Technical Debt & Refactoring:** Addressing redundancy, validation, and security flaws identified during the deep backend scan (see section 6).

---

## 2. Milestones
- [x] Database schemas finalized (User, Restaurant, Menu, Order).
- [x] Secure authentication flow established (HttpOnly Cookies).
- [x] 3rd Party service integrations (Stripe, Cloudinary, Mailtrap) functional.
- [x] Core business logic for cart and checkout implemented on the backend.
- [ ] Implement Global Error Handling & Input Validation (Zod).
- [ ] Fix Stripe Webhook Payload parsing collision.
- [ ] Frontend user flows completed (Browse -> Cart -> Checkout -> Track).
- [ ] Production Deployment (Vercel frontend, Backend hosting).

---

## 3. Pending Features
- Real-time order tracking (WebSockets or Polling on the frontend).
- Admin dashboard to oversee all platform metrics (optional/future scope).
- Pagination for restaurant and order fetching.

---

## 4. Blockers / Risks
- **Mailtrap Limitations:** Free tier limits could be hit during heavy testing. Need to ensure graceful fallbacks or upgrade plan for production.
- **CORS Configuration:** Must ensure production frontend URL is perfectly aligned with the backend `allowedOrigins` to prevent deployment blockers.

---

## 5. Current Focus
- Bridging the completed backend API with the React Frontend while progressively tackling the "Architectural Improvements" backlog listed below.

---

## 6. Architectural Improvements & Technical Debt Backlog 
*(Ultra-Detailed Audit Results)*

### 🚨 Critical Security & Runtime Risks
1. **Stripe Webhook Body Parser Collision:**
   - *Issue:* In `server/index.ts`, `app.use(bodyParser.json())` is applied globally. However, the Stripe webhook route requires the raw byte-stream to verify cryptographic signatures. If the global JSON parser runs *before* the webhook, Stripe verification will fail.
   - *Fix:* Isolate the webhook route above the global `express.json()` middleware or configure the JSON parser to ignore the `/webhook` path.
2. **Unsafe Parsing in Controllers:**
   - *Issue:* In `restaurant.controller.ts`, `parseInt(deliveryTime)` and `JSON.parse(cuisines)` are called blindly. If a client sends malformed JSON or a string instead of an array, `JSON.parse` will throw an unhandled exception, resulting in a 500 error instead of a graceful 400 Bad Request.
   - *Fix:* Wrap in a try-catch, or better, use an input validation library like Zod.
3. **Memory Bloat on Image Uploads (OOM Risk):**
   - *Issue:* `multer.memoryStorage()` buffers up to 5MB per request in RAM, which is then converted into a Base64 string (increasing size by ~33%). Concurrent uploads will rapidly exhaust the Node.js heap limit, crashing the server.
   - *Fix:* Refactor `imageUpload.ts` to use Node Streams (piping the multer stream directly to the Cloudinary upload stream) to bypass keeping the entire file in RAM.

### 🧹 Code Redundancy & Boilerplate
1. **Redundant Try-Catch Blocks:**
   - *Issue:* Every single controller function repeats a massive `try { ... } catch(err) { res.status(500).json(...) }` block. This violates DRY (Don't Repeat Yourself) principles.
   - *Fix:* Create an `asyncHandler.ts` wrapper utility and a global error handling middleware in `server/index.ts` (`app.use((err, req, res, next) => {...})`).
2. **Hardcoded Branding in Email Templates (✅ Resolved):**
   - *Issue:* Legacy names were hardcoded in templates.
   - *Fix:* Successfully replaced with "ZaikaGhar" in all templates.

### 🏗️ Database & Data Integrity Enhancements
1. **Missing Soft Deletes:**
   - *Issue:* `Menu` and `Restaurant` models are physically deleted (`findByIdAndDelete`). Since `Order` models reference these, deleting a menu item corrupts historical order receipts.
   - *Fix:* Add an `isActive` or `isDeleted` boolean flag to the schemas and implement "Soft Deletes" so historical data remains intact.
2. **Data Leakage in User Models:**
   - *Issue:* Controllers manually filter out passwords via `.select("-password")`. If a developer forgets this on a new endpoint, passwords or sensitive reset tokens could leak.
   - *Fix:* Override the `toJSON` method directly on the Mongoose `User` schema to permanently strip `password`, `resetPasswordToken`, and `verificationToken` before the object is ever sent to the client.
3. **No Request Data Validation (Zod/Joi):**
   - *Issue:* There is zero validation on password strength, email format, or negative prices on the backend.
   - *Fix:* Introduce a middleware that uses `Zod` to validate `req.body` shapes before the request even reaches the controller.
4. **N+1 Query Risks (Missing Pagination):**
   - *Issue:* `getAllRestaurants` and `getOrders` fetch all matching documents at once. If the database grows to 10,000 orders, the server will crash trying to return them in a single JSON payload.
   - *Fix:* Implement pagination (e.g., `?page=1&limit=20`) using Mongoose `.skip()` and `.limit()`.

### 🔁 Redundant & Dead Code
1. **Duplicate JSON Body Parsers:**
   - *Issue:* `server/index.ts` registers both `bodyParser.json({ limit: "10mb" })` (line 20) and `express.json()` (line 22). Since Express 4.16+, `express.json()` is an alias for `bodyParser.json()`. This double-parsing is wasteful and confusing.
   - *Fix:* Remove `bodyParser` import and use only `express.json({ limit: "10mb" })`.
2. **Massive Commented-Out Code Blocks:**
   - *Issue:* `restaurant.model.ts` (lines 96–188), `menu.controller.ts` (lines 55–97, 199–351), and `restaurant.route.ts` (lines 17–28) all contain large blocks of commented-out legacy code — over 250 lines of dead code total.
   - *Fix:* Delete all commented-out code. Version control (Git) already preserves history.
3. **Debug `console.log` Statements in Production Code:**
   - *Issue:* `user.controller.ts` lines 16–18 contain debug logging (`console.log("REQ.BODY:", req.body)`, contact type/value logs) that should not ship to production.
   - *Fix:* Remove debug logs or replace with a structured logger (e.g. `winston` or `pino`) gated by `NODE_ENV`.

### 🔐 Security Hardening
1. **Insecure Verification Code Generation:**
   - *Issue:* `generateVerificationCode.ts` uses `Math.random()` which is not cryptographically secure. An attacker can predict outputs given enough samples.
   - *Fix:* Replace with `crypto.randomInt()` or `crypto.randomBytes()` for true randomness.
2. **Unused Cloudinary Response in `updateProfile`:**
   - *Issue:* In `user.controller.ts` line 249, `cloudResponse = await cloudinary.uploader.upload(profilePicture)` is called, but the result is never used. The original base64 string (`profilePicture`) is saved directly to MongoDB instead of `cloudResponse.secure_url`, meaning the database stores raw base64 strings instead of Cloudinary CDN URLs for profile pictures.
   - *Fix:* Replace `profilePicture` with `cloudResponse.secure_url` in the `updatedData` object.

### 🔀 Frontend ↔ Backend Contract Drift
1. **Type Mismatch in `CheckoutSessionRequest`:**
   - *Issue:* The frontend `orderType.ts` defines `deliveryDetails` with 6 fields (`name`, `email`, `contact`, `address`, `city`, `country`), but the backend type only expects 4 fields (`name`, `email`, `address`, `city`). The `contact` and `country` fields are sent by the frontend but silently dropped by the backend.
   - *Fix:* Align the backend `CheckoutSessionRequest` type and `Order.deliveryDetails` schema to include `contact` and `country`, or strip them from the frontend before sending.
2. **Search Controller Fallback to Regex Despite Text Index:**
   - *Issue:* The `Restaurant` model has a compound text index, but `searchRestaurant` controller still uses `$regex` queries with `$options: "i"` instead of `$text` queries. The text index is effectively unused for search, providing zero performance benefit.
   - *Fix:* Refactor the search controller to use `{ $text: { $search: searchText } }` with `{ score: { $meta: "textScore" } }` for sorting by relevance.

### 🐛 Frontend State & Logic Bugs
1. **`removeMenu` Store Sync Broken:**
   - *Issue:* In `useMenuStore.ts` line 97, the call to `useRestaurantStore.getState().removeMenuFromRestaurant(menuId)` is commented out. After deleting a menu item, the restaurant store still displays the deleted menu until the page is manually refreshed.
   - *Fix:* Uncomment the cross-store sync call. Verify `removeMenuFromRestaurant` is implemented in `useRestaurantStore`.
2. **Billing Discrepancy (Cart vs Stripe):**
   - *Issue:* `useCartStore` computes `getGrandTotal()` = items + ₹40 delivery + 5% tax. `CheckoutConfirmPage` shows `grandTotal = totalAmount + 40` (no tax in the UI total). The backend `createLineItems()` only sends item prices to Stripe. **The user sees a grand total of items + ₹40 + 5% tax, but Stripe only charges for items.**
   - *Fix:* Add a "Delivery Fee" and "Tax" `line_item` in the backend's `createLineItems()` function so Stripe charges the exact amount displayed to the user.
3. **`/order/status` Route is Unguarded:**
   - *Issue:* In `App.tsx` line 70–72, the `/order/status` route renders `<Success />` without any `<RouteGuard>`. An unauthenticated user can navigate directly to `/order/status` and see the success page with no order context.
   - *Fix:* Wrap the route in `<RouteGuard requirements={{ requireAuth: true, requireVerified: true }}>`.
4. **Admin Orders Currency Display Bug:**
   - *Issue:* In `admin/Orders.tsx` line 227, total amount is displayed as `$(order.totalAmount / 100).toFixed(2)` using dollar sign (`$`). The system is configured for INR (₹) and Stripe line items use `currency: "inr"`. Additionally, line 271 divides item prices by 100 again, double-converting since `totalAmount` from Stripe is already in paise.
   - *Fix:* Replace `$` with `₹` and verify whether the division by 100 is needed based on how `totalAmount` is stored post-webhook.
