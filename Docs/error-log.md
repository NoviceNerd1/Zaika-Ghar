# Error Log

**Purpose:** Track critical errors encountered during development, along with root cause analysis and exact fixes.

## Format Template

* **Error description:** 
* **Context (where/when it occurred):** 
* **Root cause:** 
* **Resolution steps:** 
* **Preventive measures (optional):** 

---

## Log Entries

### 1. TypeScript Mongoose ObjectId Casting Errors in Menu Controller
* **Error description:** TypeScript compilation and runtime errors when pushing or filtering `menu._id` into the `restaurant.menus` array.
* **Context (where/when it occurred):** `menu.controller.ts` in the `addMenu` and `removeMenu` functions.
* **Root cause:** Mongoose schema types (`mongoose.Schema.Types.ObjectId` vs `mongoose.Types.ObjectId`) conflict with TypeScript definitions when mutating populated arrays or arrays of references. 
* **Resolution steps:** 
  - For `addMenu`: Changed casting to `(restaurant.menus as Types.ObjectId[]).push(menu._id as Types.ObjectId)`.
  - For `removeMenu`: Rely on Mongoose's automatic string-to-ObjectId conversion in queries (`menus: id`) instead of forcing `new mongoose.Types.ObjectId(id)`. When filtering, used `.toString()` on the ObjectId to safely compare with the string `id`.
* **Preventive measures:** Always use `.toString()` when comparing Mongoose ObjectIds to string params, and rely on Mongoose's auto-casting in `.findOne()` queries.

### 2. Branding Inconsistency in Transactional Emails
* **Error description:** Emails were being sent out with the wrong company branding.
* **Context (where/when it occurred):** `mailtrap/htmlEmail.ts` and `mailtrap/email.ts`.
* **Root cause:** HTML templates hardcoded previous project names instead of "ZaikaGhar".
* **Resolution steps:** (Resolved) Replaced all legacy hardcoded instances with "ZaikaGhar" in `email.ts` and `htmlEmail.ts`.
* **Preventive measures:** Use environment variables (e.g., `process.env.APP_NAME`) injected into the template instead of hardcoded strings.
