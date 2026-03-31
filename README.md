# Jacksonville Data Explorer

A React application that displays map data cards from the UrbanSDK API with multi-dim filtering, searching, sorting, and interactive Mapbox GL map previews in a detail panel.

## Quick Start

```bash
npm install
npm run dev        # Start dev server at http://localhost:5173
npm test           # Run tests
npm run build      # Production build
```

### Mapbox Setup (optional)

To enable interactive map previews in the card detail panel:

```bash
cp .env.example .env
# Edit .env and add your Mapbox token
```

The app works fully without a token. The map previews will show a fallback message.

## Architecture Decisions

### Project Structure

```
src/
  styles/
    tokens.css                # Design tokens, reset, reduced motion (global)
    layout.css                # App layout, toolbar, responsive breakpoints (global)
  api/
    cards.ts                  # Fetch layer with abort support and offline detection
    cards.test.ts             # Colocated test
    index.ts                  # Barrel export
  components/
    CardGrid/                 # Card display domain
      CardImage/
        CardImage.tsx         # Image with error fallback
        CardImage.css         # Image styles
      CardGrid.tsx            # Renders filtered card list with result count
      CardGrid.types.ts       # Props for CardGrid, CardItem, CardDetail, CardImage
      CardGrid.css            # Card grid and card styles
      CardItem.tsx            # Individual card with hover/focus/press states
      CardDetail.tsx          # Slide-over detail panel with map toggle
      CardDetail.css          # Detail panel styles
      CardGrid.test.tsx       # Colocated test
      index.ts                # Barrel export
    Filters/                  # Filter domain
      FilterSidebar.tsx       # Persistent sidebar (desktop) / drawer (mobile)
      FilterChips.tsx         # Multiselect chips with counts
      Filters.types.ts        # Props for filter components
      Filters.css             # Sidebar, chips, groups styles
      FilterChips.test.tsx    # Colocated test
      index.ts                # Barrel export
    Map/                      # Map visualization domain
      DataMap.tsx             # Lazy loaded Mapbox GL map with auto styling
      DataMap.types.ts        # Legend, props types
      DataMap.css             # Map, tooltip, legend styles
      mapUtils.ts             # Color expressions, tooltips, bounds, formatting
      index.ts                # Barrel export
    ui/                       # Generic reusable primitives (one dir per component)
      Drawer/
        Drawer.tsx            # Reusable left slide-in drawer with overlay and focus trap
        Drawer.css
      EmptyState/
        EmptyState.tsx        # Empty/no-results state with query context
        EmptyState.css
      ErrorBoundary/
        ErrorBoundary.tsx     # Class-based error boundary with key reset
      ErrorMessage/
        ErrorMessage.tsx      # Error state with retry button
        ErrorMessage.css
      SearchInput/
        SearchInput.tsx       # Debounced search with clear button
        SearchInput.css
        SearchInput.test.tsx  # Colocated test
      Skeleton/
        Skeleton.tsx          # Shimmer loading cards
        Skeleton.css
      SlidePanel/
        SlidePanel.tsx        # Reusable right slide-over panel with overlay and focus trap
        SlidePanel.css
      SortSelect/
        SortSelect.tsx        # Sort by name or source
        SortSelect.css
      ThemeToggle/
        ThemeToggle.tsx       # Light/dark/system theme switcher
        ThemeToggle.css
      ui.types.ts             # Shared props for UI primitives
      index.ts                # Barrel export
  hooks/
    useCards.ts               # Data fetching with loading/error/retry/timeout
    useCards.test.ts          # Colocated test
    useFilterParams.ts        # URL persisted multifilter state
    useFilterParams.test.ts   # Colocated test
    useFocusTrap.ts           # Keyboard focus trap for modal/drawer components
    useTheme.ts               # Theme preference with localStorage persistence
    index.ts                  # Barrel export
  types/
    card.ts                   # Card type, sort options, filter dimension config
    index.ts                  # Barrel export
  utils/
    filterCards.ts            # Filter/sort logic and faceted count computation
    highlight.tsx             # Search term highlighting for card text
    filterCards.test.ts       # Colocated test
    index.ts                  # Barrel export
  App.tsx                     # Root layout: header, sidebar, content area, footer
  main.tsx                    # Entry point with BrowserRouter and ErrorBoundary
  index.css                   # Imports global styles (tokens + layout)
```

**Why this structure:**

- **Colocated styles**: each component has its own `.css` file in the same directory. Global tokens and layout live in `styles/`. Deleting a component removes its styles automatically.
- **Colocated tests**: each test sits next to its source file so they move together during refactors.
- **Colocated types**: each directory has a `.types.ts` file separating type definitions from rendering logic.
- **Barrel exports**: every directory has an `index.ts` so imports stay clean (`from "./components/ui"` instead of `from "./components/ui/SearchInput/SearchInput"`).
- **One directory per UI primitive**: each `ui/` component is self-contained in its own folder with `.tsx`, `.css`, and optional `.test.tsx`.
- **Domain-based grouping**: `CardGrid/` for card display, `Filters/` for filtering, `Map/` for visualization. Each domain can grow independently.
- **Reusable primitives**: `ui/` contains only generic components with no domain knowledge (`SlidePanel`, `Drawer`, `CardImage`). These could be extracted to a shared component library.
- **Isolated layers**: API, hooks, types, and utils have no UI dependencies, making them testable and replaceable independently.

### State Management

**URL search params via `useSearchParams`**: All filter, search, and sort state lives in the URL. This was chosen over React state or a state library because:

- Filters are shareable via URL (copy/paste `?source=FDOT+2019&category=Transit`)
- Browser back/forward navigates filter changes naturally
- State survives page refreshes without persistence logic
- No external state library needed at this scale

The `useFilterParams` hook abstracts all URL serialization, so components call `toggleFilter("source", "FDOT 2019")` without touching `URLSearchParams` directly. Sort params are validated against allowed values on read...invalid URL params silently fall back to defaults rather than crashing.

### Data Fetching

A custom `useCards` hook with manual `fetch` + `AbortController` was chosen over React Query because:

- Single endpoint with no caching/invalidation complexity
- Keeps dependencies minimal
- Demonstrates understanding of fetch lifecycle (loading, error, abort, timeout, offline)

The hook includes a 30 second timeout via `AbortController`, distinguishes timeout aborts from cleanup aborts, and detects offline state via `navigator.onLine` for specific error messaging.

For a production app with multiple endpoints, React Query or SWR would be the better choice.

### Config Driven Multi-Filter System

The filter system is designed to scale. Adding a new filter dimension requires a single config entry:

```ts
// types/card.ts
export const FILTER_DIMENSIONS: FilterDimension[] = [
  { key: "source",   label: "Data Source", accessor: (card) => card.subLabel },
  { key: "category", label: "Category",    accessor: getCardCategory },
  // Adding a third dimension is one line:
  // { key: "year", label: "Year", accessor: (card) => extractYear(card) },
];
```

Everything else adapts automatically:
- **URL params**: `useFilterParams` reads/writes all dimensions generically
- **Sidebar UI**: `App.tsx` maps over `FILTER_DIMENSIONS` to render filter groups
- **Filter logic**: `filterAndSortCards()` loops dimensions (AND between dimensions, OR within)
- **Faceted counts**: `computeFacetCounts()` computes per-option counts respecting cross-dimension filters, so selecting "Demographics" updates the source counts to show only matching sources

### Component Design

- **`React.memo`** on FilterChips, SortSelect, CardItem, FilterSidebar: prevents re-renders when parent state changes don't affect these components
- **`useMemo`** for filtered/sorted results and faceted counts: avoids recomputing on every render
- **`useCallback`** for event handlers passed as props: stable references prevent child re-renders
- **Debounced search** (250ms) with cleanup on unmount: prevents excessive URL updates while typing
- **Lazy-loaded Mapbox** via `React.lazy` + `Suspense`: the mapbox-gl chunk only downloads when a user opens a card detail

### Error Boundaries

Error boundaries are placed at meaningful isolation points and not wrapped around every component:

| Boundary | Location | Purpose |
|----------|----------|---------|
| Root | `main.tsx` | Catches anything catastrophic |
| Card grid area | `App.tsx` | Card render errors don't break toolbar and filters |
| Detail panel | `CardGrid.tsx` | Panel crash doesn't take down the card list |

The panel boundary uses a composite `key` (`id-dataUrl`) to force a fresh boundary per card, preventing stale error state from carrying over.

### Reusable Layout Components

- **`SlidePanel`**: Generic right slide-over panel with overlay, scroll lock, focus trap, click outside to close, and slide-in animation. Used by `CardDetail`.
- **`Drawer`**: Generic left slide-in drawer with overlay, escape key handler, focus trap, and click outside to close. Used by `FilterSidebar` on mobile.

Both use the shared `useFocusTrap` hook to keep keyboard focus contained while open, and restore focus to the previously active element on close.

### Styling Approach

**Colocated CSS files with BEM naming and design tokens** was chosen over CSS-in-JS or utility classes because:

- **Zero runtime cost**: no JS execution for styles, unlike Styled Components or Emotion
- **Colocated per component**: each component imports its own `.css` file (`CardGrid.css`, `DataMap.css`), so styles live next to the components that use them
- **Design tokens** via CSS custom properties: colors, spacing, radii, and transitions centralized in `styles/tokens.css`, consumed by all component CSS
- **Theme switching** via `data-theme` attribute with light/dark/system modes
- **BEM naming** prevents class collisions without CSS Modules scoping
- **`prefers-reduced-motion`** disables all animations/transitions for accessibility

**Why not CSS Modules?** CSS Modules would provide automatic class scoping, which is the natural next step. The current BEM approach achieves the same collision safety manually. For a larger team or codebase, migrating to `.module.css` files would add compile-time guarantees without changing the architecture: each component already imports its own CSS file, so the migration path is straightforward.

**Why not CSS-in-JS?** Styled Components and Emotion add runtime overhead, increase bundle size, and are incompatible with React Server Components. The React ecosystem is moving away from runtime CSS-in-JS toward zero-runtime solutions.

### Accessibility

- **Semantic HTML:** `<article>`, `<header>`, `<main>`, `<footer>`, `<fieldset>` for filter groups, `role="dialog"` with `aria-modal` for modals
- **ARIA attributes:** `aria-pressed` on filter chips, `aria-expanded` on mobile filter trigger, `aria-label` on inputs and landmarks, `aria-live="polite"` for live result count updates
- **Keyboard support:** cards focusable with Enter/Space, panel and drawer close on Escape, focus trap keeps keyboard navigation contained within open modals, focus restored to trigger element on close, all interactive elements have `focus-visible` outlines
- **Screen reader:** `.sr-only` class for loading state announcements, descriptive alt text on images, result count announced on filter changes

### Responsive Design

- **Desktop (1024px+):** Persistent filter sidebar (280px) + full-width card grid
- **Tablet (769–1024px):** Sidebar collapses to slide-in drawer with filter trigger button showing active count badge, 2 column card grid
- **Mobile (<768px):** Drawer filters, single column cards, stacked toolbar, full screen detail panel

### Detail Panel

The slide-over panel provides a progressive disclosure pattern:

- Opens with the **static image preview** (instant, no network request)
- **"Explore on Map"** button toggles to an interactive Mapbox GL map (auto expands panel)
- **Expand toggle** widens the panel from 560px to 75vw for map exploration
- Panel auto closes when the selected card is filtered out (derived state, not effect)

### Map Viz

When activated, the map:

- Fetches the card's `dataUrl` GeoJSON on demand (not on panel open)
- Auto detects geometry type (Point vs. Polygon/MultiPolygon)
- **Color codes data** by the most meaningful property:
  - Categorical fields (e.g., school `LEVEL_`: Elementary, Middle, High) get distinct colors with a categorical legend
  - Numeric fields (e.g., traffic `aadt`, census `Total`) get a gradient ramp with min/mid/max labels
- Auto fits map bounds to the dataset extent
- Falls back gracefully when no Mapbox token is configured or dataUrl is missing

### Edge Cases Handled

| Edge Case | Solution |
|-----------|----------|
| Network timeout | 30s AbortController timeout with specific error message |
| Offline | `navigator.onLine` detection with specific messaging |
| Broken card images | Per-card fallback SVG icon via `onError` handler |
| Invalid URL filter params | Silently ignored...shows empty results with "Clear all filters" |
| Invalid sort params in URL | Validated against allowed values, falls back to defaults |
| Null/missing dataUrl | Conditional rendering with fallback message in detail panel |
| Duplicate card IDs in API | Composite key (`id` + `dataUrl`) for stable React keys |
| StrictMode double mount | Timeout abort distinguished from cleanup abort via ref flag |
| Debounce timer leak | Cleanup on unmount and on manual clear |
| Panel scroll lock | `SlidePanel` locks `body` overflow on open, restores on close |
| Focus trap | `useFocusTrap` keeps Tab/Shift+Tab contained within open modal or drawer |
| Error boundary stale state | Composite `key` forces fresh boundary per selected card |
| Card filtered while panel open | Derived state (`useMemo`) auto hides panel...no `useEffect` + `setState` |
| Duplicate API entries | Deduplicated by `id` + `dataUrl` in API layer before reaching React |
| Map container resize | `ResizeObserver` triggers `map.resize()` on panel expand/collapse |
| XSS in map tooltips | All GeoJSON property values HTML-escaped before `setHTML` |

## Tradeoffs

| Decision | Benefit | Cost |
|----------|---------|------|
| URL state for all filters | Shareable links, back/forward works, survives refresh | More complex than `useState`, URL can get long with many filters |
| Config driven filter system | Adding a filter dimension is one line, faceted counts are automatic | Slight indirection vs. hardcoded filters |
| CSS custom properties + BEM | Zero runtime, native dark mode, simple mental model | No component scoped styles (mitigated by BEM naming) |
| No state library | Fewer dependencies, smaller bundle (68KB gzipped) | Would need one if app grew to multiple routes with shared state |
| Lazy loaded Mapbox | Initial load is fast, chunk only loads on "Explore on Map" click | Prefetched on card hover to reduce perceived latency |
| Slide-over panel vs modal | Users keep grid context, can click different cards while open | Takes more screen width than a centered modal |
| Image first, map on demand | Panel opens instantly, map only loads when user opts in | Extra click to explore data spatially |
| Debounced search (250ms) | Fewer re-renders and URL updates while typing | Slight delay before results update |
| Persistent sidebar on desktop | Filters always visible, faceted counts give live feedback | Reduces card grid width by 280px |
| Colocated tests | Tests move with source during refactors | More files per directory |

## Test Coverage

58 tests across 7 suites covering:

- **API layer**: fetch success, error handling, abort signal passthrough
- **Filter logic**: single/multi-filter, cross-dimension AND, search, sort, mutation safety, counts
- **CardGrid**: rendering, result counts, detail panel open/close
- **FilterChips**: rendering, active state, multi-select, count display
- **SearchInput**: placeholder, value display, clear button, accessibility
- **useCards hook**: loading state, fetch success/failure, generic error fallback, retry recovery, abort on unmount, no state updates after unmount
- **useFilterParams hook**: URL seeding, search set/clear, toggle add/remove/multi-select/cross-dimension, clear filters, sort, param preservation across operations

## Production Considerations

What would change for a larger scale production app:

| Area | Current | Production |
|------|---------|------------|
| **Styling** | Colocated CSS with BEM | CSS Modules for compile-time scoping...migration is straightforward since each component already imports its own CSS |
| **Data fetching** | Custom hook with `fetch` | React Query or SWR for caching, background refetching, and pagination |
| **Validation** | Runtime type guard in API layer | Zod schemas for full response validation |
| **Testing** | 58 unit/component tests | Add Playwright for E2E flows (filter, search, open detail, explore map) |
| **Virtualization** | Full DOM rendering | `@tanstack/virtual` for 100+ cards |
| **Error tracking** | `console.error` in ErrorBoundary | Sentry or similar for production monitoring |
| **Map** | New Mapbox instance per detail open | Shared map context to avoid reinitialization |
| **CI/CD** | Manual build and test | GitHub Actions with lint, type check, test, build, and Lighthouse |

## Tech Stack

- **React 19** + **TypeScript**
- **Vite 8**
- **React Router v6**
- **Mapbox GL JS**
- **Vitest** + **Testing Library**