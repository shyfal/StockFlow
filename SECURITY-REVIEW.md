# StockFlow Security Review

## Summary

| # | Severity | File | Lines | Vulnerability | Confidence |
|---|----------|------|-------|---------------|------------|
| 1 | 🟡 MEDIUM | server/models/Product.js; server/controllers/productController.js | 11-16; 41-44 | SKU uniqueness is global in the schema but duplicate checking is owner-scoped. SKUs from another owner can trigger a duplicate-key error. | 9/10 |
| 2 | 🟡 MEDIUM | server/controllers/productController.js | 29-38 | Validation does not reject whitespace, numeric strings, booleans, `NaN`, `Infinity`, or fractional quantities. | 9/10 |
| 3 | 🟡 MEDIUM | server/controllers/productController.js | 41-62 | The duplicate-SKU check is not atomic, and duplicate-key/schema errors are returned as generic `500` responses. | 9/10 |
| 4 | 🟡 MEDIUM | server/controllers/productController.js | 84-98 | Updates silently ignore `sku` and `quantity`; clients receive success without their requested changes taking effect. | 8/10 |

## Findings

### 1. Global versus owner-scoped SKU uniqueness

The product schema declares a global unique index on `sku`, while creation checks for duplicates within `req.user.id`. If an SKU is already used by another owner, creation can fail at the database layer instead of being evaluated as an owner-scoped duplicate.

**Recommended change:** If SKUs must be unique per owner, replace the global uniqueness with a compound unique index for `{ owner, sku }`, and continue validating duplicates in the context of the authenticated owner.

### 2. Weak numeric and required-field validation

Required-field checks accept whitespace-only strings. Numeric checks and coercion allow booleans, numeric strings, `NaN`, `Infinity`, and fractional quantities to reach Mongoose or become stored values.

**Recommended change:** Trim and require strings explicitly, validate `price`, `quantity`, and `reorderLevel` as finite numbers, and require `quantity` to be an integer. Return `400` for invalid input.

### 3. Non-atomic duplicate check and incorrect error handling

The owner-scoped lookup is separate from `Product.create()`, so concurrent creations can reach the unique index at the same time. The catch block maps duplicate-key and schema-validation failures to generic `500` responses.

**Recommended change:** Treat MongoDB duplicate-key errors as `409 Conflict` and Mongoose validation/casting errors as `400 Bad Request`. Keep a compound unique index as the authoritative owner-scoped guard.

### 4. Silently ignored update fields

The update allowlist excludes `sku` and `quantity`. A request containing those fields reports success while leaving them unchanged.

**Recommended change:** Either add both fields to the allowlist with the same validation rules used during creation, or explicitly reject unsupported fields instead of silently ignoring them.

## Ownership

Product reads, updates, and deletes consistently scope records to `req.user.id`. No ownership bypass was found in the reviewed controller paths.

# StockFlow Authentication Controller Security Review

## Summary

| # | Severity | File | Lines | Vulnerability | Confidence |
|---|----------|------|-------|---------------|------------|
| 1 | 🟠 HIGH | server/routes/authRoutes.js; server/server.js | 10-11; 12-16 | Login and registration endpoints have no authentication rate limiting or brute-force protection. | 9/10 |
| 2 | 🟡 MEDIUM | server/controllers/authController.js | 29-39 | Registration reveals whether an account already exists, enabling account enumeration. | 10/10 |
| 3 | 🟡 MEDIUM | server/controllers/authController.js | 81-95 | Unknown users skip bcrypt comparison, creating timing differences. | 9/10 |
| 4 | 🟡 MEDIUM | server/controllers/authController.js | 18-48; 71-113 | Input and duplicate-key handling are incomplete, potentially allowing malformed values and mapping `409`/validation failures to `500`. | 9/10 |
| 5 | 🟡 MEDIUM | server/controllers/authController.js; server/middleware/authMiddleware.js | 8-12; 16 | JWT configuration depends on an unvalidated secret and uses a seven-day lifetime. | 8/10 |
| 6 | 🟡 MEDIUM | server/models/User.js | 18-21 | The password hash is selectable in normal user queries; it should be hidden by default. | 7/10 |

## Findings

### 1. Missing authentication rate limiting

The login and registration routes are exposed directly through Express with no rate limiter or brute-force protection. This permits repeated password attempts and repeated registration or duplicate-email requests.

**Recommended change:** Apply route-level rate limiting to login and registration. Keep limits and trusted proxy configuration appropriate for the deployment environment.

### 2. Registration account enumeration

An existing email returns `409 Email is already registered`, while a new email proceeds to registration. This distinction lets callers determine whether an account is registered.

**Recommended change:** Use a consistent response for duplicate registration outcomes where disclosure is not required, or return a generic account-creation response.

### 3. Login timing differences

When no user is found, login returns before bcrypt runs. Existing users execute `bcrypt.compare`, making login timing potentially reveal whether an account exists.

**Recommended change:** Perform a bcrypt comparison against a precomputed dummy hash before returning for unknown accounts.

### 4. Input and database error handling

Name and email values are not fully normalized or validated beyond truthy checks. Password length is checked only by character count and has no explicit upper bound. Duplicate-key races or Mongoose validation failures are currently reported as generic `500` responses.

**Recommended change:** Trim name and email values, validate email format, enforce a safe minimum and maximum password length, and map duplicate-key errors to `409` and validation errors to `400`.

### 5. JWT secret and lifetime configuration

JWT signing and verification rely on `JWT_SECRET` without startup validation. The review also found no shorter-lived or refresh-token strategy; generated tokens remain valid for seven days.

**Recommended change:** Fail startup when `JWT_SECRET` is absent or too weak, and assess a shorter access-token lifetime with rotation or revocation where sessions require longer persistence.

### 6. Password hash field visibility

The password field is stored in the user document and is not marked non-selectable. Normal Mongoose queries can therefore include password hashes unless explicitly projected out.

**Recommended change:** Mark the password field `select: false`, and explicitly select it only in the login lookup.
