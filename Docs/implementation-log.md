# Implementation Log

**Purpose:** Track actual code-level progress and changes aligned with plans.

**References:**
* `plan.md`
* `execution-plan.md`
* `architecture.md`

## Format Template

* **Features implemented:**
* **Architectural changes:**
* **Deviations from plan:**
* **Compatibility fixes:**
* **Setup/runtime fixes:**

---

## Log Entries

### Backend Implementation Scan (Extracted)

* **Features implemented:**
  - **Auth & Identity:** Signup, Login (JWT signed with 7-day expiration `expiresIn: "7d"` in HTTP-only cookies), Logout, Email Verification (Mailtrap), Forgot/Reset Password, Profile Update with Cloudinary image upload (Base64 dataURI parsing).
  - **Restaurant Management:** Create/Update restaurant, fetch owner's restaurant, search restaurants (compound text indexing + dynamic `$or` logic combining URL `searchText` and query `searchQuery`), fetch single restaurant with populated menus, update order statuses (`pending` to `delivered`), view incoming orders.
  - **Menu Management:** Add, Edit, Delete menus. Automatic linking/unlinking of Menu Object IDs to the owner's Restaurant document using safe `.toString()` matching.
  - **Order Processing:** Fetch user's orders, create Stripe Checkout session (calculating `line_items` from DB multiplying price by 100 for `unit_amount`), raw-body Stripe Webhook for async payment confirmation (`checkout.session.completed`).
  - **Infrastructure/Utils:** Cloudinary uploader (5MB multer limit), Mailtrap HTML templates (ZaikaGhar branding), JWT generator, Multer memory storage configuration.

* **Architectural changes:**
  - Introduced text indexing on the `Restaurant` model (`restaurantName`, `cuisines`, `city`, `country`) to enable optimized search without heavy regex queries.
  - Adapted Stripe Webhook to use `express.raw` payload for correct cryptographic signature verification.
  - Added dynamic origin checking in CORS to support Vercel preview environments (`/^https:\/\/zaika-ghar-[a-zA-Z0-9\-]+\.vercel\.app$/`).

* **Deviations from plan:**
  - Handled Mailtrap email failures gracefully during `signup`; if Mailtrap rate limits or fails, the user is still created in the database to prevent catastrophic blocking.

* **Compatibility fixes:**
  - Configured `bodyParser.json` and `express.urlencoded` with `limit: "10mb"` to accommodate large base64 profile pictures and menu images.

* **Setup/runtime fixes:**
  - `cookieConfig` tailored for cross-origin authentication (`sameSite: "none"`, `secure: true`) to allow frontend (localhost or Vercel) to interact with the backend API.

### Frontend Implementation Scan (Extracted)

* **Features implemented:**
  - **Global State Management:** Completely decoupled state using `Zustand`. Created isolated stores: `useUserStore` (auth/profile), `useRestaurantStore` (search/admin menus), `useCartStore` (checkout), and `useOrderStore` (Stripe session generation).
  - **Routing & Guards:** Integrated `react-router-dom` v7 `createBrowserRouter`. Built a highly robust `<RouteGuard />` component that checks `isAuthenticated`, `isVerified`, and `requireAdmin` props before allowing access to protected views.
  - **Component Library:** Customized Shadcn UI (Radix UI + TailwindCSS) components for high accessibility (Dialogs, Accords, Dropdowns).
  - **Admin Dashboard:** Built dedicated views (`admin/Restaurant.tsx`, `admin/AddMenu.tsx`, `admin/Orders.tsx`) for restaurant owners to update statuses from `pending` to `delivered`.
  - **Cart & Checkout Flow:** Integrated `useCartStore` with a `CheckoutConfirmPage` overlay that aggregates item prices and triggers Stripe session creation.

* **Architectural changes:**
  - Implemented `localStorage` persistence middleware in Zustand stores (`persist(..., { storage: createJSONStorage(() => localStorage) })`) to survive page reloads without refetching the API continuously.
  - Implemented a `justLoggedOut` safety flag inside `useUserStore.ts` to prevent a race condition where the global `App.tsx` effect attempts to re-authenticate a user immediately after they click logout and their cookie is purged.

* **Deviations from plan:**
  - Shifted away from React Context API entirely in favor of Zustand, significantly reducing boilerplate and React reconciliation re-renders.

* **Compatibility fixes:**
  - Configured `axios.defaults.withCredentials = true` globally in all stores to ensure the browser strictly attaches the HTTP-Only JWT cookie on every request to the backend.

* **Setup/runtime fixes:**
  - Developed a comprehensive cleanup routine inside `logout` that manually purges `user-store`, `cart-store`, and `restaurant-store` from `localStorage` to prevent data leakage between different users logging in on the same machine.
