# System Walkthrough

**Purpose:** Explain how the system actually works in practice. This should prove system behavior, not just describe it.

## 1. Request Lifecycle
A typical authenticated full-stack request lifecycle operates as follows:
1. **Client Interaction:** User clicks an action in the React UI. A Zustand store (e.g. `useCartStore`) aggregates data and fires an `axios` request.
2. **CORS & Preflight:** The Express server intercepts the request. The custom CORS middleware verifies if the origin is in `allowedOrigins` or matches the Vercel preview regex.
3. **Body Parsing:** The request passes through `bodyParser.json` or `multer` depending on the content type.
4. **Authentication (`isAuthenticated`):** For protected routes, the middleware checks `req.cookies.token`. If missing or invalid, it returns a 401. If valid, it decodes the JWT and sets `req.id` = `userId` for use by the controllers.
5. **Controller Execution:** The appropriate controller retrieves/mutates data via Mongoose and returns a JSON response.
6. **Client State Mutation:** The frontend receives the response, Zustand updates the local store, and `sonner` fires a success/error toast to the user.

## 2. Thread/Concurrency Model
- Node.js operates on a single-threaded Event Loop model.
- I/O operations such as MongoDB queries (`await User.findOne`), Stripe API calls, and Cloudinary uploads are asynchronous and non-blocking.
- Passwords are hashed using `bcrypt.hash` which is CPU-bound but executed asynchronously via worker threads internal to the `bcrypt` library to prevent blocking the main event loop.

## 3. Component Interactions
- **User & Mailtrap:** When a user signs up, the controller generates a verification token, saves the user to MongoDB, and then calls `sendVerificationEmail()`. If Mailtrap fails, the error is swallowed and the user is still created, proving a resilient but decoupled interaction.
- **Restaurant & Cloudinary:** When creating a restaurant, `multer` parses the incoming image file, the controller passes this file to `uploadImageOnCloudinary()`, which streams the buffer to Cloudinary. The resulting secure URL is saved in the MongoDB document.

## 4. Real Execution Flow (Stripe Webhook Example)
To prove system behavior, here is the execution flow of an order confirmation:
1. The user pays successfully on the Stripe Checkout page.
2. Stripe sends a POST request to `/api/v1/order/webhook` with a JSON payload and a `stripe-signature` header.
3. `stripe.webhooks.constructEvent` uses the `WEBHOOK_ENDPOINT_SECRET` to cryptographically verify the signature using the raw payload.
4. The system extracts the `orderId` from `session.metadata.orderId`.
5. The system finds the order in MongoDB: `Order.findById(orderId)`.
6. The system updates `order.totalAmount` and sets `order.status = "confirmed"`.
7. The system saves the document and responds with HTTP 200 to Stripe, acknowledging receipt.

## 5. Frontend Authentication Lifecycle
1. **Initialization:** On `App.tsx` mount, `useUserStore.checkAuthentication()` fires an API call to the `/check-auth` backend route.
2. **Hydration:** If the HTTP-Only cookie is valid, the backend responds with the `user` object. Zustand hydrates the `user` state and sets `isAuthenticated` to true.
3. **Logout Safety:** If a user clicks Logout, `axios.post('/logout')` deletes the backend cookie. Crucially, the frontend then manually purges all `localStorage` caches (`cart-store`, `theme-store`, etc.) and sets a `justLoggedOut` flag to prevent the `App.tsx` global effect from instantly trying to auto-reauthenticate them using stale memory data.

## 6. End-to-End Checkout Data Flow
This traces the complete user journey from adding a menu item to receiving a confirmed order:
1. **Browse:** User navigates to `/restaurant/:id`. `RestaurantDetail.tsx` calls `getSingleRestaurant(id)` → backend `GET /api/v1/restaurant/:id` → Mongoose `.findById().populate("menus")` → returns restaurant + menus.
2. **Add to Cart:** User clicks "Add to Cart" on `AvailableMenu.tsx`. `useCartStore.addToCart(item, restaurantId, restaurantName)` checks for cross-restaurant conflicts via `window.confirm()`. If same restaurant, item is pushed to `cart[]` array with `quantity: 1`.
3. **Cart Review:** User navigates to `/cart`. `Cart.tsx` reads `useCartStore.cart` and renders a table. "Proceed to Checkout" opens the `CheckoutConfirmPage` dialog.
4. **Delivery Form:** `CheckoutConfirmPage` pre-fills the form from `useUserStore.user` (name, email, contact, address, city, country). User confirms details.
5. **Checkout Trigger:** `checkoutHandler()` builds a `CheckoutSessionRequest` payload including `cartItems`, `deliveryDetails`, and `restaurantId`. It calls `useOrderStore.createCheckoutSession(payload)`.
6. **Order Store → Backend:** `useOrderStore` appends `frontendOrigin: window.location.origin` to the payload and fires `POST /api/v1/order/checkout/create-checkout-session`.
7. **Backend Processing:** `createCheckoutSession()` creates an `Order` document with status `"pending"`, maps `cartItems` to Stripe `line_items` (price × 100 for paise), and creates a Stripe session with `success_url` and `cancel_url` using the dynamic `frontendOrigin`.
8. **Redirect:** Frontend receives `session.url` and executes `window.location.href = session.url`, redirecting the user to Stripe's hosted checkout page.
9. **Payment → Webhook:** After payment, Stripe fires `POST /api/v1/order/webhook`. Backend verifies the signature, updates `order.totalAmount` and `order.status = "confirmed"`.
10. **Success:** Stripe redirects the user to `/order/status` (`Success.tsx`).

## 7. Cart ↔ Restaurant Interaction Model
- **Single-Restaurant Lock:** The cart enforces that all items belong to one restaurant. Attempting to add an item from a different restaurant triggers a browser `confirm()` dialog. Accepting clears the entire cart and replaces it with the new item.
- **State Auto-Purge:** When the last item is removed (via decrement or delete), the cart automatically clears `restaurantId`, `restaurantName`, and `restaurantImage`.
- **Persistence:** The entire cart (including restaurant metadata) survives page reloads via `localStorage` persistence under key `"cart-store"`.

## 8. Theme System
- `useThemeStore` manages a `"light" | "dark"` toggle.
- `setTheme()` directly mutates the `<html>` root element's classList (`root.classList.add(theme)`), enabling TailwindCSS `dark:` variants instantly.
- `initializeTheme()` runs on App mount, reads `localStorage.getItem("vite-ui-theme")`, and applies it to the DOM before the first paint.
- **Dual Persistence:** The theme is stored in *both* the Zustand persist layer (key `"theme-store"`) and a standalone `localStorage` key (`"vite-ui-theme"`). This redundancy ensures the theme survives even if the Zustand store is purged during logout.

## 9. Admin Order State Machine
The `admin/Orders.tsx` component provides restaurant owners with a visual state machine for order management:
1. **Fetch:** `useRestaurantStore.getRestaurantOrders()` calls `GET /api/v1/restaurant/order`, which finds the restaurant by `req.id`, then fetches `Order.find({ restaurant: restaurant._id }).populate("restaurant").populate("user")` sorted by `createdAt: -1`.
2. **Dashboard Stats:** The UI computes real-time counts for Pending, Preparing (confirmed + preparing), Delivery, and Completed statuses by filtering the orders array in-memory.
3. **Status Update:** A `<Select>` dropdown triggers `handleStatusChange(orderId, newStatus)` → `useRestaurantStore.updateRestaurantOrder()` → `PUT /api/v1/restaurant/order/:orderId/status` → `Order.findById().save()`.
4. **Status Enum:** `pending` → `confirmed` → `preparing` → `outfordelivery` → `delivered`. The UI provides color-coded badges and icons for each status.

