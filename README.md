# Material Design 3 Data Table

A Lit web component implementing Material Design 3 data tables with infinite scrolling, CSS-based virtual rendering, and standard HTML table elements. This component uses shadow DOM with Material V3 CSS design tokens for theming and styling.

## Features

- **Pure Declarative API**: Always uses standard HTML `<table>` markup
- **Infinite Scrolling**: Automatically fires `load-more` event when scrolling near bottom
- **CSS-based Virtual Rendering**: Uses `content-visibility: auto` for performance with large datasets (1000+ rows)
- **Sticky Headers**: Table headers remain fixed while scrolling
- **Material Design 3 Styling**: Implements MD3 design tokens for colors, typography, and elevation
- **Sortable Columns**: Click headers to sort data (supports both numeric and string sorting)
- **Row Selection**: Built-in checkbox selection with select-all functionality
- **Density Options**: Three density levels (default, comfortable, compact)
- **Custom Events**: Emits `selection-change`, `sort`, and `load-more` events
- **Accessible**: Keyboard navigation and ARIA labels
- **Themeable**: Inherits CSS variables from root or uses sensible defaults

## Installation

```bash
npm install
```

## Usage

### Basic Table

```html
<md-data-table>
  <table>
    <thead>
      <tr>
        <th>Name</th>
        <th>Email</th>
        <th>Status</th>
      </tr>
    </thead>
    <tbody>
      <tr>
        <td>John Doe</td>
        <td>john@example.com</td>
        <td>Active</td>
      </tr>
    </tbody>
  </table>
</md-data-table>
```

### Infinite Scrolling

```html
<md-data-table id="my-table" @load-more=${handleLoadMore}>
  <table>
    <thead>
      <tr>
        <th>ID</th>
        <th>Name</th>
        <th>Email</th>
      </tr>
    </thead>
    <tbody id="my-tbody">
      <tr>
        <td>1</td>
        <td>John Doe</td>
        <td>john@example.com</td>
      </tr>
      <!-- More rows will be added dynamically -->
    </tbody>
  </table>
</md-data-table>

<script>
  const table = document.getElementById('my-table')
  const tbody = document.getElementById('my-tbody')

  async function handleLoadMore(event) {
    table.loading = true

    // Fetch more data
    const newData = await fetchMoreData()

    // Append new rows to tbody
    newData.forEach(item => {
      const tr = document.createElement('tr')
      tr.innerHTML = `
        <td>${item.id}</td>
        <td>${item.name}</td>
        <td>${item.email}</td>
      `
      tbody.appendChild(tr)
    })

    table.loading = false

    // Optional: stop infinite scroll when no more data
    if (newData.length === 0) {
      table.hasMore = false
    }
  }
</script>
```

### Sortable Table

```html
<md-data-table sortable>
  <table>
    <!-- table content -->
  </table>
</md-data-table>
```

### Selectable Table

```html
<md-data-table selectable>
  <table>
    <!-- table content -->
  </table>
</md-data-table>
```

### Density Control

```html
<md-data-table density="compact">
  <table>
    <!-- table content -->
  </table>
</md-data-table>
```

### Custom Maximum Height

```html
<style>
  #my-table {
    --md-table-max-height: 400px;
  }
</style>

<md-data-table id="my-table">
  <table>
    <!-- table content -->
  </table>
</md-data-table>
```

## Properties

| Property | Type | Default | Description |
|----------|------|---------|-------------|
| `selectable` | `boolean` | `false` | Enable row selection with checkboxes |
| `sortable` | `boolean` | `false` | Enable column sorting |
| `density` | `'default' \| 'comfortable' \| 'compact'` | `'default'` | Table density level |
| `loading` | `boolean` | `false` | Show loading indicator (for infinite scroll) |
| `hasMore` | `boolean` | `true` | Whether to fire `load-more` events |

## Events

### load-more

Fired when user scrolls within 200px of bottom (only if `hasMore` is `true`).

```javascript
table.addEventListener('load-more', (e) => {
  console.log('Current row count:', e.detail.currentCount)
  // Append more <tr> elements to <tbody>
})
```

### selection-change

Fired when row selection changes.

```javascript
table.addEventListener('selection-change', (e) => {
  console.log('Selected rows:', e.detail.selectedRows) // Array of row indices
})
```

### sort

Fired when a column is sorted.

```javascript
table.addEventListener('sort', (e) => {
  console.log('Column:', e.detail.column)
  console.log('Direction:', e.detail.direction) // 'asc' or 'desc'
})
```

## Material Design 3 Tokens

The component uses the following Material Design 3 CSS variables. Define these at the root level to customize theming:

### Color Tokens

```css
:root {
  --md-sys-color-surface: #fef7ff;
  --md-sys-color-on-surface: #1d1b20;
  --md-sys-color-on-surface-variant: #49454f;
  --md-sys-color-outline: #79747e;
  --md-sys-color-outline-variant: #cac4d0;
  --md-sys-color-surface-container-highest: #e6e0e9;
  --md-sys-color-surface-container-high: #ece6f0;
  --md-sys-color-primary: #6750a4;
  --md-sys-color-on-primary: #ffffff;
  --md-sys-color-secondary-container: #e8def8;
}
```

### Typography Tokens

```css
:root {
  --md-sys-typescale-body-medium-font: 'Roboto', sans-serif;
  --md-sys-typescale-body-medium-size: 14px;
  --md-sys-typescale-body-medium-line-height: 20px;
  --md-sys-typescale-body-medium-weight: 400;
  --md-sys-typescale-body-medium-letter-spacing: 0.25px;

  --md-sys-typescale-title-medium-font: 'Roboto', sans-serif;
  --md-sys-typescale-title-medium-size: 16px;
  --md-sys-typescale-title-medium-line-height: 24px;
  --md-sys-typescale-title-medium-weight: 500;
  --md-sys-typescale-title-medium-letter-spacing: 0.15px;
}
```

### Scrolling Tokens

```css
:root {
  --md-table-max-height: 500px;        /* Maximum table height */
}
```

### Elevation Tokens

```css
:root {
  --md-sys-elevation-1: 0px 1px 2px 0px rgba(0, 0, 0, 0.3),
                        0px 1px 3px 1px rgba(0, 0, 0, 0.15);
}
```

## Performance

### CSS-based Virtual Rendering

The component uses `content-visibility: auto` on table rows for automatic virtual rendering:
- Browser only renders rows that are visible in the viewport
- All rows remain in the DOM for accessibility and searchability
- Efficiently handles 1000+ rows with minimal performance impact
- No complex JavaScript virtual scrolling logic needed

### Infinite Scroll

- Automatic `load-more` event fired when scrolling within 200px of bottom
- Debounced to prevent multiple simultaneous requests
- Shows loading indicator while `loading` property is true
- Displays "No more items" when `hasMore` is false

## Development

Start the development server:

```bash
npm run dev
```

Build for production:

```bash
npm run build
```

Preview production build:

```bash
npm run preview
```

## Architecture

The component uses:
- **Shadow DOM**: For encapsulation while maintaining token inheritance
- **Declarative HTML**: Always uses standard `<table>`, `<thead>`, `<tbody>`, `<tr>`, `<th>`, `<td>` elements
- **Injected Styles**: Light DOM styles that reference shadow DOM CSS variables to properly style slotted table elements
- **CSS Virtual Rendering**: `content-visibility: auto` lets browser handle rendering optimization
- **Event-driven**: Enhances standard table markup with interactive features on mount
- **Progressive Enhancement**: Component detects slotted table and adds features programmatically

### Infinite Scroll Implementation

1. User provides initial `<tr>` elements in `<tbody>`
2. Component monitors scroll position
3. When scrolling near bottom, fires `load-more` event
4. User's event handler appends new `<tr>` elements to `<tbody>`
5. Component automatically enhances new rows with sorting/selection features

## Browser Support

Modern browsers supporting:
- Web Components (Custom Elements v1, Shadow DOM v1)
- ES2022
- CSS Custom Properties
- `position: sticky`
- `content-visibility: auto` (virtual rendering - graceful degradation)

## License

MIT
