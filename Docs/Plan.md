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
- [x] **Billing Discrepancy Fix (CRITICAL):** Synced Stripe line items with frontend fees (₹40 delivery + 5% tax).
- [x] **Dynamic Webhook Callbacks:** Frontend now passes `window.location.origin` as `frontendOrigin` during checkout.
- [ ] **Validation:** Introduce `Zod` validation on backend controllers (currently only used in frontend).
- [x] **Error Handling:** Implemented a global error handling middleware in `server/index.ts`.
- [ ] **Memory Optimization:** Refactor `multer` to pipe streams directly to Cloudinary instead of buffering 5MB files in Node.js RAM.
- [ ] **Data Integrity:** Implement "Soft Deletes" for Menus/Restaurants to protect historical order data.
- [x] **Bug Fixes:** Isolated the Stripe `/webhook` from the global parser and ensured correct route ordering.
- [x] **Profile Picture Bug:** Fixed `updateProfile` to save the Cloudinary CDN URL instead of raw base64.
- [x] **Menu Delete Sync Bug:** Enabled cross-store synchronization in `useMenuStore.ts`.
- [x] **Unguarded Route:** Wrapped `/order/status` in `<RouteGuard>`.
- [x] **Currency Display Bug:** Updated `admin/Orders.tsx` to use `₹` and corrected the division logic.
- [x] **Dead Code Cleanup:** Purged ~500 lines of dead code and production debug logs.
- [x] **Duplicate Body Parser:** Consolidated to `express.json({ limit: "10mb" })`.
- [x] **Search Performance:** Refactored to use MongoDB Text Indexing.
- [x] **Insecure Codes:** Switched to `crypto.randomInt` for OTP generation.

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
