# MediShelf — Build Plan

Local-first drug inventory for a pharmacist. Phone + tablet. Expo SDK 58, Expo Router.

## Feature scope (v1)

- Create / read / update / delete drugs
- Drug fields: **photos (1..n)**, **name**, **description**, **expiration date**, **quantity**
- Search by name (live filter)
- Filters: All · Expired · Expiring soon · Low stock · OK (with counts)
- Sort: Expiry (soonest first) · Name A–Z · Quantity
- 100% offline, all data on device

## UI reference (from Mobbin)

| Screen          | Reference                                                                                                                                                                         | What we take                                                                                                                                                                         |
| --------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Inventory list  | [Shopify — Products](https://mobbin.com/screens/b933ed27-9092-4c6e-9499-82f8b2a2bef0)                                                                                             | Large title + "+" button, search field with sort and filter buttons beside it, filter chips under it, rows with square thumbnail, name, colored stock line, status pill on the right |
| Add / edit form | [eBay — Add an item](https://mobbin.com/screens/4e60da39-7864-4198-97dc-19b63accdaf0)                                                                                             | Horizontal photo strip with an "Add photos" tile first, outlined fields, a fixed primary button at the bottom                                                                        |
| Detail          | [Crate & Barrel — Product](https://mobbin.com/screens/39401146-0376-4b9f-9ea4-37709b9fda20) + [Careem — Product](https://mobbin.com/screens/33f1655c-bb82-4ea1-946c-404e47d9073f) | Large image with thumbnail strip, bordered info cards in 2 columns (Expires / Quantity), a bottom bar with a − qty + stepper                                                         |

**Status color language** (used in pills, row text and the detail header):

- 🔴 Expired: red
- 🟠 Expiring soon (≤ 30 days): amber
- 🟣 Low stock (qty ≤ 5, not expired): violet (so it can't be confused with amber); "Out of stock" at 0
- 🟢 OK: green

## Layout: phone vs tablet

- **Phone (< 768 dp wide):** Stack. List → Detail (push) → Edit (modal sheet).
- **Tablet (≥ 768 dp):** Split view. List pane (~380 dp) on the left, selected drug's detail on the right, add/edit shown as a centered form sheet. Supports portrait and landscape.
- One `useLayout()` hook decides the mode from `useWindowDimensions()`, so iPad split-screen and Android multi-window resize correctly.

## Tech choices

| Concern            | Choice                                                                                         | Why                                                                                                                                                            |
| ------------------ | ---------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Database           | `expo-sqlite`                                                                                  | Local and durable. Search/filter/sort run in memory over the loaded list (pure, unit-tested `queryInventory`), which is instant for a pharmacy-sized inventory |
| Photos (pick/take) | `expo-image-picker`                                                                            | Camera and gallery, multi-select                                                                                                                               |
| Photo storage      | `expo-file-system` (copy into the app's document directory)                                    | Picker URIs are temporary caches and must be copied to persist                                                                                                 |
| Image display      | `expo-image` (already installed)                                                               | Caching, smooth thumbnails                                                                                                                                     |
| Date input         | `@expo/ui` DateTimePicker (already installed), or a community picker if `@expo/ui` falls short | Native picker on each platform                                                                                                                                 |
| Navigation         | Expo Router: Stack + modal; split view built by hand for tablets                               | Per AGENTS.md                                                                                                                                                  |

All versions are installed via `npx expo install`, and each API is checked against the SDK 58 docs before use.

## Data model

```sql
drugs (
  id TEXT PRIMARY KEY,           -- uuid
  name TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  expiration_date TEXT NOT NULL, -- 'YYYY-MM-DD'
  quantity INTEGER NOT NULL CHECK (quantity >= 0),
  created_at TEXT, updated_at TEXT
)
drug_photos (
  id TEXT PRIMARY KEY,
  drug_id TEXT REFERENCES drugs(id) ON DELETE CASCADE,
  file_uri TEXT NOT NULL,
  position INTEGER NOT NULL
)
```

Expiry status is computed rather than stored: a pure function `getDrugStatus(drug, today)`, which is unit-tested.

## Folder structure

```
src/
  app/                 # routes only
    _layout.tsx        # Stack + DB provider
    index.tsx          # inventory (list on phone / split view on tablet)
    drug/[id].tsx      # detail (phone)
    drug/edit.tsx      # add / edit form (modal), ?id= for edit
  db/                  # sqlite client, migrations, drug repository
  features/drugs/      # hooks (useDrugs, useDrug), status logic, components
  components/ui/       # Button, Chip, SearchField, StatusPill, QuantityStepper, PhotoStrip…
  constants/theme.ts   # colors, spacing, radii, typography
```

## Steps

All steps done and verified on an Android emulator (Expo Go, SDK 58) in phone and tablet sizes, light and dark mode.

- [x] **Step 0: Foundation.** Remove the Expo template screens and tabs, set up theme tokens (light and dark), the Stack layout, and `orientation: "default"` for tablets. Install the dependencies.
- [x] **Step 1: Data layer.** SQLite setup, migrations, drug repository (CRUD, search, filter, sort), photo file helpers, `getDrugStatus` with Jest tests, and optional demo seed data.
- [x] **Step 2: Inventory list (phone).** Header, search, filter chips with counts, sort menu, rows with thumbnail and status pill, empty and no-results states.
- [x] **Step 3: Add / edit form.** Photo strip (camera and gallery, reorder and remove), name, description, quantity stepper, date picker, validation, save. Photos are copied to app storage.
- [x] **Step 4: Detail screen.** Gallery with thumbnails and full-screen viewer, info cards, quick − / + quantity, edit, and delete with confirmation (also removes the photo files).
- [x] **Step 5: Tablet layout.** Split view, selection state, form sheet, landscape. Tested on a tablet emulator or simulator.
- [x] **Step 6: Polish.** Dark mode check, accessibility labels and hit targets, haptics on the stepper, keyboard handling, then lint, typecheck and tests.

Each step ends with `npx expo lint`, `npx tsc --noEmit`, a run on a device or emulator, and a commit.

## Later (out of scope for v1)

Barcode scanning (`expo-camera`), local expiry notifications, CSV export/backup, batch/lot numbers, categories.
