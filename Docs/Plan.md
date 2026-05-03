# Master Project Plan: ZaikaGhar

**Purpose:** The overarching roadmap and execution strategy for the ZaikaGhar full-stack food delivery platform. This document tracks high-level phases from inception to production deployment.

---

## 1. Executive Summary
ZaikaGhar is an enterprise-grade, MERN-stack (MongoDB, Express, React, Node.js) application written in TypeScript. It features a microservice-ready backend and a highly responsive, Zustand-managed React frontend. The application bridges four primary domains: Identity (Auth), Vendor (Restaurant Management), Catalog (Menus), and Payments (Stripe Checkout).

---

## 2. Current State of the Project
**Status:** `Phase 3: Refinement & Technical Debt`
- **Backend:** 100% structurally complete. APIs for Auth, Restaurants, Menus, and Orders are live and communicating with Stripe, Cloudinary, and Mailtrap.
- **Frontend:** UI structurally complete. React Router v7 configured with protected `RouteGuards`. State management is fully decoupled using `Zustand` stores (`useUserStore`, `useCartStore`, etc.). Radix UI / Tailwind forms the design system.
- **Integration:** The client is successfully consuming the backend APIs.

---

## 3. Execution Phases

### Phase 1: Foundation (✅ Completed)
- [x] Initialize Node.js/Express backend with TypeScript.
- [x] Configure Mongoose and MongoDB Atlas schemas.
- [x] Initialize React/Vite frontend with TailwindCSS.
- [x] Setup global routing structure (`createBrowserRouter`).

### Phase 2: Core Feature Implementation (✅ Completed)
- [x] **Authentication:** JWT HttpOnly cookie flow, Bcrypt hashing, Mailtrap email verification.
- [x] **Frontend Auth:** Login, Signup, Forgot/Reset Password, and `RouteGuard` logic.
- [x] **Vendor Dashboard:** Admin pages to manage Restaurant profiles and Menus (`AddMenu.tsx`).
- [x] **Consumer Flow:** `HereSection`, `SearchPage`, `RestaurantDetail`, and `Cart`.
- [x] **Payment Gateway:** Stripe Checkout Session generation and asynchronous Webhook handling.

### Phase 3: Refinement & Technical Debt (🔄 In-Progress)
*See `project-tracker.md` for the ultra-detailed technical debt backlog.*
- [ ] **Billing Discrepancy Fix (CRITICAL):** The frontend UI shows items + ₹40 delivery + 5% tax, but the backend `createCheckoutSession` only bills Stripe for the `cartItems`. Delivery fee and tax must be added as Stripe `line_items`.
- [x] **Dynamic Webhook Callbacks:** Frontend now passes `window.location.origin` as `frontendOrigin` during checkout so the Stripe success redirect dynamically supports Vercel preview branches.
- [ ] **Validation:** Introduce `Zod` validation on backend controllers (currently only used in frontend).
- [ ] **Error Handling:** Replace repetitive `try-catch` blocks with a global `asyncHandler` middleware.
- [ ] **Memory Optimization:** Refactor `multer` to pipe streams directly to Cloudinary instead of buffering 5MB files in Node.js RAM.
- [ ] **Data Integrity:** Implement "Soft Deletes" for Menus/Restaurants to protect historical order data.
- [ ] **Bug Fixes:** Isolate the Stripe `/webhook` from the global `express.json()` parser to prevent cryptographic signature failures.
- [ ] **Profile Picture Bug:** `updateProfile` uploads to Cloudinary but saves raw base64 to DB instead of the CDN URL.
- [ ] **Menu Delete Sync Bug:** `useMenuStore.removeMenu()` doesn't sync with `useRestaurantStore`, causing stale menu display.
- [ ] **Unguarded Route:** `/order/status` is accessible without authentication. Wrap in `<RouteGuard>`.
- [ ] **Currency Display Bug:** `admin/Orders.tsx` displays prices in `$` (dollars) instead of `₹` (INR).
- [ ] **Dead Code Cleanup:** Remove ~250 lines of commented-out legacy code across `restaurant.model.ts`, `menu.controller.ts`, and `restaurant.route.ts`.
- [ ] **Duplicate Body Parser:** Remove redundant `express.json()` call since `bodyParser.json()` is already registered.

### Phase 4: DevOps & Production Deployment (⏳ Pending)
- [ ] **Environment Variables:** Audit and securely store all production keys (Stripe Live, Mailtrap Prod, Cloudinary).
- [ ] **Frontend Hosting:** Deploy the Vite SPA to Vercel (CORS regex `^https:\/\/zaika-ghar-[a-zA-Z0-9\-]+\.vercel\.app$` is already configured).
- [ ] **Backend Hosting:** Deploy the Express server to Render, Railway, or AWS EC2.
- [ ] **Domain Setup:** Map the custom domain, ensure SSL/TLS certificates, and configure Mailtrap sender domain authentication to prevent emails from going to spam.

---

## 4. Future Scope (Post-Launch)
- Real-time order tracking via WebSockets (Socket.io) to replace standard polling.
- Advanced Admin analytics dashboard (revenue graphs, popular items).
- Mobile application using React Native sharing the exact same backend API.
