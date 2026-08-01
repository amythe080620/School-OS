# 05_UI_UX_DESIGN_SYSTEM.md
## School OS — Mobile-First UI/UX Design System

**Document Status:** 🔒 LOCKED — Approved & Ratified as Permanent Project Constitution (Phase 0) — Revision 2 (Post Enterprise Design Review). No further modification without explicit owner-approved revision request.
**Version:** 1.0
**Status:** LOCKED
**Architecture State:** APPROVED
**Document Owner:** Chief Enterprise Software Architect
**Authority:** This document implements `01_MASTER_HANDBOOK.md` (LOCKED), `02_SYSTEM_ARCHITECTURE.md` (LOCKED), `03_DATABASE_ARCHITECTURE.md` (LOCKED), and `04_API_STANDARDS.md` (LOCKED). Where any apparent conflict exists, those documents take precedence and this document must be corrected to match them.
**Scope Note:** This document defines design **philosophy, standards, patterns, and reusable rules only**. It contains **no React, HTML, CSS, or Tailwind code**. Concrete component implementation is a future, separate deliverable strictly bound by this document.

---

## 1. Design Philosophy

- School OS is designed for **non-technical, time-constrained users** (parents checking a notice between tasks, teachers marking attendance mid-class, administrators processing many records) — clarity and speed of task completion always outrank visual novelty.
- The design system exists so that **every screen, on every portal, feels like it belongs to one product** — a Parent switching from the Parent Portal to a school's Public Website, or a Teacher moving between web and a future mobile app, must never feel like they've entered a different product.
- Design decisions are **traceable to the Product Principles in `01_MASTER_HANDBOOK.md` Section 15** (Mobile-First, API-First, Security, Performance, Scalability, UI/UX, Coding, Development) — this document operationalizes the UI/UX Philosophy specifically, not in isolation from the rest.
- This document produces **rules and tokens**, not fixed pixel-for-pixel mockups — implementation teams apply these rules consistently across every screen, current and future.

---

## 2. Mobile-First Principles

- Every screen is designed starting from the smallest supported mobile viewport (Section 3) and progressively enhanced upward — no screen is designed desktop-first and shrunk down.
- Primary actions on any screen are reachable with one hand on a mobile device (thumb-zone awareness), consistent with the Touch Target Standards (Section 36).
- Content hierarchy is vertical-first (single-column stacking) at the smallest breakpoint; multi-column layouts are a progressive enhancement for larger viewports, never a requirement for the core experience.
- Every feature must be fully usable on mobile — a feature that only "works acceptably" on desktop does not meet the Definition of Done inherited from `01_MASTER_HANDBOOK.md` Section 16.

---

## 3. Responsive Breakpoints

The system defines four conceptual breakpoint tiers. Exact pixel values are a token-level implementation detail (Section 42), but the tiers and their design intent are fixed here:

| Tier | Intent |
|---|---|
| **Compact (mobile)** | Default, mobile-first baseline; single-column, bottom-navigation-driven (Section 22) |
| **Medium (large phone / small tablet)** | Slight density increase; some two-column layouts for list+preview patterns |
| **Expanded (tablet / small desktop)** | Persistent side navigation becomes viable; multi-column dashboards |
| **Large (desktop)** | Full information density; side navigation plus multi-panel layouts for data-heavy roles (Admin Portal) |

Every component in this system must define its behavior at the Compact tier at minimum; behavior at larger tiers is an enhancement, never a prerequisite for a component to ship.

---

## 4. Grid System

- A consistent column-based grid underlies all layouts, scaling column count with breakpoint tier (Section 3) — e.g., fewer columns at Compact, more at Large — while preserving consistent gutter and margin proportions defined by the Spacing System (Section 11).
- Content never touches the viewport edge; a minimum margin is enforced at every breakpoint.
- The grid is the same underlying system across every portal (Admin, Teacher, Parent, Student, Public Website) — portals differ in content density and navigation pattern, never in the underlying grid logic.

---

## 5. Layout Standards

- Every screen follows a consistent structural template appropriate to its tier: a persistent navigation region (Sections 22–23), a primary content region, and where relevant, a contextual action region — laid out consistently so users build a transferable mental model across the product.
- Data-dense screens (Admin Portal reports, Teacher gradebooks) use progressive disclosure (summary first, detail on demand) rather than presenting maximum density by default, especially at Compact tier.
- Layouts never rely on horizontal scrolling for primary content at Compact tier, except where a Table/Data Grid (Section 19) explicitly requires it and provides a clear affordance for that scroll.

---

## 6. Navigation Standards

- Navigation structure is consistent per role (per `01_MASTER_HANDBOOK.md` Section 12 User Types) — a Teacher's navigation reflects a Teacher's tasks, a Parent's navigation reflects a Parent's tasks, never a single undifferentiated menu shown to everyone with irrelevant items hidden ad hoc.
- Primary navigation destinations are limited to the small set of top-level tasks a role performs most often (Section 22 Bottom Navigation); secondary and rarely used destinations live one level deeper, never crowding primary navigation.
- Navigation is never more than a few taps deep for any primary task — depth is a design defect to be caught in review, not an acceptable tradeoff for organization.

---

## 7. Information Architecture

- Information architecture is organized around the Business Modules defined in `01_MASTER_HANDBOOK.md` Section 14, mapped to each role's relevant subset — a Parent never sees Staff Information Module navigation; a Teacher never sees Platform Administration navigation.
- Every piece of information has exactly one clear "home" location in the architecture; the same data is never presented through two divergent, inconsistent navigation paths.
- Cross-module relationships (e.g., a Student's Attendance visible from both the Student's profile and the Attendance module) are surfaced as contextual links between homes, not as duplicated architecture.

---

## 8. User Journey Principles

- Every core journey (e.g., a Parent checking their child's attendance, a Teacher marking a homework grade, an Admin onboarding a new Student) is mapped end-to-end and optimized for the fewest steps that remain clear — efficiency is measured in task completion, not screen count alone.
- Journeys degrade gracefully: an interrupted journey (e.g., lost connectivity mid-form, per Section 32 Offline UX) can always be resumed without data loss where technically feasible.
- Every journey ends with clear, unambiguous confirmation of the outcome (Sections 31/33) — a user never has to guess whether their action succeeded.

---

## 9. Typography System

- A single, consistent type scale (a fixed set of font sizes, weights, and line-heights, defined once as design tokens per Section 42) is used across every portal — no screen introduces a one-off font size.
- The type scale is optimized for legibility at small mobile sizes first — this includes a defined minimum body-text size below which readability is compromised on a mobile device, which the scale never goes below.
- Hierarchy (headings, body, captions, labels) is expressed through the fixed scale consistently, so a "heading" looks like a heading on every screen, never redefined per-feature.

---

## 10. Color System

- Color is defined as a token-based **semantic system** (e.g., primary, secondary, success, warning, danger, neutral surface/text tiers) rather than raw hex values scattered through the product — every screen consumes semantic tokens, never a one-off color value.
- Color carries consistent meaning platform-wide: a "danger" color always signals the same class of state (destructive action, error) everywhere it appears — color meaning is never repurposed per-screen.
- Every semantic color pairing (text-on-background, icon-on-surface, etc.) meets the contrast requirements defined in the Accessibility Standards (Section 34) at both Light and Dark Mode (Section 38) variants.
- Color is never the *sole* carrier of meaning (e.g., a status is never conveyed by color alone) — see Section 34.

---

## 11. Spacing System

- A single spacing scale (a fixed, limited set of spacing values used for padding, margin, and gaps) underlies every layout and component — arbitrary, one-off spacing values are not permitted.
- The spacing scale is consistent across breakpoints in its logical steps, though the specific values used at a given breakpoint may increase density appropriately (Section 3).
- Consistent spacing is what makes the product feel like "one system" at a glance, independent of which module or portal is being viewed.

---

## 12. Iconography Standards

- A single, consistent icon set is used platform-wide — icons are never mixed from visually inconsistent sets within the same product.
- Icons are always paired with a text label for primary navigation and primary actions at Compact tier (Section 36), since icon-only interfaces are not reliably interpretable by all users, especially less technical ones (Section 1).
- Icons follow the same semantic-meaning consistency rule as color (Section 10) — an icon's meaning is fixed platform-wide, never reused for a different purpose on a different screen.

---

## 13. Elevation & Shadows

- Elevation (the perceived stacking order of surfaces — cards above background, dialogs above cards, etc.) is expressed through a small, fixed set of elevation levels, each with a consistent shadow/visual treatment.
- Elevation is used to communicate interaction hierarchy (e.g., what is currently modal/blocking vs. passive), not as decoration — every elevated surface has a functional reason to be elevated.
- Elevation levels remain perceivable in Dark Mode (Section 38), where shadow alone may be less visible — elevation is achieved through a combination of shadow and surface-tone adjustment, never shadow alone.

---

## 14. Border Radius Standards

- A single, small set of border-radius values is used consistently across components (e.g., a small radius for inputs/buttons, a larger radius for cards/dialogs) — radius values are never chosen ad hoc per component.
- Radius conventions are applied consistently regardless of portal, reinforcing the "one product" principle (Section 1).

---

## 15. Component Design Principles

- Every component is designed **once**, centrally, and reused everywhere it applies — no portal or module builds a divergent one-off version of a component that already exists (directly extending the Coding Philosophy's reusability principle from `01_MASTER_HANDBOOK.md` Section 15.7 into design).
- Every component defines and documents its states explicitly: default, hover/focus (where applicable), active, disabled, loading, and error — a component is not considered design-complete until all applicable states are defined.
- Every component is designed to be composable and role-agnostic at the component level — role-specific behavior is applied through configuration/content, not through forking the component itself.

---

## 16. Button Standards

- A small, fixed set of button variants exists (e.g., primary, secondary, destructive, tertiary/text) — each with one clear, consistent purpose, never mixed or reinterpreted per screen.
- Exactly one primary (highest-emphasis) action is typically present per screen or per logical section, so users are never uncertain which action is the "main" one.
- Destructive actions (e.g., a hard action affecting a business-significant record) use the destructive variant consistently and, per Section 17, are paired with a confirmation step reflecting the Soft Delete Strategy in `03_DATABASE_ARCHITECTURE.md` Section 2.6.
- Buttons always meet the Touch Target Standards (Section 36) regardless of visual size.

---

## 17. Form Standards

- Forms are single-column at Compact tier (Section 2), grouped into logical sections with clear section labels for longer forms, rather than one undifferentiated long list of fields.
- Required vs. optional fields are marked consistently platform-wide using one fixed convention.
- Field labels are always visible (not placeholder-only), since placeholder-as-label disappears on input and harms usability for less technical users (Section 1).
- Destructive or high-consequence form submissions (e.g., finalizing a Payment, retiring a Student) require an explicit confirmation step before submission completes, consistent with the Idempotency Standards in `04_API_STANDARDS.md` Section 20 (a confirmed, single submission maps to a single idempotent request).
- Long forms support partial-progress preservation where technically feasible, consistent with the Offline UX and journey-resumability principles (Sections 8, 32).

---

## 18. Input Validation UX

- Validation feedback is field-level and immediate where feasible (e.g., on blur), rather than surfaced only after full-form submission — this directly reflects the layered Validation Standards in `04_API_STANDARDS.md` Section 21, giving the user the earliest possible signal.
- Validation error messages are specific and actionable (what's wrong, how to fix it) — never a generic "invalid input" message.
- A form with validation errors clearly indicates *which* fields have errors (visually and via the Accessibility Standards in Section 34, e.g., programmatically associated error text) without requiring the user to hunt for them.
- Server-side validation errors returned via the Standard Error Response Format (`04_API_STANDARDS.md` Section 9) are mapped back to the corresponding field(s) wherever the error is field-specific, rather than shown only as a generic top-of-form message.

---

## 19. Tables & Data Grids

- Tables/Data Grids are the standard pattern for dense, multi-attribute, comparison-oriented data (e.g., an Admin's Student roster, a Teacher's gradebook) — Cards (Section 20) are preferred instead wherever the data is better consumed as scannable summaries rather than row/column comparison.
- At Compact tier, a Table defaults to showing only the small number of columns most essential to the task, with secondary columns available on demand (e.g., via row expansion or a Detail screen, Section 27) — a Table is never forced to a raw, unreadably compressed multi-column layout on a small viewport.
- Where horizontal scrolling within a Table is unavoidable at Compact tier (Section 5), the primary identifying column (e.g., Student name) remains pinned/visible so the user never loses row context while scrolling.
- Sorting (per `04_API_STANDARDS.md` Section 12) and Filtering (Section 25) affordances on a Table follow the platform-wide Filter UX and remain visibly indicated when active, consistent with Section 25.
- Row-level actions (edit, view detail, retire) follow the Button Standards (Section 16) and are consistently positioned across every Table in the product.
- Large Tables are always paginated (per `04_API_STANDARDS.md` Section 10) — a Table never attempts to render an entire unbounded collection client-side.

---

## 20. Cards

- Cards are the standard container pattern for summarizing a single entity or grouped set of related data points (e.g., a Student summary, a Fee Invoice summary) for scannable, list-based consumption — the mobile-friendly counterpart to Tables (Section 19) for the same underlying data where row/column comparison isn't the primary task.
- A card's structure (primary identifier, key secondary details, primary action) follows a consistent internal layout convention platform-wide, so users can scan cards from different modules with the same learned pattern.
- Cards use the Elevation (Section 13) and Border Radius (Section 14) tokens consistently; a card never has bespoke shadow or radius treatment.

---

## 21. Dialogs & Drawers

- **Dialogs** are used for focused, blocking interactions that require a decision before the user can continue (e.g., destructive-action confirmation per Section 16) — they are never used for large, complex forms better suited to a full screen or drawer.
- **Drawers** (bottom sheets at Compact tier, side panels at larger tiers) are used for supplementary content or medium-complexity actions that benefit from retaining context of the underlying screen.
- Both patterns are dismissible in a consistent, predictable way (explicit close action; backdrop-tap where non-destructive) and never trap a user without a clear way out.

---

## 22. Bottom Navigation

- Bottom navigation is the **primary navigation mechanism at Compact tier** (Section 2), consistent with mobile-first, thumb-reachable interaction (Section 36).
- Bottom navigation holds a small, fixed number of top-level destinations (Section 6) — it is never used for more items than can be comfortably distinguished and reached with one hand.
- Bottom navigation is role-specific (Sections 6–7) — its exact destinations differ by portal, but its visual and interaction pattern is identical everywhere it appears, reinforcing the "one product" principle.

---

## 23. Top Navigation

- Top navigation carries the current context (which portal, which section) and global, always-available actions (e.g., notifications entry point, account/profile access, search where applicable).
- At Compact tier, top navigation is minimal, ceding primary navigation to the Bottom Navigation pattern (Section 22); at Expanded/Large tiers, top navigation may absorb more direct navigation entries as space allows.
- Top navigation is persistent across a role's core screens, never disappearing unexpectedly and disorienting the user's sense of location.

---

## 24. Search UX

- Search is available from a consistent, predictable location within a role's navigation wherever a searchable resource (per `04_API_STANDARDS.md` Section 13) exists.
- Search provides immediate, clear feedback for three states at minimum: results found, no results found (Section 30 Empty States), and search in progress (Sections 28–29 Loading States).
- Search never silently searches beyond the user's authorized tenant/branch scope — search UX never implies broader visibility than the platform actually grants (consistent with `04_API_STANDARDS.md` Section 13).

---

## 25. Filter UX

- Filters are presented using a consistent interaction pattern platform-wide (e.g., a dedicated filter panel/sheet) rather than a different filtering mechanism invented per screen.
- Active filters are always visibly indicated, with a clear, single-action way to clear an individual filter or all filters at once.
- Filter options exposed in the UI are always a subset of the whitelisted filterable fields defined in `04_API_STANDARDS.md` Section 11 — the UI never implies a filter capability the API doesn't actually support.

---

## 26. Dashboard Design

- Dashboards (Reporting & Analytics Module, per `01_MASTER_HANDBOOK.md` Section 14 and `03_DATABASE_ARCHITECTURE.md` Section 3.12) lead with the small number of metrics most relevant to that role's daily decisions, not an exhaustive data dump.
- Dashboard widgets follow the Card pattern (Section 20) for visual consistency and are individually loading-state-aware (Section 28), so one slow widget never blocks the perceived load of the rest of the dashboard.
- Dashboards are responsive by priority: at Compact tier, the highest-priority metrics appear first in a single column; lower-priority widgets are available further down or behind a "view more," never simply cut off.

---

## 27. List & Detail Patterns

- List screens show scannable summaries (via Cards, Section 20, or Tables, Section 19, depending on data shape) with clear navigation into a Detail screen for the full record.
- At Compact tier, List and Detail are separate screens (navigation-based); at Expanded/Large tiers, a List+Detail split-view is a permitted enhancement, never a requirement.
- Every Detail screen provides a consistent, predictable way back to its originating List, preserving the user's prior scroll/filter/sort state (per `04_API_STANDARDS.md` Sections 10–12) wherever feasible, so returning from a Detail view doesn't lose context.

---

## 28. Loading States

- Every asynchronous operation (API call per `04_API_STANDARDS.md`) has an explicit, visible loading state — the UI never appears frozen or silently unresponsive while waiting on a request.
- Loading states are scoped to the smallest relevant region (a single widget, a single list) rather than blocking an entire screen, wherever the underlying data regions are independent — this directly reflects the Resilience & graceful-degradation principle in `02_SYSTEM_ARCHITECTURE.md` Section 16.
- Loading states that exceed a reasonable duration provide an indication of continued progress (not just an indefinite spinner), consistent with the API Performance Standards in `04_API_STANDARDS.md` Section 28 distinguishing quick lookups from longer report/aggregation operations.

---

## 29. Skeleton Loaders

- Skeleton loaders (structural placeholders approximating the eventual content's shape) are the preferred loading pattern for list, card, and table-based content (Sections 19–20), since they reduce perceived layout shift compared to a generic spinner.
- A skeleton's shape always approximates its eventual real content's layout, so the transition from skeleton to loaded content feels stable rather than jarring.
- Skeleton loaders are used specifically for **initial content load**; subsequent, smaller updates (e.g., refreshing one widget) may use a lighter-weight loading indicator (Section 28) instead of a full skeleton.

---

## 30. Empty States

- Every list, table, search result, or data view that can legitimately be empty defines an explicit Empty State — a blank screen or blank list with no explanation is never acceptable.
- An Empty State clearly communicates *why* the view is empty (no data yet vs. no results for the current filter/search) and, where a relevant action exists (e.g., "create the first Student"), surfaces that action directly.
- Empty State messaging is written for the least technical user in that role, consistent with the Design Philosophy (Section 1).

---

## 31. Error States

- Every screen defines a clear Error State for when its underlying request fails, using the Standard Error Response Format from `04_API_STANDARDS.md` Section 9 to present an appropriately specific, human-readable message — never a raw technical error surfaced to the user.
- Error States always provide a clear next step (retry, go back, contact support), consistent with the Resilience principle of never leaving a user at a dead end.
- Authorization-denial errors (`403`/`404` per `04_API_STANDARDS.md` Section 9) are presented using calm, non-alarming, uniform messaging that does not reveal whether the underlying resource exists in another tenant — the UI never contradicts the API's deliberate non-disclosure behavior.

---

## 32. Offline UX

- Consistent with the Mobile-First Philosophy's connectivity awareness (`01_MASTER_HANDBOOK.md` Section 15.1), every screen degrades gracefully rather than failing silently when connectivity is lost or unstable.
- The UI clearly indicates when the user is offline or a request could not be completed due to connectivity, distinct from a generic Error State (Section 31), since the appropriate next step (wait/retry) differs from a true server error.
- Where technically feasible, in-progress form input is preserved locally so a connectivity interruption does not force the user to re-enter data already typed, consistent with the journey-resumability principle (Section 8).
- Offline UX is a resilience/degradation pattern, not a claim of full offline-first operation — per `01_MASTER_HANDBOOK.md` Section 18 (Assumptions & Constraints), full offline-first capability remains a future expansion item, not a Phase 0 requirement.

---

## 33. Notifications & Toasts

- **Toasts** are used for brief, non-blocking confirmation of a completed action (e.g., "Attendance saved") and auto-dismiss without requiring user interaction.
- **In-app Notifications** (per `03_DATABASE_ARCHITECTURE.md` Section 3.8 and `04_API_STANDARDS.md` Section 23) are persistent, accessible from a consistent location in Top Navigation (Section 23), and represent events the user may need to act on or reference later — Toasts and Notifications are never conflated into the same mechanism.
- Every state-changing action that a Toast confirms has a deterministic, unambiguous outcome message — a Toast never says something succeeded when the underlying request is still pending or has failed.

---

## 34. Accessibility Standards (WCAG)

- The platform targets **WCAG 2.1 Level AA** conformance as its baseline standard across every portal — accessibility is a Definition-of-Done requirement (`01_MASTER_HANDBOOK.md` Section 16), not a later-phase enhancement.
- Color contrast for text and meaningful UI elements meets AA contrast ratios in both Light and Dark Mode (Sections 10, 38).
- No information is conveyed by color alone (Section 10); status, error, and validation states always pair color with text, icon, or both.
- All interactive elements are reachable and operable via keyboard (Section 35) and are correctly exposed to assistive technology (semantic roles, labels, and states) — this applies identically across every portal, including Public Website.
- Motion (Section 37) respects user preference for reduced motion where the underlying platform exposes that signal.

---

## 35. Keyboard Navigation

- Every interactive element is reachable in a logical, predictable tab order that follows the visual/reading order of the screen.
- Focus is always visibly indicated — an interactive element never loses its visible focus state for the sake of aesthetics.
- Modal surfaces (Dialogs, Drawers — Section 21) trap focus appropriately while open and reliably return focus to a sensible location on close, so keyboard users are never "lost" after closing an overlay.
- Keyboard navigation is treated as a first-class interaction mode, not a fallback — this is primarily relevant to Expanded/Large tiers (desktop, Admin Portal power users) but the underlying semantic requirements apply platform-wide.

---

## 36. Touch Target Standards

- Every interactive element meets a minimum touch target size sufficient for reliable one-handed mobile interaction, consistent with the Mobile-First Principles (Section 2) — visually small icons or links are always given adequate surrounding tappable area even if their visual size is smaller.
- Adjacent interactive elements maintain adequate spacing (per the Spacing System, Section 11) to prevent accidental mis-taps, particularly in dense Table/Data Grid contexts (Section 19).
- Touch target standards apply uniformly regardless of portal — an Admin Portal used on a tablet is held to the same standard as the Parent Portal on a phone.

---

## 37. Animation & Motion Principles

- Motion is used purposefully — to communicate a state transition, spatial relationship, or system feedback — never as decoration disconnected from function.
- Motion is fast and unobtrusive by default; nothing in a primary task flow is gated behind a slow, unskippable animation.
- Motion respects reduced-motion accessibility preferences (Section 34) by offering an equivalent, non-animated (or reduced-animation) transition rather than removing the feedback entirely.
- Motion timing and easing are defined once as a small set of tokens (Section 42) and reused consistently, rather than bespoke timing values per component.

---

## 38. Dark Mode

- Dark Mode is a first-class, fully supported theme, not an inverted afterthought — every semantic color token (Section 10) has both a Light and Dark value defined together, from the same design pass.
- Elevation (Section 13), contrast (Section 34), and brand colors (Section 41) are all re-validated specifically in Dark Mode, since techniques that work in Light Mode (e.g., shadow-only elevation) do not automatically translate.
- Users can select their preferred mode, and the platform respects system-level theme preference as the sensible default where the underlying platform exposes that signal.

---

## 39. Internationalization (Hindi, English, Future Languages)

- All user-facing text is externalized (never hard-coded inline in a way that resists translation) so that English, Hindi, and future languages can be added without restructuring components — this is a binding requirement on every component built under this design system, not an implementation nicety.
- Layouts accommodate variable text length across languages (e.g., Hindi or a future language producing longer strings than English for the same label) without breaking — components are designed with flexible, not fixed-width, text containers wherever text appears.
- Typography (Section 9) supports the full character sets required by every supported language at every defined type-scale size, validated specifically for Hindi (Devanagari script) legibility at small mobile sizes.
- Date, time, and number formatting follow locale-appropriate conventions per the active language/region setting, consistent across every portal.

---

## 40. Print Layout Philosophy

- Specific business documents that are commonly printed (e.g., report cards, fee invoices/receipts, ID-adjacent administrative records) define a dedicated print-optimized layout, distinct from their on-screen presentation — navigation chrome, buttons, and non-essential UI are never included in print output.
- Print layouts prioritize clarity and correctness of the underlying data (matching the record's data exactly as stored, per `03_DATABASE_ARCHITECTURE.md` Section 2.8 row-level history where a specific historical version is being printed) over visual flourish.
- Print layout support is scoped to documents with a genuine institutional printing need, not applied blanket across every screen in the product.

---

## 41. Branding Guidelines

- School OS as a **platform** has its own consistent brand identity (logo, primary brand color, tone) used on the Platform Administration surfaces, Super Admin-facing screens, and the platform's own marketing presence.
- Each **School** (tenant) may apply School-level branding (e.g., school name, logo, and a constrained set of accent-color customization) to their School-owned surfaces (Public Website, Parent/Teacher/Student/Admin portals for that School), consistent with the School-owned CMS/Settings ownership defined in `03_DATABASE_ARCHITECTURE.md` Sections 3.2 and 3.9.
- School-level branding customization is always constrained within this design system's tokens (color, typography, spacing) — a School can apply its identity, but can never override accessibility (Section 34), component structure, or navigation patterns, since those are platform-guaranteed, not tenant-configurable.

---

## 42. Design Tokens Philosophy

- All visual decisions in this document (color, typography, spacing, radius, elevation, motion timing) are ultimately expressed as a single, centrally maintained set of **design tokens** — named, reusable values that every component consumes, rather than components each defining their own values.
- Tokens are the single point of change: updating a token (e.g., adjusting the primary brand color, or a spacing value) propagates consistently everywhere that token is used, rather than requiring per-screen edits.
- Tokens are structured in tiers: **global tokens** (raw platform-wide values) → **semantic tokens** (purpose-named, e.g., "color-danger," "space-section-gap") → **component tokens** (a component's specific reference to a semantic token) — components always consume semantic or component tokens, never raw global values directly, so meaning stays attached to usage.
- This tiered token structure is what makes School-level branding (Section 41) possible without forking the design system: School customization operates only at a constrained slice of the global/semantic tier, never at the component tier.

---

## 43. Component Reusability Standards

- A component is built once in a shared, central location and consumed by every portal and module that needs it — no portal maintains its own divergent copy of a component that already exists elsewhere in the system, directly extending `01_MASTER_HANDBOOK.md` Section 15.7 (Coding Philosophy) into the design/component layer.
- Before a new component is created, the existing component library is checked for a fitting match; a near-fit is extended through composition/configuration rather than duplicated and modified.
- Component variants (Section 16 Buttons, Section 20 Cards, Section 19 Tables, etc.) are finite, explicit, and documented — a component is never given an undocumented one-off variant for a single screen's convenience.

---

## 44. Performance UX Guidelines

- Perceived performance is treated as seriously as actual backend performance (`02_SYSTEM_ARCHITECTURE.md` Section 17, `04_API_STANDARDS.md` Section 28): Loading States (Section 28), Skeleton Loaders (Section 29), and scoped (not full-screen) loading regions exist specifically to keep the product feeling fast even when a request takes time.
- Heavy visual assets (images, icons) are sized and delivered appropriately for the requesting device/breakpoint rather than uniformly oversized, consistent with Mobile-First performance expectations, especially on constrained networks (`01_MASTER_HANDBOOK.md` Section 15.1).
- Interfaces avoid layout shift during load wherever possible (Section 29 Skeletons existing specifically to prevent this), since unexpected shifting content is both a performance-perception and an accessibility/usability problem.

---

## 45. Future Mobile App Consistency

- Every standard in this document is defined at the level of **principle and token**, not web-specific markup, specifically so it transfers directly to a future native/hybrid Mobile App (`02_SYSTEM_ARCHITECTURE.md` Section 4.1) without a parallel, divergent design system being invented later.
- Navigation patterns already mobile-native in spirit (Bottom Navigation, Section 22; Drawers as bottom sheets, Section 21) are chosen specifically because they map naturally onto native mobile idioms, minimizing translation work when a native app is built.
- A future Mobile App consumes the same design tokens (Section 42) and the same API contracts (`04_API_STANDARDS.md` Section 1, "one contract, many clients") as the web portals — the visual and interaction language a user learns on web transfers directly, satisfying the "one product" principle (Section 1) across form factors, not just across web portals.

---

## 46. Explicit Non-Goals of This Document

- This document does not generate React, HTML, CSS, or Tailwind code of any kind.
- This document does not define exact pixel values, hex codes, or font files — only the tiered token structure (Section 42) those values must eventually populate.
- This document does not define API contracts (`04_API_STANDARDS.md`, already locked) or database schema (`03_DATABASE_ARCHITECTURE.md`, already locked).
- This document does not define specific marketing copy or School-specific branding assets — only the constrained customization boundary (Section 41) within which they must fit.

---

**End of 05_UI_UX_DESIGN_SYSTEM.md**
