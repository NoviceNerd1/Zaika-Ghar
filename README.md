<div align="center">

# 🍽️ ZaikaGhar

### *Enterprise-Grade Full-Stack Food Delivery Platform*

[![Live Demo](https://img.shields.io/badge/🌐_Live_Demo-zaika--ghar.vercel.app-FF6B35?style=for-the-badge)](https://zaika-ghar.vercel.app/)
[![Backend API](https://img.shields.io/badge/🔗_API_Server-zaika--ghar.onrender.com-4A90D9?style=for-the-badge)](https://zaika-ghar.onrender.com)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.8-3178C6?style=for-the-badge&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![React](https://img.shields.io/badge/React-19-61DAFB?style=for-the-badge&logo=react&logoColor=black)](https://react.dev/)
[![Node.js](https://img.shields.io/badge/Node.js-24-339933?style=for-the-badge&logo=node.js&logoColor=white)](https://nodejs.org/)
[![MongoDB](https://img.shields.io/badge/MongoDB-Atlas-47A248?style=for-the-badge&logo=mongodb&logoColor=white)](https://www.mongodb.com/)

**A production-ready, TypeScript-first food delivery platform featuring secure JWT authentication, Stripe payments with webhook verification, real-time order management, and a responsive dark/light mode UI.**

[Live Demo](https://zaika-ghar.vercel.app/) · [API Endpoint](https://zaika-ghar.onrender.com) · [Documentation](./Docs/)

</div>

---

## 📋 Table of Contents

- [Features](#-features)
- [Tech Stack](#-tech-stack)
- [Architecture Overview](#-architecture-overview)
- [Project Structure](#-project-structure)
- [Getting Started](#-getting-started)
- [Environment Variables](#-environment-variables)
- [API Reference](#-api-reference)
- [Documentation](#-documentation)
- [Screenshots](#-screenshots)
- [License](#-license)

---

## ✨ Features

### 🔐 Authentication & Security
- JWT-based stateless authentication with **HttpOnly**, **Secure**, **SameSite** cookies
- Email verification via **Mailtrap** with alphanumeric OTP codes
- Password reset flow with **crypto-secure** hex tokens (40 bytes, 1-hour TTL)
- Dynamic CORS with regex-based Vercel preview deployment support

### 🍕 Consumer Experience
- **Smart Search** — Debounced real-time restaurant search across name, cuisine, city & country
- **Cuisine Filtering** — Multi-select cuisine filters with compound MongoDB text indexes
- **Single-Restaurant Cart** — Cart isolation enforces items from one restaurant at a time
- **Stripe Checkout** — Secure payment processing with hosted checkout page & webhook confirmation
- **Order Tracking** — 5-stage order lifecycle: `Pending → Confirmed → Preparing → Out for Delivery → Delivered`

### 👨‍🍳 Restaurant Owner Dashboard
- Full restaurant CRUD with Cloudinary-hosted banners
- Menu item management (add, edit, delete) with live image uploads
- Real-time order management with status update controls
- Dashboard analytics showing counts per order status

### 🎨 UI/UX
- **Dark/Light Mode** — Instant toggle with dual-persistence (Zustand + localStorage)
- **Responsive Design** — Mobile-first layouts using TailwindCSS 4
- **Component Library** — Radix UI primitives (Dialog, Select, Dropdown, Tabs, etc.)
- **Toast Notifications** — Sonner-powered feedback for every user action
- **Loading States** — Contextual loading screens with gradient animations

---

## 🛠️ Tech Stack

### Frontend
| Technology | Purpose |
|---|---|
| **React 19** | UI library with latest concurrent features |
| **Vite 7** | Build tool & dev server (HMR) |
| **TypeScript 5.8** | Static type safety |
| **Zustand 5** | Lightweight state management with localStorage persistence |
| **React Router 7** | Client-side routing with route guards |
| **TailwindCSS 4** | Utility-first CSS framework |
| **Radix UI** | Accessible, unstyled component primitives |
| **Zod 4** | Schema-based form validation |
| **Axios** | HTTP client with cookie credentials |
| **Sonner** | Toast notification system |
| **Lucide React** | Icon library |

### Backend
| Technology | Purpose |
|---|---|
| **Node.js 24** | JavaScript runtime |
| **Express 4** | REST API framework |
| **TypeScript 5.9** | Static type safety |
| **Mongoose 8** | MongoDB ODM with schema validation |
| **JWT** | Stateless authentication tokens (7-day TTL) |
| **Bcrypt.js** | Password hashing (10 salt rounds) |
| **Stripe 18** | Payment processing & webhook events |
| **Cloudinary** | Image CDN & blob storage |
| **Mailtrap** | Transactional email service |
| **Multer** | Multipart file upload middleware |

---

## 🏗️ Architecture Overview

ZaikaGhar follows a **stateless, N-Tier Monolithic REST Architecture** with a decoupled SPA frontend.

```
┌─────────────────────────────────────────────────────────────────┐
│                        CLIENT TIER                              │
│  React 19 + Vite SPA (Vercel)                                  │
│  ┌──────────┐ ┌──────────┐ ┌──────────┐ ┌──────────────────┐   │
│  │ Zustand   │ │ React    │ │ Zod      │ │ RouteGuard       │   │
│  │ Stores x6 │ │ Router 7 │ │ Schemas  │ │ (Auth FSM)       │   │
│  └──────────┘ └──────────┘ └──────────┘ └──────────────────┘   │
└───────────────────────── HTTPS / REST ──────────────────────────┘
                              │
┌─────────────────────────────▼───────────────────────────────────┐
│                      API GATEWAY TIER                           │
│  Express.js (Render)                                            │
│  ┌──────────┐ ┌──────────┐ ┌──────────┐ ┌──────────────────┐   │
│  │ CORS     │ │ Cookie   │ │ JWT Auth │ │ Multer           │   │
│  │ Middleware│ │ Parser   │ │ Middleware│ │ (5MB memory cap) │   │
│  └──────────┘ └──────────┘ └──────────┘ └──────────────────┘   │
│  ┌──────────────────────────────────────────────────────────┐   │
│  │          Controllers (User, Restaurant, Menu, Order)     │   │
│  └──────────────────────────────────────────────────────────┘   │
└──────────┬──────────┬───────────────┬───────────┬───────────────┘
           │          │               │           │
     ┌─────▼──┐  ┌────▼────┐   ┌─────▼────┐ ┌────▼─────┐
     │MongoDB │  │ Stripe  │   │Cloudinary│ │ Mailtrap │
     │ Atlas  │  │ Payments│   │  CDN     │ │  Email   │
     └────────┘  └─────────┘   └──────────┘ └──────────┘
```

### Domain-Driven Design
The backend is organized around **4 bounded contexts**:

| Domain | Entity | Responsibilities |
|---|---|---|
| **Identity & Access** | `User` | Registration, login, email verification, password reset, profile management |
| **Vendor Management** | `Restaurant` | CRUD operations, search with text indexing, owner-to-restaurant 1:1 mapping |
| **Catalog** | `Menu` | Item lifecycle, Cloudinary image uploads, parent restaurant sync |
| **Order & Payment** | `Order` | Stripe checkout sessions, webhook-driven status updates, order history |

### State Management
6 Zustand stores with `localStorage` persistence:

| Store | Key | What It Manages |
|---|---|---|
| `useUserStore` | `user-store` | Auth state, user profile, login/logout lifecycle |
| `useCartStore` | `cart-store` | Cart items, single-restaurant enforcement, billing computations |
| `useRestaurantStore` | `restaurant-store` | Restaurant CRUD, search results, order management |
| `useMenuStore` | `menu-store` | Menu CRUD with cross-store sync to restaurant store |
| `useOrderStore` | `order-store` | Checkout session creation, order history |
| `useThemeStore` | `theme-store` | Dark/light mode toggle with DOM class mutation |

---

## 📁 Project Structure

```
Zaika-Ghar/
├── client/                          # React Frontend (Vite)
│   └── src/
│       ├── admin/                   # Admin dashboard pages
│       │   ├── AddMenu.tsx          # Menu creation form
│       │   ├── EditMenu.tsx         # Menu editing form
│       │   ├── Orders.tsx           # Order management dashboard
│       │   └── Restaurant.tsx       # Restaurant profile management
│       ├── auth/                    # Authentication pages
│       │   ├── Login.tsx
│       │   ├── Signup.tsx
│       │   ├── ForgotPassword.tsx
│       │   ├── ResetPassword.tsx
│       │   ├── VerifyEmail.tsx
│       │   └── RouteGuard.tsx       # Auth-based route protection
│       ├── components/              # Shared UI components
│       │   ├── Cart.tsx
│       │   ├── CheckoutConfirmPage.tsx
│       │   ├── HereSection.tsx      # Landing page hero
│       │   ├── Navbar.tsx
│       │   ├── RestaurantDetail.tsx
│       │   ├── SearchPage.tsx
│       │   ├── Success.tsx
│       │   └── ui/                  # Radix UI primitives (shadcn)
│       ├── hooks/                   # Custom React hooks
│       │   ├── useAuthGuard.ts      # 5-status auth FSM
│       │   └── useDebounce.ts       # Generic debounce hook
│       ├── schema/                  # Zod validation schemas
│       │   ├── userSchema.ts
│       │   ├── restaurantSchema.ts
│       │   └── menuSchema.ts
│       ├── store/                   # Zustand state stores
│       │   ├── useUserStore.ts
│       │   ├── useCartStore.ts
│       │   ├── useRestaurantStore.ts
│       │   ├── useMenuStore.ts
│       │   ├── useOrderStore.ts
│       │   └── useThemeStore.ts
│       ├── types/                   # TypeScript type definitions
│       ├── layout/MainLayout.tsx    # App shell (Navbar + Outlet + Footer)
│       └── App.tsx                  # Router config & bootstrap
│
├── server/                          # Express Backend (Node.js)
│   ├── controllers/                 # Route handlers
│   │   ├── user.controller.ts       # Auth & profile logic
│   │   ├── restaurant.controller.ts # Restaurant CRUD & search
│   │   ├── menu.controller.ts       # Menu CRUD with Cloudinary
│   │   └── order.controller.ts      # Stripe checkout & webhooks
│   ├── models/                      # Mongoose schemas
│   │   ├── user.model.ts
│   │   ├── restaurant.model.ts
│   │   ├── menu.model.ts
│   │   └── order.model.ts
│   ├── routes/                      # Express route definitions
│   ├── middlewares/
│   │   ├── isAuthenticated.ts       # JWT verification middleware
│   │   └── multer.ts                # File upload config (5MB cap)
│   ├── utils/                       # Utility modules
│   │   ├── generateToken.ts         # JWT + cookie issuance
│   │   ├── generateVerificationCode.ts
│   │   ├── cookieConfig.ts          # Centralized cookie policy
│   │   ├── imageUpload.ts           # Multer → Cloudinary pipeline
│   │   └── cloudinary.ts            # Cloudinary SDK config
│   ├── mailtrap/                    # Email templates & client
│   │   ├── mailtrap.ts              # Mailtrap SDK setup
│   │   ├── email.ts                 # Email dispatch functions
│   │   └── htmlEmail.ts             # HTML template generators
│   ├── db/connectDB.ts              # MongoDB connection
│   └── index.ts                     # Server entry point
│
└── Docs/                            # Enterprise documentation
    ├── Plan.md                      # Master project roadmap
    ├── Architecture.md              # HLD, LLD, system design
    ├── DB-Schema.md                 # Database schema reference
    ├── API-Spec.md                  # API endpoint specification
    ├── final-system.md              # Single source of truth
    ├── system-walkthrough.md        # Behavioral walkthroughs
    ├── project-tracker.md           # Tech debt & improvement backlog
    ├── implementation-log.md        # Change history
    └── error-log.md                 # Resolved issues log
```

---

## 🚀 Getting Started

### Prerequisites

- **Node.js** ≥ 18.x
- **npm** ≥ 9.x
- **MongoDB Atlas** account (or local MongoDB instance)
- **Stripe** account (for payment processing)
- **Cloudinary** account (for image hosting)
- **Mailtrap** account (for transactional emails)

### 1. Clone the Repository

```bash
git clone https://github.com/your-username/Zaika-Ghar.git
cd Zaika-Ghar
```

### 2. Install Dependencies

```bash
# Install server dependencies
cd server
npm install

# Install client dependencies
cd ../client
npm install
```

### 3. Configure Environment Variables

Create `.env` files in both `server/` and `client/` directories:

**`server/.env`**
```env
# Server
PORT=8080
NODE_ENV=development

# Database
MONGO_URI=mongodb+srv://<username>:<password>@cluster.mongodb.net/zaika-ghar

# Authentication
SECRET_KEY=your_jwt_secret_key_here

# Frontend URL (for CORS & email links)
FRONTEND_URL=http://localhost:5173

# Stripe
STRIPE_SECRET_KEY=sk_test_xxxxxxxxxxxx
WEBHOOK_ENDPOINT_SECRET=whsec_xxxxxxxxxxxx

# Cloudinary
CLOUD_NAME=your_cloud_name
API_KEY=your_api_key
API_SECRET=your_api_secret

# Mailtrap
MAILTRAP_API_TOKEN=your_mailtrap_token
```

**`client/.env`**
```env
VITE_API_URL=http://localhost:8080
```

### 4. Run the Development Servers

```bash
# Terminal 1 — Start the backend
cd server
npm run dev
# Server starts on http://localhost:8080

# Terminal 2 — Start the frontend
cd client
npm run dev
# Client starts on http://localhost:5173
```

### 5. Build for Production

```bash
# Build the backend
cd server
npm run build        # Compiles TypeScript → dist/
npm start            # Runs node dist/index.js

# Build the frontend
cd client
npm run build        # Compiles TypeScript + Vite → dist/
npm run preview      # Preview production build locally
```

---

## 🔐 Environment Variables

### Server Variables

| Variable | Required | Description |
|---|:---:|---|
| `PORT` | ✅ | Server port (default: `3000`) |
| `NODE_ENV` | ✅ | `development` or `production` |
| `MONGO_URI` | ✅ | MongoDB Atlas connection string |
| `SECRET_KEY` | ✅ | JWT signing secret |
| `FRONTEND_URL` | ✅ | Frontend origin for CORS & email links |
| `STRIPE_SECRET_KEY` | ✅ | Stripe secret key |
| `WEBHOOK_ENDPOINT_SECRET` | ✅ | Stripe webhook signing secret |
| `CLOUD_NAME` | ✅ | Cloudinary cloud name |
| `API_KEY` | ✅ | Cloudinary API key |
| `API_SECRET` | ✅ | Cloudinary API secret |
| `MAILTRAP_API_TOKEN` | ✅ | Mailtrap API token |

### Client Variables

| Variable | Required | Description |
|---|:---:|---|
| `VITE_API_URL` | ✅ | Backend API base URL |

---

## 📡 API Reference

All endpoints are prefixed with `/api/v1`.

### Authentication (`/user`)
| Method | Endpoint | Auth | Description |
|:---:|---|:---:|---|
| `POST` | `/signup` | ❌ | Register a new user |
| `POST` | `/login` | ❌ | Login & receive JWT cookie |
| `POST` | `/logout` | ✅ | Clear auth cookie |
| `POST` | `/verify-email` | ✅ | Verify email with OTP code |
| `POST` | `/forgot-password` | ❌ | Send password reset email |
| `PUT` | `/reset-password/:token` | ❌ | Reset password with token |
| `GET` | `/check-auth` | ✅ | Validate current session |
| `PUT` | `/update-profile` | ✅ | Update user profile & picture |

### Restaurant (`/restaurant`)
| Method | Endpoint | Auth | Description |
|:---:|---|:---:|---|
| `POST` | `/` | ✅ | Create a restaurant |
| `GET` | `/` | ✅ | Get current user's restaurant |
| `PUT` | `/` | ✅ | Update restaurant details |
| `GET` | `/search/all` | ❌ | Get all restaurants (with filters) |
| `GET` | `/search/:searchText` | ❌ | Search restaurants |
| `GET` | `/:id` | ❌ | Get single restaurant + menus |
| `GET` | `/order` | ✅ | Get restaurant's orders |
| `PUT` | `/order/:orderId/status` | ✅ | Update order status |

### Menu (`/menu`)
| Method | Endpoint | Auth | Description |
|:---:|---|:---:|---|
| `POST` | `/` | ✅ | Add a menu item |
| `PUT` | `/:id` | ✅ | Edit a menu item |
| `DELETE` | `/:id` | ✅ | Delete a menu item |

### Order (`/order`)
| Method | Endpoint | Auth | Description |
|:---:|---|:---:|---|
| `GET` | `/` | ✅ | Get user's order history |
| `POST` | `/checkout/create-checkout-session` | ✅ | Create Stripe checkout session |
| `POST` | `/webhook` | ❌ | Stripe webhook receiver |

> 📖 For the complete API specification with request/response schemas, see [`Docs/API-Spec.md`](./Docs/API-Spec.md).

---

## 📚 Documentation

The `Docs/` directory contains a comprehensive enterprise documentation suite:

| Document | Description |
|---|---|
| [`Plan.md`](./Docs/Plan.md) | Master project roadmap with 4-phase execution plan |
| [`Architecture.md`](./Docs/Architecture.md) | HLD/LLD with Mermaid diagrams, DDD analysis, store catalog |
| [`DB-Schema.md`](./Docs/DB-Schema.md) | Complete Mongoose schema field-level documentation |
| [`API-Spec.md`](./Docs/API-Spec.md) | Full API endpoint specification |
| [`final-system.md`](./Docs/final-system.md) | Single source of truth — architecture decisions & security model |
| [`system-walkthrough.md`](./Docs/system-walkthrough.md) | End-to-end behavioral walkthroughs (checkout flow, auth lifecycle) |
| [`project-tracker.md`](./Docs/project-tracker.md) | Technical debt backlog & improvement tracker |

---

## 🌐 Live Demo

| Service | URL |
|---|---|
| **Frontend (Vercel)** | [https://zaika-ghar.vercel.app](https://zaika-ghar.vercel.app/) |
| **Backend API (Render)** | [https://zaika-ghar.onrender.com](https://zaika-ghar.onrender.com) |

> **Note:** The Render free tier may cold-start the backend after inactivity. Please allow ~30 seconds for the first request to respond.

---

## 🤝 Contributing

1. Fork the repository
2. Create your feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'feat: add amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

---

## 📄 License

This project is open source and available under the [MIT License](LICENSE).

---

<div align="center">

**Built with ❤️ by Rishi**

*If you found this project helpful, give it a ⭐!*

</div>
