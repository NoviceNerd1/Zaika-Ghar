# API Specification

**Purpose:** Comprehensive list of the RESTful API endpoints available in the ZaikaGhar backend.

---

## 1. Identity & Access Management (User)
**Base URL:** `/api/v1/user`

| Method | Endpoint | Description | Auth Required |
|--------|----------|-------------|---------------|
| `POST` | `/signup` | Creates a new user, sends verification email. | No |
| `POST` | `/login` | Authenticates user, sets Http-Only JWT cookie. | No |
| `POST` | `/logout` | Clears the JWT cookie. | Yes |
| `POST` | `/verify-email` | Validates the 6-character code sent via Mailtrap. | Yes |
| `POST` | `/forgot-password` | Generates reset token and emails it. | No |
| `POST` | `/reset-password/:token`| Updates user password using reset token. | No |
| `GET`  | `/check-auth` | Validates JWT and returns current user profile. | Yes |
| `PUT`  | `/profile/update` | Updates profile data (and Cloudinary picture). | Yes |

---

## 2. Vendor Management (Restaurant)
**Base URL:** `/api/v1/restaurant`

| Method | Endpoint | Description | Auth Required |
|--------|----------|-------------|---------------|
| `POST` | `/` | Creates a restaurant for the logged-in user. | Yes |
| `GET`  | `/` | Fetches the logged-in user's owned restaurant. | Yes |
| `PUT`  | `/` | Updates the logged-in user's restaurant details. | Yes |
| `GET`  | `/order` | Fetches all incoming orders for the restaurant. | Yes |
| `PUT`  | `/order/:orderId/status`| Updates an order's status (e.g. to `delivered`).| Yes |
| `GET`  | `/search/all` | Fetches all restaurants (feed view). | No |
| `GET`  | `/search/:searchText` | Searches restaurants via compound text index. | No |
| `GET`  | `/:id` | Fetches a specific restaurant and populates menus. | No |

---

## 3. Catalog Management (Menu)
**Base URL:** `/api/v1/menu`

| Method | Endpoint | Description | Auth Required |
|--------|----------|-------------|---------------|
| `POST` | `/` | Creates a menu item and pushes ID to Restaurant. | Yes |
| `PUT`  | `/:id` | Updates specific menu item. | Yes |
| `DELETE`| `/:id` | Deletes a menu item and pulls ID from Restaurant. | Yes |

---

## 4. Order & Payments Processing
**Base URL:** `/api/v1/order`

| Method | Endpoint | Description | Auth Required |
|--------|----------|-------------|---------------|
| `GET`  | `/` | Fetches order history for the logged-in consumer. | Yes |
| `POST` | `/checkout/create-checkout-session`| Generates Stripe Checkout Session URL. | Yes |
| `POST` | `/webhook` | Stripe Asynchronous Webhook (Raw Body). | No (Webhook) |

---

## Error Handling Standards
- **400 Bad Request:** Missing or invalid fields.
- **401 Unauthorized:** Missing or expired JWT cookie.
- **404 Not Found:** Resource (User, Restaurant, Order) does not exist.
- **500 Internal Server Error:** Unhandled exceptions (e.g. Database down).
