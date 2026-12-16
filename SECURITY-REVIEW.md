# StockFlow Product Controller Security Review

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
