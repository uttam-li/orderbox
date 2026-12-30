Status: ready-for-agent

# Plan: Purchase Order CRUD

## Goal

Wire the Purchase Order form to real SQLite persistence through the same
Main-process architecture already used by Company and Box Model: shared typed
contract -> Main module -> IPC handler -> Preload bridge -> Renderer API,
queries, routes and views.

The Main-process database API is implemented in this change. The renderer
phases below complete the user-facing CRUD flow.

## What already exists

- `purchase_orders` table (migration `001`): `po_number` (unique, positive),
  `po_date`, `company_id`, `model_id`, `box_order`, `snapshot_json`, `pdf_path`,
  `created_at`. Foreign keys to Company and Box Model are `ON DELETE RESTRICT`.
- Triggers add/remove `stock_document_order` rows on Purchase Order insert and
  delete; update does not affect stock ordering.
- `models.times_used` and `models.last_used_date` exist for usage tracking.
- ADR 0001: Main computes authoritative Box Model figures with
  `src/shared/box-model-calculation.ts`; snapshots store `CALCULATION_VERSION`
  beside the copied calculation; the renderer preview is never trusted on save.
- Existing feature pattern: `src/main/modules/<feature>/` owns validation, SQL
  and transactions; `src/main/ipc/<feature>-handlers.ts` is a transport adapter;
  `src/shared/ipc.ts` and `src/preload/index.ts` expose the typed contract.
- Company and Box Model deletion/capability flags already inspect
  `purchase_orders`, so they react automatically once orders exist.
- The Purchase Order form currently uses sample company/model options and a
  review-only session; nothing is persisted yet.

## Decisions

### 1. No schema migration in this pass

The existing table already has every column CRUD needs. In particular:

- `snapshot_json` is used as designed; no new version column is needed because
  the snapshot JSON carries its own `schemaVersion` and `calculationVersion`.
- `pdf_path` stays read-only for now (`null` on create, untouched on update).
- There is no `updated_at` column on `purchase_orders`. We do not fake one.
  Add a later migration only if audit timestamps are actually required, and
  remember SQLite cannot add a column with a non-constant default in place.

### 2. API surface

Channels (sender-checked in Main, one payload argument):

| Channel                  | Input                      | Output                  |
| ------------------------ | -------------------------- | ----------------------- |
| `purchase-orders:list`   | `PurchaseOrderListQuery`   | `PurchaseOrderListPage` |
| `purchase-orders:get`    | `id`                       | `PurchaseOrderDetail`   |
| `purchase-orders:create` | `CreatePurchaseOrderInput` | `PurchaseOrderDetail`   |
| `purchase-orders:update` | `UpdatePurchaseOrderInput` | `PurchaseOrderDetail`   |
| `purchase-orders:delete` | `id`                       | `{ id: number }`        |

- Every call returns `ApiResult<T, PurchaseOrderError>`; unexpected failures
  are logged in Main and returned as `INTERNAL` without leaking details.
- Inputs are strict: unknown keys are rejected, ids/numbers must be positive
  safe integers, `poDate` must be a real `YYYY-MM-DD` calendar date.
- Stable error codes: `INVALID_INPUT`, `NOT_FOUND`, `COMPANY_NOT_FOUND`,
  `MODEL_NOT_FOUND`, `MODEL_COMPANY_MISMATCH`, `MODEL_NOT_CALCULABLE`,
  `PO_NUMBER_TAKEN`, `INTERNAL`, with field errors keyed by
  `poNumber | poDate | companyId | modelId | boxOrder`.
- Main re-checks that the Company exists, the Box Model exists and the Box
  Model belongs to that Company, even on update. The renderer filter is UX,
  never a security boundary.

### 3. Snapshot policy (historical truth)

`snapshot_json` stores a versioned `PurchaseOrderSnapshot`:
`schemaVersion`, `calculationVersion`, Company id/name, Box Model id/name/spec,
`boxOrder`, and the Main-computed `CalculationResult`.

- **Create:** copy the current Box Model spec, names and compute with
  `calculatePreview(spec, boxOrder)` inside the same immediate transaction.
- **Update, metadata only** (`poNumber`, `poDate`): preserve the stored
  snapshot byte-for-byte.
- **Update, different Box Model:** capture a fresh snapshot from that Box Model.
- **Update, same Box Model, changed `boxOrder`:** keep the snapshot's original
  spec and names, recompute with the new quantity. Later Box Model edits cannot
  silently alter an existing order.
- **Update, unreadable/legacy snapshot:** `get` returns `snapshot: null` instead
  of failing. Changing `boxOrder` rebuilds it from the current Box Model;
  metadata-only edits leave it untouched.
- Invalid stored Box Model data fails loudly as `MODEL_NOT_CALCULABLE` rather
  than saving a snapshot with `NaN` or a silent fallback.

### 4. Model usage columns are derived

`models.times_used` and `models.last_used_date` are refreshed inside the same
transaction as create/update/delete, for every affected Box Model:

- `times_used = COUNT(purchase_orders for that model)`
- `last_used_date = MAX(po_date for that model)`

Deriving from the source of truth is idempotent, works for backdated orders
and moving an order between models, and cannot drift from incremental counters.

### 5. List query

- Ordered by `po_date DESC, id DESC` (newest business date first).
- Optional `companyId` filter and literal `search` across Company name, Box
  Model name and Purchase Order number text.
- Bounded `LIMIT`/`OFFSET` (default 25, max 100) with an exact total count.
- Summary rows join current Company/Box Model names for display; historical
  names remain inside the snapshot.

### 6. Delete is a hard delete

Deleting a Purchase Order removes its row; the existing trigger removes its
`stock_document_order` row, and model usage is refreshed. Nothing references a
Purchase Order with a foreign key today. If a future feature (for example a
Challan allocation) references one, add a `purchaseOrderInUse` capability and
`PURCHASE_ORDER_IN_USE` error instead of changing delete semantics.

## Main API delivered in this change

- Shared contract: `src/shared/purchase-order.ts`, `src/shared/date.ts`
  (calendar-date check shared with Company input), `src/shared/ipc.ts`.
- Main module: `src/main/modules/purchase-order/`
  - `purchase-order-input.ts` - strict validation and module error type.
  - `purchase-order-snapshot.ts` - capture, quantity rebuild, defensive parse.
  - `purchase-order-module.ts` - list/get/create/update/delete transactions,
    snapshot rules, duplicate-number mapping, model usage refresh.
- IPC: `src/main/ipc/purchase-order.ts`,
  `src/main/ipc/purchase-order-handlers.ts`, registered in
  `src/main/ipc/index.ts`.
- Preload: `window.api.purchaseOrders` in `src/preload/index.ts`.
- Tests: `purchase-order-module.test.ts` (snapshot, validation, filtering,
  history preservation, usage counters, delete) and
  `purchase-order-handlers.test.ts` (stable envelopes, hidden internals).

## Renderer implementation phases

### Phase 2 - Renderer data layer

1. `features/purchase-order/purchase-order-api.ts`: `PurchaseOrderRequestError`
   and `purchaseOrderApi` wrapping `window.api.purchaseOrders`, mirroring
   Company/Box Model envelope and transport-error handling.
2. `purchase-order-queries.ts`: query keys (`all`, `lists`, `list(query)`,
   `details`, `detail(id)`) and hooks for list/detail/create/update/delete.
   - On any mutation invalidate `purchaseOrderKeys.lists()`.
   - Create/update/delete also invalidate `companyKeys.details()` and
     `boxModelKeys.details()` because Company and Box Model delete/edit
     capabilities depend on existing Purchase Orders.
   - On success seed/update the detail cache; on delete remove the detail query.
3. Add `boxModels.options` (id, companyId, modelName) to the Box Model module,
   IPC contract and preload, so the form can load complete per-company options
   without depending on the paginated list's 100-row cap.

### Phase 3 - Form mapping and component contract

1. Add `purchase-order-form-values.ts`:
   - `purchaseOrderToFormValues(detail)` maps numbers/dates to form strings.
   - `formValuesToPurchaseOrderInput(values)` trims and parses strings to the
     typed `CreatePurchaseOrderInput`/`UpdatePurchaseOrderInput` fields, with
     field errors matching Main's messages so client and server agree.
2. Extend `PurchaseOrderForm` props with `fieldErrors`, `formError`,
   `onCancel`, and optional read-only/loading state. Keep it presentational and
   controlled by the route page; remove the sample review session from the
   routed page.
3. Keep the existing company-change reset of `modelId`.

### Phase 4 - Routes and pages

1. `/purchase-order` - list page (search, Company filter, pagination, add,
   empty/loading/error states) modelled on the Box Model list page.
2. `/purchase-order/new` - create form page; on success navigate to detail and
   pass a `notice` in router state.
3. `/purchase-order/:purchaseOrderId` - detail view with Order details and a
   Specification snapshot section; snapshot unavailable fallback; edit and
   delete-with-confirmation; `NOT_FOUND` state.
4. `/purchase-order/:purchaseOrderId/edit` - edit form page prefilled from the
   detail query; map `fieldErrors` onto inputs and show non-field errors;
   on `NOT_FOUND` invalidate and show a not-found card.
5. Update `router.tsx`, remove `sample-order-options.ts`, and pass options/data
   through props so stories stay renderable without a live preload bridge.

### Phase 5 - Verification

- Renderer tests for `purchase-order-form-values.ts` (round-trip and invalid
  input messages).
- Storybook stories for form (empty, prefilled, validation, server errors),
  detail (ready, snapshot unavailable, deleting/error) and list (empty,
  filtered, loading, error). Follow the Storybook workflow before editing UI
  files.
- Run `npm run typecheck`, `npm run lint`, `npm test`, and `npm run build`.
- Manually verify with `npm run dev`: create, edit metadata (snapshot preserved),
  edit quantity (snapshot spec preserved, quantity recalculated), change model
  (fresh snapshot), delete, and confirm Company/Box Model delete restrictions
  reflect the new Purchase Order.

## Acceptance criteria

- Creating a Purchase Order persists all form fields plus a Main-computed,
  versioned snapshot in one transaction; duplicate number is rejected with a
  `poNumber` field error.
- Listing filters, searches and paginates deterministically with an exact total.
- Reading a legacy or corrupt snapshot never breaks the detail or list.
- Updating metadata does not rewrite the snapshot; changing quantity preserves
  the captured spec; changing model captures the new one.
- Deleting removes the order and its stock-order row; model usage columns stay
  consistent for every create/update/delete.
- All writes are transactional and parameterized; renderer never sees SQLite or
  raw errors.

## Out of scope

- PDF generation/opening (`pdf_path` stays read-only).
- Challan and Credit CRUD.
- `updated_at` audit column migration.
- Undo/soft delete.
- Bulk operations.
