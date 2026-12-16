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

# Frontend Review

## Summary

| # | Severity | File | Lines | Vulnerability | Confidence |
|---|----------|------|-------|---------------|------------|
| 1 | 🟠 HIGH | client/src/pages/Login.jsx; client/src/services/api.js | 37-38; 9-12 | JWT and user data are persisted in `localStorage`, exposing bearer credentials to any script executing in the application origin. | 9/10 |
| 2 | 🟡 MEDIUM | client/src/App.jsx | 7-9 | Protected routing checks only for token presence, not token validity or expiry. | 9/10 |
| 3 | 🟡 MEDIUM | client/src/services/api.js | 4-14 | The API client has no 401 response handling, so expired or revoked tokens remain stored and users receive stale dashboard errors instead of being redirected to login. | 9/10 |
| 4 | 🟡 MEDIUM | client/src/pages/Dashboard.jsx | 46 | Stored user JSON is parsed directly during render; malformed `localStorage` data throws and can crash the dashboard. | 8/10 |
| 5 | 🟡 MEDIUM | client/src/pages/Dashboard.jsx | 29-44; 89-123 | Product and stock submissions can be sent repeatedly because submit handlers do not disable or guard controls while requests are in flight. | 7/10 |
| 6 | ⚪ LOW | client/src/services/api.js | 4-6 | The API origin is hardcoded to `http://localhost:5000/api`, preventing normal deployment to a remote backend and potentially forcing an insecure HTTP URL. | 9/10 |
| 7 | ⚪ LOW | client/src/pages/Dashboard.jsx | 80-82 | Dashboard initial loading is implemented as an effect that invokes a callback containing synchronous state updates, triggering the React Hooks lint error and avoidable cascading renders. | 8/10 |

## Findings

### 1. Persistent JWT in localStorage

Login stores the JWT and user object in `localStorage`. Because localStorage is readable by application JavaScript, a successful XSS or compromised dependency can retrieve the bearer token. The Axios interceptor then sends that token to every API request.

**Recommended change:** Prefer server-issued HttpOnly, Secure, SameSite cookies for session state. If bearer authentication is retained, keep short-lived access tokens in memory and add a revocable refresh mechanism instead of persistent localStorage.

### 2. Protected route validates presence rather than authentication

`ProtectedRoute` treats any non-empty token as sufficient authentication. An expired, malformed, or revoked token can still expose the dashboard route; the server remains the authority, but the client should remove expired sessions and redirect users immediately.

**Recommended change:** Verify session validity through a server-backed auth check or decode and validate expected JWT claims locally, and centralize logout on authentication failure. Server authorization must remain enforced regardless of frontend checks.

### 3. No global 401 session handling

The Axios instance does not intercept 401 responses. An expired or invalid token remains in localStorage, dashboard requests report errors, and the user is not automatically logged out or sent to the login page.

**Recommended change:** Add a 401/403 response interceptor that clears the stored session and redirects through React Router or a browser navigation mechanism.

### 4. Unsafe parsing of persisted user state

`JSON.parse(localStorage.getItem("user") || "{}")` can throw if localStorage contains malformed JSON, such as stale or manually modified browser state. This occurs during dashboard render and can prevent the entire dashboard from rendering.

**Recommended change:** Parse the persisted user with a try/catch or replace persisted user state with a typed/context-based authenticated session object validated by the API.

### 5. Duplicate form submissions

Product and stock submit handlers do not track per-submission loading state or prevent repeated clicks. A double-click or rapid repeated submission can create duplicate API requests. The stock update endpoint may therefore apply the movement more than once if the request is submitted more than once.

**Recommended change:** Disable submit controls and keep submission guards while the request is active. Reset guards in both success and failure paths.

### 6. Hardcoded development API URL

The Axios client always uses `http://localhost:5000/api`, which is unsuitable for deployed builds and can prevent HTTPS frontend deployments from reaching a secure backend.

**Recommended change:** Configure the API origin through a build-time environment variable and require or document the deployed protocol.

### 7. Dashboard effect triggers state updates through an async callback

`useEffect` calls `fetchDashboard`, whose synchronous state updates run from the effect body through an indirect callback. ESLint reports `react-hooks/set-state-in-effect` at `Dashboard.jsx:81`, and React StrictMode can also execute development effect setup twice, increasing duplicate dashboard fetches.

**Recommended change:** Move the fetch into the effect with an async IIFE or dedicated effect-safe function, guard stale requests with an `AbortController`, and preserve loading/error updates through the async result. Extracting shared fetch logic is optional rather than required for correctness.

## Positive observations

- React escapes rendered product, movement, and user values; no `dangerouslySetInnerHTML`, direct `innerHTML`, or direct JavaScript URL sinks were found in `client/src`.
- No frontend application secret or API key was found in `client/src`.
- Form inputs use HTML required/min constraints, and React state does not bypass server-side validation.
- Server ownership and authorization remain enforced independently of the frontend route guard.
