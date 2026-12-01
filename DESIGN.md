---
name: 4PL Logistics Control Tower
description: High-density logistics operations workbench for order, demand, tracking, and trade-contract workflows.
colors:
  primary: "#2563eb"
  primary-hover: "#1d4ed8"
  primary-soft: "#eff6ff"
  primary-line: "#bfdbfe"
  background: "#f2f4f7"
  surface: "#ffffff"
  surface-muted: "#f8fafc"
  text: "#0f172a"
  text-secondary: "#475569"
  muted: "#5b6778"
  border: "#e2e8f0"
  border-soft: "#eef2f7"
  danger: "#c62828"
  warning: "#8a5a00"
  success: "#047857"
typography:
  page-title:
    fontFamily: "Inter, PingFang SC, Microsoft YaHei, Noto Sans CJK SC, sans-serif"
    fontSize: "16px"
    fontWeight: 600
    lineHeight: 1.35
  section-title:
    fontFamily: "Inter, PingFang SC, Microsoft YaHei, Noto Sans CJK SC, sans-serif"
    fontSize: "13px"
    fontWeight: 600
    lineHeight: 1.4
  body:
    fontFamily: "Inter, PingFang SC, Microsoft YaHei, Noto Sans CJK SC, sans-serif"
    fontSize: "12px"
    fontWeight: 400
    lineHeight: 1.45
  label:
    fontFamily: "Inter, PingFang SC, Microsoft YaHei, Noto Sans CJK SC, sans-serif"
    fontSize: "12px"
    fontWeight: 500
    lineHeight: 1.4
  caption:
    fontFamily: "Inter, PingFang SC, Microsoft YaHei, Noto Sans CJK SC, sans-serif"
    fontSize: "11px"
    fontWeight: 500
    lineHeight: 1.4
rounded:
  sm: "4px"
  md: "6px"
  lg: "8px"
spacing:
  xs: "4px"
  sm: "8px"
  md: "12px"
  lg: "16px"
  xl: "24px"
components:
  button-primary:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.surface}"
    rounded: "{rounded.md}"
    padding: "0 12px"
    height: "32px"
  button-primary-hover:
    backgroundColor: "{colors.primary-hover}"
    textColor: "{colors.surface}"
  input-default:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.text-secondary}"
    rounded: "{rounded.md}"
    height: "34px"
  query-card:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.text}"
    rounded: "{rounded.lg}"
    padding: "14px 16px"
  table-header:
    backgroundColor: "{colors.surface-muted}"
    textColor: "{colors.text-secondary}"
    height: "42px"
  status-tag:
    backgroundColor: "{colors.primary-soft}"
    textColor: "{colors.primary}"
    rounded: "{rounded.sm}"
    padding: "0 7px"
    height: "22px"
---

# Design System: 4PL Logistics Control Tower

## Overview

**Creative North Star: "Operational Clarity"**

The interface is a dense operations surface, not a marketing page. The visual system prioritizes predictable placement, fast scanning, explicit states, and restrained blue accents. Dense tables are expected; ambiguity is not.

The shell, query panels, data tables, pagination, forms, and status treatments are shared across customer orders, logistics demand, order tracking, and trade contracts. Page-specific styling is limited to business composition rather than component identity.

**Key Characteristics:**
- Compact but readable typography with a hard 11px functional-text floor.
- One canonical blue accent and a neutral slate hierarchy.
- Flat surfaces with light borders and restrained depth.
- Underline tabs, compact status tags, tabular numerals.
- One primary action per toolbar; batch actions remain secondary.
- Wide tables scroll horizontally with sticky key and action columns.

## Colors

The palette uses a cool neutral work surface with a single operational blue and semantic status colors.

### Primary
- **Control Blue** (`#2563eb`): primary actions, active tabs, links, focus rings, selected rows.
- **Control Blue Hover** (`#1d4ed8`): hover and pressed state.
- **Control Blue Soft** (`#eff6ff`): selected rows, secondary primary actions, active navigation.

### Neutral
- **Ink** (`#0f172a`): page and section titles.
- **Operational Slate** (`#475569`): table body and primary secondary text.
- **Muted Slate** (`#5b6778`): labels, metadata, and supporting text.
- **Work Surface** (`#f2f4f7`): page background.
- **Surface** (`#ffffff`): cards, tables, query panels, dialogs.
- **Border** (`#e2e8f0`): component and table boundaries.

### Semantic
- **Danger** (`#c62828`): destructive actions and blocking errors.
- **Warning** (`#8a5a00`): pending, expiring, and attention states.
- **Success** (`#047857`): completed and confirmed states.

**The One Blue Rule.** Primary blue identifies action, selection, or active state. It is not used as decoration.

## Typography

**Body Font:** Inter with PingFang SC / Microsoft YaHei / Noto Sans CJK SC fallbacks.

**Character:** Neutral, compact, and highly legible for Chinese business data. Typography carries hierarchy through size and weight rather than color saturation.

### Hierarchy
- **Page Title** (600, 16px, 1.35): page headers and primary detail titles.
- **Section Title** (600, 13px, 1.4): query panels, table cards, and form sections.
- **Body** (400, 12px, 1.45): table cells, forms, and operational copy.
- **Label** (500, 12px, 1.4): field labels and table headers.
- **Meta** (400, 11px, 1.4): timestamps, identifiers, and secondary metadata.

Functional text must not render below 11px. Table body text should remain at 12px unless the content is purely decorative legal text.

## Layout

The application shell uses a fixed sidebar and a fluid workspace. Business pages use a 16px inner spacing rhythm and 8–12px component gaps.

- Sidebar: 210–220px.
- Topbar: 64px.
- Query controls: 34px high.
- Buttons: 32px high.
- Tabs: 44px high.
- Table headers: 42px high.
- Standard card radius: 8px.
- Input and button radius: 6px.
- Status tag radius: 4px.

At widths below 1200px, status tabs and action toolbars may wrap. At widths below 1180px, the document may shrink below its original desktop minimum and rely on contained table scrolling. Wide tables must preserve sticky key/action columns and expose a visible scroll hint.

## Elevation & Depth

The system uses borders first and shadows second. Cards use a low-contrast one-pixel border and a soft two-layer shadow. Tables and dense data regions remain visually flat; selected and hover states are communicated through background tint.

**The Border-First Rule.** Do not stack a strong border and a heavy shadow on the same surface.

## Shapes

The form language is rectangular with softened corners: 4px for tags, 6px for controls and buttons, 8px for cards and tables. Pills are reserved for small status or metadata treatments.

**The Straight-Edge Rule.** Avoid large rounded containers and decorative capsule layouts in operational surfaces.

## Components

### Buttons
- **Primary:** Control Blue background, white text, 32px height, 6px radius.
- **Secondary:** White surface with neutral border; batch actions use this treatment.
- **Outline Primary:** blue text and primary-line border on white or soft-blue background.
- **Link:** transparent background, blue text, no fixed height.
- **Disabled:** 50% opacity with not-allowed cursor.

### Query Panels
- White surface, 8px radius, one-pixel neutral border, soft shadow.
- Header height 48px, body padding 14–16px.
- Labels 12px/500; controls 34px high.
- Primary query action is the only primary button in the panel header.

### Tabs
- 44px high with a bottom border.
- Inactive text uses muted slate.
- Active tab uses Control Blue with a 2px underline.
- No pill backgrounds for primary business tabs.

### Data Tables
- Header background `#f8fafc`, 12px/600 text.
- Body text 12px with 10px vertical padding.
- Numeric columns use `font-variant-numeric: tabular-nums`.
- Selected rows use Control Blue Soft.
- Sticky key columns remain on the left; sticky actions remain on the right.

### Forms
- Standard controls are 34px high with 6px radius and neutral borders.
- Labels are always associated with controls.
- Focus uses a 2px Control Blue outline plus a soft halo.
- Errors use Danger text and remain adjacent to the field.

### Status Tags
- 22px height, 4px radius, 11px/500 text.
- Color communicates semantics, not decoration.
- Tags align to the first text line in dense rows.

### Pagination
- 48px footer, 28px controls, 11px text.
- Active page uses Control Blue Soft with a blue border.

### States
- Tables use `ui-state.css` / `ui-state.js` for loading, empty, filtered-empty, error, forbidden, partial, refresh, pagination-loading and offline states.
- Forms use the same state layer for required, invalid, valid, warning, readonly, disabled, submitting, saved and dirty states.
- Loading tables preserve the header and context; do not replace the entire application shell with a loading screen.
- Empty and error states must explain what happened and provide a recovery path.
- Validation errors appear inline, set `aria-invalid`, and focus the first invalid field.
- Saving and submitting actions show loading feedback, disable duplicate submission, and clear the dirty state on success.

## Do's and Don'ts

### Do:
- **Do** use the shared `design-system.css` tokens before adding a page-specific value.
- **Do** keep one primary action per toolbar.
- **Do** use underline tabs and 22px status tags consistently.
- **Do** use tabular numerals for quantities and financial values.
- **Do** preserve sticky key and action columns in wide tables.
- **Do** verify 1440, 1280, and 1024 layouts after component changes.
- **Do** use the shared table/form state primitives before inventing a local empty or error layout.
- **Do** preserve context during loading and show an explicit recovery action on errors.

### Don't:
- **Don't** introduce another accent blue or another status-tag shape.
- **Don't** make batch actions look like the page primary action.
- **Don't** use rounded card stacks or nested cards for information hierarchy.
- **Don't** reduce functional text below 11px.
- **Don't** hide validation errors in a generic toast or global alert only.
- **Don't** allow duplicate submits while a save or submit action is running.
- **Don't** rely on color alone for status; keep the text label.
- **Don't** hide horizontal overflow without an explicit scroll affordance.

## Screenshot Acceptance

- Golden baselines live in `qa/visual-regression/baseline/screens/` and are protected by the manifest in `qa/visual-regression/baseline/manifest.json`.
- Run `.\qa\visual-regression\run.ps1` for comparison. Use `-Update` only after reviewing the actual screenshot and diff.
- A visual change is not accepted unless the same case also passes interaction, console, request, offline-dependency, label, duplicate-ID and horizontal-overflow checks.
- Loading-state screenshots must freeze the corresponding timer so the captured frame is deterministic.
- Tables may scroll internally, but the page itself must not introduce horizontal overflow at 1024, 1280 or 1440.

## Cross-Page Data Integrity

- A detail page must render from the selected record ID, never from a hardcoded default record.
- List filters, expanded query state, visible result set, selected rows and scroll position survive detail navigation when the user returns.
- Unsaved detail edits are stored as a session draft, restored after refresh, and guarded when navigating away.
- Cross-page order, customer, department, related contract, quantity and status values must come from the same source record.
- Business-flow acceptance lives in `qa/business-flow/`; visual regression alone is not sufficient to prove a workflow.

## Role Permissions & Recovery

- Roles are explicit: operator, auditor, viewer, expired session, and admin. The default operator role must preserve the existing happy-path UI.
- Read-only roles keep data visible but disable write actions, show a clear permission notice, and make form controls read-only.
- Permission checks must exist in both DOM gating and the action handler; hiding or disabling a button alone is not sufficient.
- Offline and timeout failures must never produce a false success state. Preserve entered content and provide a retry action.
- Retrying an operation must be idempotent: the action stays disabled while busy and a repeated click cannot create duplicate business records.
- Destructive or state-changing actions that are denied must not change counts, rows, modals, or stored draft state.
- Role and recovery acceptance lives in `qa/role-recovery/`.

## Unified Release Gate

- `qa/run-all.ps1` is the only release command. It runs visual regression, business flows, and role/recovery acceptance in sequence.
- A release is allowed only when preflight, Golden baseline integrity, and all three suites pass.
- Skipping a required suite is a partial check and must never be reported as releasable.
- Each release run records a source fingerprint, QA-definition fingerprint, tool/browser versions, per-suite logs, and archived HTML/JSON/Markdown reports.
- Manual visual and business review must follow `qa/release-gate/RELEASE-CHECKLIST.md`; automation does not replace approval of intentional Golden changes.
