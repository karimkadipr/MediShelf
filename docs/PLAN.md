# MediShelf — Build Plan

Local-first drug inventory for a pharmacist. Phone + tablet. Expo SDK 58, Expo Router.

## Feature scope (v1)

- Create / read / update / delete drugs
- Drug fields: **photos (1..n)**, **name**, **description**, **expiration date**, **quantity**
- Search by name (live filter)
- Filters: All · Expired · Expiring soon · Low stock · OK (with counts)
- Sort: Expiry (soonest first) · Name A–Z · Quantity
- 100% offline, all data on device

## Design system (from Mobbin: Shopify iOS / Polaris)

The whole app follows one system, copied from Shopify's iOS app (Polaris), so every screen feels like part of the same product.

References: [Products list](https://mobbin.com/screens/b933ed27-9092-4c6e-9499-82f8b2a2bef0) · [Product edit](https://mobbin.com/screens/f8f0f9a9-62e3-4729-9eb8-ae750918e069) · [Price form](https://mobbin.com/screens/ef391c36-e149-4f40-8cec-723298f2a90e) · [Product picker](https://mobbin.com/screens/ed6b106f-9dda-4134-a373-db57ec500b6c)

| Element   | Rule                                                                                                                            | Code                               |
| --------- | ------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------- |
| Colour    | Neutral grey canvas (#F1F1F1), white surfaces, near-black primary (#303030), blue only for text links. Full dark palette.       | `src/constants/theme.ts`           |
| Type      | largeTitle 28 · title 22 · headline 16/600 · body 16 · subhead 14 · footnote 13 · caption 12. Tabular figures for numbers.      | `components/ui/text.tsx`           |
| Spacing   | 4-pt scale; 16 pt screen margins; controls 36 / 44 / 52 tall; radii 8 (badges) · 12 (fields, buttons) · 20 (sheets).            | `theme.ts`                         |
| Headers   | Grey pill actions left/right, centred title (Cancel · New drug · Add). Title moves into the header on scroll.                   | `ui/screen-header.tsx`             |
| Sections  | Grouped white sections: edge-to-edge bands on phone, rounded cards on tablet. Bold section title, optional blue link action.    | `ui/section.tsx`                   |
| Fields    | Outlined, label inside the box. Optional fields say "Optional" instead of asterisks on required ones. Error: red border + icon. | `ui/text-field.tsx`                |
| Stepper   | Shopify inventory control: − [value pill] +, editable value, haptic ticks.                                                      | `ui/quantity-stepper.tsx`          |
| View tabs | Plain text; the selected one gets a grey pill. Counts and a coloured dot that matches the badge.                                | `ui/chip.tsx`                      |
| Sheets    | Grabber, title + close button, full-width rows; slides up on phone, centred card on tablet.                                     | `ui/option-sheet.tsx`              |
| Badges    | Polaris tones, rounded rectangle: critical (Expired), warning (Expiring soon), info (Low / Out of stock), success (In stock).   | `drugs/components/status-pill.tsx` |
| Rows      | Thumbnail · bold name · one metadata line where only the problem is coloured · badge on the right.                              | `drugs/components/drug-row.tsx`    |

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
