import { LitElement, css, html } from 'lit'
import { customElement, property, state, query } from 'lit/decorators.js'

/**
 * Material Design 3 Data Table component.
 *
 * Uses standard table elements (table, thead, tbody, tr, th, td) with
 * Material Design 3 styling, infinite scrolling, and virtual rendering.
 *
 * @example
 * ```html
 * <md-data-table @load-more=${handleLoadMore}>
 *   <table>
 *     <thead>
 *       <tr>
 *         <th>Name</th>
 *         <th>Email</th>
 *         <th>Status</th>
 *       </tr>
 *     </thead>
 *     <tbody>
 *       <tr>
 *         <td>John Doe</td>
 *         <td>john@example.com</td>
 *         <td>Active</td>
 *       </tr>
 *     </tbody>
 *   </table>
 * </md-data-table>
 * ```
 */
@customElement('md-data-table')
export class MdDataTable extends LitElement {
  /**
   * Enable row selection with checkboxes
   */
  @property({ type: Boolean })
  selectable = false

  /**
   * Enable sortable columns
   */
  @property({ type: Boolean })
  sortable = false

  /**
   * Density level: 'default', 'comfortable', 'compact'
   */
  @property({ type: String })
  density: 'default' | 'comfortable' | 'compact' = 'default'

  /**
   * Loading state for infinite scroll
   */
  @property({ type: Boolean })
  loading = false

  /**
   * Whether more items are available for infinite scroll
   */
  @property({ type: Boolean })
  hasMore = true

  @state()
  private sortColumn: string | null = null

  @state()
  private sortDirection: 'asc' | 'desc' = 'asc'

  @state()
  private selectedRows = new Set<number>()

  @query('.md-data-table-container')
  private container?: HTMLElement

  private styleElement: HTMLStyleElement | null = null
  private scrollRAF: number | null = null
  private loadMoreThreshold = 200 // pixels from bottom to trigger load-more
  private isLoadingMore = false

  connectedCallback() {
    super.connectedCallback()
    this._injectTableStyles()
  }

  disconnectedCallback() {
    super.disconnectedCallback()
    if (this.styleElement && this.styleElement.parentNode) {
      this.styleElement.parentNode.removeChild(this.styleElement)
    }
    if (this.scrollRAF) {
      cancelAnimationFrame(this.scrollRAF)
    }
  }

  private _injectTableStyles() {
    // Create a style element in light DOM to style the slotted table
    // This references CSS variables defined in the shadow DOM's :host
    this.styleElement = document.createElement('style')
    this.styleElement.textContent = `
      md-data-table table {
        width: 100%;
        border-collapse: collapse;
        font-family: var(--md-sys-typescale-body-medium-font, 'Roboto', sans-serif);
        font-size: var(--md-sys-typescale-body-medium-size, 14px);
        line-height: var(--md-sys-typescale-body-medium-line-height, 20px);
        font-weight: var(--md-sys-typescale-body-medium-weight, 400);
        letter-spacing: var(--md-sys-typescale-body-medium-letter-spacing, 0.25px);
        color: var(--md-sys-color-on-surface, #1d1b20);
      }

      md-data-table thead {
        background-color: var(--md-sys-color-surface-container-highest, #e6e0e9);
        border-bottom: 1px solid var(--md-sys-color-outline-variant, #cac4d0);
        position: sticky;
        top: 0;
        z-index: 10;
      }

      md-data-table th {
        font-family: var(--md-sys-typescale-title-medium-font, 'Roboto', sans-serif);
        font-size: var(--md-sys-typescale-title-medium-size, 16px);
        line-height: var(--md-sys-typescale-title-medium-line-height, 24px);
        font-weight: var(--md-sys-typescale-title-medium-weight, 500);
        letter-spacing: var(--md-sys-typescale-title-medium-letter-spacing, 0.15px);
        color: var(--md-sys-color-on-surface, #1d1b20);
        text-align: left;
      }

      /* Default density */
      md-data-table th {
        padding: 16px;
      }

      md-data-table td {
        padding: 16px;
      }

      /* Comfortable density */
      md-data-table[density="comfortable"] th {
        padding: 12px 16px;
      }

      md-data-table[density="comfortable"] td {
        padding: 12px 16px;
      }

      /* Compact density */
      md-data-table[density="compact"] th {
        padding: 8px 16px;
      }

      md-data-table[density="compact"] td {
        padding: 8px 16px;
      }

      md-data-table td {
        border-bottom: 1px solid var(--md-sys-color-outline-variant, #cac4d0);
      }

      md-data-table tbody tr {
        transition: background-color 0.2s cubic-bezier(0.4, 0, 0.2, 1);
        cursor: default;
        /* Virtual rendering optimization */
        content-visibility: auto;
        contain-intrinsic-size: auto 52px;
      }

      md-data-table tbody tr:hover {
        background-color: var(--md-sys-color-surface-container-high, #ece6f0);
      }

      md-data-table tbody tr.selected {
        background-color: var(--md-sys-color-secondary-container, #e8def8);
      }

      md-data-table tbody tr:last-child td {
        border-bottom: none;
      }

      /* Sortable column styles */
      md-data-table th.sortable {
        cursor: pointer;
        user-select: none;
        position: relative;
        padding-right: 32px;
      }

      md-data-table th.sortable:hover {
        background-color: var(--md-sys-color-surface-container-high, #ece6f0);
      }

      /* Selection column */
      md-data-table .selection-cell {
        width: 56px;
        padding: 16px;
      }

      md-data-table input[type="checkbox"] {
        width: 18px;
        height: 18px;
        cursor: pointer;
        accent-color: var(--md-sys-color-primary, #6750a4);
      }

      /* Sort icon */
      md-data-table .sort-icon {
        position: absolute;
        right: 12px;
        top: 50%;
        transform: translateY(-50%);
        width: 16px;
        height: 16px;
        opacity: 0.6;
      }

      md-data-table .sort-icon::before {
        content: '↕';
        font-size: 16px;
        color: var(--md-sys-color-on-surface-variant, #49454f);
      }

      md-data-table th.sorted-asc .sort-icon::before {
        content: '↑';
        opacity: 1;
        color: var(--md-sys-color-primary, #6750a4);
      }

      md-data-table th.sorted-desc .sort-icon::before {
        content: '↓';
        opacity: 1;
        color: var(--md-sys-color-primary, #6750a4);
      }

      /* Focus visible styles for accessibility */
      md-data-table th.sortable:focus-visible {
        outline: 2px solid var(--md-sys-color-primary, #6750a4);
        outline-offset: -2px;
      }

      md-data-table tbody tr:focus-visible {
        outline: 2px solid var(--md-sys-color-primary, #6750a4);
        outline-offset: -2px;
      }
    `
    this.appendChild(this.styleElement)
  }

  render() {
    return html`
      <div class="md-data-table-container" @scroll=${this._handleScroll}>
        <slot @slotchange=${this._handleSlotChange}></slot>
        ${this.loading ? html`
          <div class="loading-indicator">
            <div class="spinner"></div>
            <span>Loading...</span>
          </div>
        ` : ''}
        ${!this.hasMore && !this.loading ? html`
          <div class="no-more-data">No more items</div>
        ` : ''}
      </div>
    `
  }

  private _handleScroll(e: Event) {
    const target = e.target as HTMLElement

    // Use RAF to throttle calculations
    if (this.scrollRAF) {
      cancelAnimationFrame(this.scrollRAF)
    }

    this.scrollRAF = requestAnimationFrame(() => {
      this._checkInfiniteScroll(target)
    })
  }

  private _checkInfiniteScroll(target: HTMLElement) {
    if (this.loading || !this.hasMore || this.isLoadingMore) return

    const scrollBottom = target.scrollHeight - target.scrollTop - target.clientHeight

    if (scrollBottom < this.loadMoreThreshold) {
      this.isLoadingMore = true

      // Get current row count
      const table = this.querySelector('table')
      const tbody = table?.querySelector('tbody')
      const currentCount = tbody?.querySelectorAll('tr').length || 0

      this.dispatchEvent(new CustomEvent('load-more', {
        detail: { currentCount }
      }))

      // Reset flag after a delay to prevent multiple rapid fires
      setTimeout(() => {
        this.isLoadingMore = false
      }, 100)
    }
  }

  private _handleSlotChange(e: Event) {
    const slot = e.target as HTMLSlotElement
    const elements = slot.assignedElements()

    elements.forEach(element => {
      if (element.tagName === 'TABLE') {
        this._enhanceTable(element as HTMLTableElement)
      }
    })
  }

  private _enhanceTable(table: HTMLTableElement) {
    // Add selection column if needed
    if (this.selectable) {
      this._addSelectionColumn(table)
    }

    // Add sorting functionality if needed
    if (this.sortable) {
      this._addSortingHandlers(table)
    }

    // Add row click handlers
    this._addRowHandlers(table)
  }

  private _addSelectionColumn(table: HTMLTableElement) {
    const thead = table.querySelector('thead')
    const tbody = table.querySelector('tbody')

    if (thead) {
      const headerRow = thead.querySelector('tr')
      if (headerRow && !headerRow.querySelector('.selection-cell')) {
        const th = document.createElement('th')
        th.className = 'selection-cell'
        th.innerHTML = '<input type="checkbox" class="select-all" aria-label="Select all rows">'
        headerRow.insertBefore(th, headerRow.firstChild)

        const checkbox = th.querySelector('input') as HTMLInputElement
        checkbox?.addEventListener('change', (e) => {
          this._handleSelectAll((e.target as HTMLInputElement).checked)
        })
      }
    }

    if (tbody) {
      const rows = tbody.querySelectorAll('tr')
      rows.forEach((row, index) => {
        if (!row.querySelector('.selection-cell')) {
          const td = document.createElement('td')
          td.className = 'selection-cell'
          td.innerHTML = `<input type="checkbox" aria-label="Select row ${index + 1}">`
          row.insertBefore(td, row.firstChild)

          const checkbox = td.querySelector('input') as HTMLInputElement
          checkbox?.addEventListener('change', (e) => {
            this._handleRowSelection(index, (e.target as HTMLInputElement).checked)
          })
        }
      })
    }
  }

  private _addSortingHandlers(table: HTMLTableElement) {
    const thead = table.querySelector('thead')
    if (!thead) return

    const headers = thead.querySelectorAll('th:not(.selection-cell)')
    headers.forEach((th, index) => {
      th.setAttribute('role', 'button')
      th.setAttribute('tabindex', '0')
      th.classList.add('sortable')

      const sortIcon = document.createElement('span')
      sortIcon.className = 'sort-icon'
      sortIcon.setAttribute('aria-hidden', 'true')
      th.appendChild(sortIcon)

      th.addEventListener('click', () => this._handleSort(th as HTMLTableCellElement, index))
      th.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault()
          this._handleSort(th as HTMLTableCellElement, index)
        }
      })
    })
  }

  private _addRowHandlers(table: HTMLTableElement) {
    const tbody = table.querySelector('tbody')
    if (!tbody) return

    const rows = tbody.querySelectorAll('tr')
    rows.forEach((row, index) => {
      row.addEventListener('click', (e) => {
        // Don't trigger on checkbox clicks
        if ((e.target as HTMLElement).tagName === 'INPUT') return

        if (this.selectable) {
          const checkbox = row.querySelector('.selection-cell input') as HTMLInputElement
          if (checkbox) {
            checkbox.checked = !checkbox.checked
            this._handleRowSelection(index, checkbox.checked)
          }
        }
      })
    })
  }

  private _handleSelectAll(checked: boolean) {
    this.selectedRows.clear()

    const table = this.querySelector('table')
    const tbody = table?.querySelector('tbody')
    if (!tbody) return

    const checkboxes = tbody.querySelectorAll('.selection-cell input') as NodeListOf<HTMLInputElement>
    checkboxes.forEach((checkbox, index) => {
      checkbox.checked = checked
      if (checked) {
        this.selectedRows.add(index)
      }
    })

    this._updateRowStates()
    this._dispatchSelectionChange()
  }

  private _handleRowSelection(rowIndex: number, selected: boolean) {
    if (selected) {
      this.selectedRows.add(rowIndex)
    } else {
      this.selectedRows.delete(rowIndex)
    }

    this._updateRowStates()
    this._updateSelectAllCheckbox()
    this._dispatchSelectionChange()
  }

  private _updateRowStates() {
    const table = this.querySelector('table')
    const tbody = table?.querySelector('tbody')
    if (!tbody) return

    const rows = tbody.querySelectorAll('tr')
    rows.forEach((row, index) => {
      if (this.selectedRows.has(index)) {
        row.classList.add('selected')
      } else {
        row.classList.remove('selected')
      }
    })
  }

  private _updateSelectAllCheckbox() {
    const table = this.querySelector('table')
    const thead = table?.querySelector('thead')
    const tbody = table?.querySelector('tbody')
    if (!thead || !tbody) return

    const selectAllCheckbox = thead.querySelector('.selection-cell input') as HTMLInputElement
    const totalRows = tbody.querySelectorAll('tr').length

    if (selectAllCheckbox) {
      selectAllCheckbox.checked = this.selectedRows.size === totalRows && totalRows > 0
      selectAllCheckbox.indeterminate = this.selectedRows.size > 0 && this.selectedRows.size < totalRows
    }
  }

  private _handleSort(th: HTMLTableCellElement, columnIndex: number) {
    const table = this.querySelector('table')
    const tbody = table?.querySelector('tbody')
    if (!tbody) return

    const columnName = th.textContent?.trim() || ''

    // Update sort direction
    if (this.sortColumn === columnName) {
      this.sortDirection = this.sortDirection === 'asc' ? 'desc' : 'asc'
    } else {
      this.sortColumn = columnName
      this.sortDirection = 'asc'
    }

    // Update header states
    const headers = table?.querySelectorAll('thead th')
    headers?.forEach(header => {
      header.classList.remove('sorted-asc', 'sorted-desc')
    })
    th.classList.add(`sorted-${this.sortDirection}`)

    // Sort rows
    const rows = Array.from(tbody.querySelectorAll('tr'))
    const offset = this.selectable ? 1 : 0 // Account for selection column

    rows.sort((a, b) => {
      const aCell = a.children[columnIndex + offset] as HTMLTableCellElement
      const bCell = b.children[columnIndex + offset] as HTMLTableCellElement

      const aValue = aCell?.textContent?.trim() || ''
      const bValue = bCell?.textContent?.trim() || ''

      // Try numeric comparison first
      const aNum = parseFloat(aValue)
      const bNum = parseFloat(bValue)

      if (!isNaN(aNum) && !isNaN(bNum)) {
        return this.sortDirection === 'asc' ? aNum - bNum : bNum - aNum
      }

      // Fallback to string comparison
      return this.sortDirection === 'asc'
        ? aValue.localeCompare(bValue)
        : bValue.localeCompare(aValue)
    })

    // Re-append sorted rows
    rows.forEach(row => tbody.appendChild(row))

    // Dispatch sort event
    this.dispatchEvent(new CustomEvent('sort', {
      detail: { column: columnName, direction: this.sortDirection }
    }))
  }

  private _dispatchSelectionChange() {
    this.dispatchEvent(new CustomEvent('selection-change', {
      detail: { selectedRows: Array.from(this.selectedRows) }
    }))
  }

  static styles = css`
    :host {
      display: block;

      /* Material Design 3 Color Tokens - inherit from root or use defaults */
      --md-sys-color-surface: var(--md-sys-color-surface, #fef7ff);
      --md-sys-color-on-surface: var(--md-sys-color-on-surface, #1d1b20);
      --md-sys-color-on-surface-variant: var(--md-sys-color-on-surface-variant, #49454f);
      --md-sys-color-outline: var(--md-sys-color-outline, #79747e);
      --md-sys-color-outline-variant: var(--md-sys-color-outline-variant, #cac4d0);
      --md-sys-color-surface-container-highest: var(--md-sys-color-surface-container-highest, #e6e0e9);
      --md-sys-color-surface-container-high: var(--md-sys-color-surface-container-high, #ece6f0);
      --md-sys-color-primary: var(--md-sys-color-primary, #6750a4);
      --md-sys-color-on-primary: var(--md-sys-color-on-primary, #ffffff);
      --md-sys-color-secondary-container: var(--md-sys-color-secondary-container, #e8def8);

      /* Material Design 3 Typography Tokens */
      --md-sys-typescale-body-medium-font: var(--md-sys-typescale-body-medium-font, 'Roboto', sans-serif);
      --md-sys-typescale-body-medium-size: var(--md-sys-typescale-body-medium-size, 14px);
      --md-sys-typescale-body-medium-line-height: var(--md-sys-typescale-body-medium-line-height, 20px);
      --md-sys-typescale-body-medium-weight: var(--md-sys-typescale-body-medium-weight, 400);
      --md-sys-typescale-body-medium-letter-spacing: var(--md-sys-typescale-body-medium-letter-spacing, 0.25px);

      --md-sys-typescale-title-medium-font: var(--md-sys-typescale-title-medium-font, 'Roboto', sans-serif);
      --md-sys-typescale-title-medium-size: var(--md-sys-typescale-title-medium-size, 16px);
      --md-sys-typescale-title-medium-line-height: var(--md-sys-typescale-title-medium-line-height, 24px);
      --md-sys-typescale-title-medium-weight: var(--md-sys-typescale-title-medium-weight, 500);
      --md-sys-typescale-title-medium-letter-spacing: var(--md-sys-typescale-title-medium-letter-spacing, 0.15px);

      /* Material Design 3 Elevation Tokens */
      --md-sys-elevation-1: var(--md-sys-elevation-1, 0px 1px 2px 0px rgba(0, 0, 0, 0.3), 0px 1px 3px 1px rgba(0, 0, 0, 0.15));

      /* Scrolling Tokens */
      --md-table-max-height: var(--md-table-max-height, 500px);
    }

    .md-data-table-container {
      background-color: var(--md-sys-color-surface);
      border-radius: 12px;
      overflow: hidden;
      box-shadow: var(--md-sys-elevation-1);
      max-height: var(--md-table-max-height);
      overflow-y: auto;
      overflow-x: auto;
      position: relative;
    }

    ::slotted(table) {
      display: table;
    }

    /* Loading indicator */
    .loading-indicator {
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 12px;
      padding: 24px;
      color: var(--md-sys-color-on-surface-variant);
      font-size: var(--md-sys-typescale-body-medium-size);
      background-color: var(--md-sys-color-surface);
    }

    .spinner {
      width: 20px;
      height: 20px;
      border: 2px solid var(--md-sys-color-outline-variant);
      border-top-color: var(--md-sys-color-primary);
      border-radius: 50%;
      animation: spin 0.8s linear infinite;
    }

    @keyframes spin {
      to { transform: rotate(360deg); }
    }

    .no-more-data {
      text-align: center;
      padding: 16px;
      color: var(--md-sys-color-on-surface-variant);
      font-size: var(--md-sys-typescale-body-medium-size);
      border-top: 1px solid var(--md-sys-color-outline-variant);
      background-color: var(--md-sys-color-surface);
    }
  `
}

declare global {
  interface HTMLElementTagNameMap {
    'md-data-table': MdDataTable
  }
}
