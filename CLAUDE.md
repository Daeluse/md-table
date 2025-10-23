# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

This is a Lit web components project implementing a Material Design 3 compliant data table component. The project uses Lit's decorator-based component model with TypeScript and Vite.

**Main Component:** `md-data-table` - A Material Design 3 data table that uses standard HTML table elements with declarative markup.

## Common Commands

**Development:**
```bash
npm run dev          # Start Vite dev server with hot reload
npm run build        # Type-check with tsc and build for production
npm run preview      # Preview production build locally
```

## Architecture

**Technology Stack:**
- **Lit 3.x**: Web components framework using decorators (`@customElement`, `@property`)
- **TypeScript**: Strict mode enabled with experimental decorators
- **Vite**: Build tool and dev server

**TypeScript Configuration:**
- `experimentalDecorators: true` and `useDefineForClassFields: false` are required for Lit decorators
- Strict mode enabled with comprehensive linting rules
- Module resolution set to "bundler" mode

**Component Structure:**
- Components use `@customElement('tag-name')` decorator for registration
- Reactive properties use `@property()` decorator
- Styles defined using Lit's `css` tagged template literal as static class property
- Templates use `html` tagged template literal in `render()` method

**Entry Points:**
- `index.html`: Demo page showcasing the `md-data-table` component with various configurations
- `src/md-data-table.ts`: Main component implementing Material Design 3 data table

**Material Data Table Architecture:**
- **Pure Declarative Rendering**: Always uses standard HTML table markup (`<table>`, `<thead>`, `<tbody>`, `<tr>`, `<th>`, `<td>`)
  - Users provide HTML table structure in component's slot
  - Component enhances the slotted table with sorting, selection, and infinite scroll features
- **CSS-based Virtual Rendering**: Uses `content-visibility: auto` on table rows
  - Browser automatically handles rendering optimization
  - All rows remain in DOM for accessibility
  - Efficiently handles 1000+ rows without custom JavaScript virtual scrolling
- **Infinite Scroll**: Declarative approach to loading more data
  - Component monitors scroll position and fires `load-more` event at 200px from bottom
  - User's event handler appends new `<tr>` elements to `<tbody>`
  - Debounced to prevent multiple simultaneous requests
  - Shows loading spinner while `loading` property is true
- **Shadow DOM with Injected Styles**: Uses shadow DOM for encapsulation while injecting light DOM styles to properly style slotted table elements (th, td, tr) that can't be styled via `::slotted()` deep selectors
- **Sticky Headers**: `position: sticky` on thead keeps headers visible during scroll
- **Material V3 Tokens**: CSS variables defined at `:host` level that inherit from root or use defaults. Pattern: `var(--md-sys-color-surface, #fef7ff)` allows theme inheritance
- **Scrolling Token**: `--md-table-max-height` for customization
- **Progressive Enhancement**: Component detects slotted table elements and adds interactive features (checkboxes, sort handlers) programmatically
