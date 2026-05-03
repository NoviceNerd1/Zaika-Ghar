# Database Schema Reference

**Purpose:** Provide an exhaustive reference to the exact MongoDB collections, Mongoose schemas, and relational constraints used in the ZaikaGhar backend.

---

## 1. User Collection (`users`)

The primary Identity provider for consumers and restaurant owners.

### Schema Fields
| Field | Type | Default | Constraints/Notes |
|-------|------|---------|-------------------|
| `_id` | ObjectId | Auto | Primary Key. |
| `fullname` | String | - | Required. |
| `email` | String | - | Required. (Needs unique index for scaling). |
| `password` | String | - | Required. Bcrypt hashed. |
| `contact` | String | - | Required. |
| `address` | String | "Update your address" | - |
| `city` | String | "Update your city" | - |
| `country` | String | "Update your country" | - |
| `profilePicture` | String | "" | Cloudinary secure URL. |
| `admin` | Boolean | `false` | Distinguishes consumers from superusers/restaurant owners. |
| `lastLogin` | Date | `Date.now` | Tracked for session analysis. |
| `isVerified` | Boolean | `false` | Checked via RouteGuard on frontend. |
| `resetPasswordToken` | String | - | Temporary token for password recovery. |
| `resetPasswordTokenExpiresAt` | Date | - | Expiration constraint. |
| `verificationToken` | String | - | Mailtrap 6-char auth code. |
| `verificationTokenExpiresAt`| Date | - | Expiration constraint. |
| `createdAt` / `updatedAt` | Date | Auto | Injected by Mongoose `timestamps: true`. |

---

## 2. Restaurant Collection (`restaurants`)

Handles vendor operational metadata. One-to-One relationship with the User (Owner), and One-to-Many relationship with Menus.

### Schema Fields
| Field | Type | Default | Constraints/Notes |
|-------|------|---------|-------------------|
| `_id` | ObjectId | Auto | Primary Key. |
| `user` | ObjectId | - | **Reference (`ref: 'User'`)**. Required. |
| `restaurantName` | String | - | Required. Trimmed. |
| `city` | String | - | Required. *Indexed* for search speed. |
| `country` | String | - | Required. *Indexed* for search speed. |
| `deliveryTime`| Number | - | Required. Minimum value: `1`. |
| `cuisines` | [String] | - | Array of strings. *Indexed*. |
| `menus` | [ObjectId] | `[]` | Array of **References (`ref: 'Menu'`)**. |
| `imageUrl` | String | - | Required. Cloudinary secure URL. |
| `rating` | Number | `0` | Min: 0, Max: 5. |
| `isOpen` | Boolean | `true` | Vendor toggle. |

### Advanced Indexing
- **Compound Text Index:** `.index({ restaurantName: "text", cuisines: "text", city: "text", country: "text" })`. Used for high-speed `$text` searching without Regex table scans.
- **Sorting Index:** `.index({ createdAt: -1 })` for fast chronological sorting.

---

## 3. Menu Collection (`menus`)

Handles individual catalog items. Decoupled from Restaurant documents to prevent MongoDB document size limits (16MB BSON limit).

### Schema Fields
| Field | Type | Default | Constraints/Notes |
|-------|------|---------|-------------------|
| `_id` | ObjectId | Auto | Primary Key. |
| `name` | String | - | Required. |
| `description` | String | - | Required. |
| `price` | Number | - | Required. |
| `image` | String | - | Required. Cloudinary secure URL. |

*(Note: While `menus` are standalone documents, their ObjectIds are aggressively pushed/pulled from the parent `Restaurant.menus` array during CRUD operations by the controller).*

---

## 4. Order Collection (`orders`)

Acts as an immutable snapshot of a transaction.

### Schema Fields
| Field | Type | Default | Constraints/Notes |
|-------|------|---------|-------------------|
| `_id` | ObjectId | Auto | Primary Key. (Matches Stripe Webhook metadata). |
| `user` | ObjectId | - | **Reference (`ref: 'User'`)**. Required. |
| `restaurant` | ObjectId | - | **Reference (`ref: 'Restaurant'`)**. Required. |
| `deliveryDetails` | Object | - | Deep Object: `{ email, name, address, city }`. Required. |
| `cartItems` | [Object] | - | Array of Objects: `{ menuId, name, image, price, quantity }`. Required. |
| `totalAmount` | Number | - | Snapshot of price paid at checkout. |
| `status` | String | - | Enum: `["pending", "confirmed", "preparing", "outfordelivery", "delivered"]`. |

### Important Architectural Note on Orders
`cartItems` and `deliveryDetails` are **embedded objects**, NOT references. This is an intentional NoSQL design pattern. If a restaurant later changes the price of a menu item, or a user changes their address, the historical Order receipt remains perfectly accurate because the data was snapshotted at checkout.
