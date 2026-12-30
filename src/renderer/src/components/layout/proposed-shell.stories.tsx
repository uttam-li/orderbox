import { useEffect, useId, useState, type ReactNode } from 'react'
import type { Meta, StoryObj } from '@storybook/react-vite'
import { expect } from 'storybook/test'
import {
  ArrowLeft,
  Box,
  Building2,
  ClipboardList,
  FileText,
  IndianRupee,
  LayoutDashboard,
  Menu,
  Pencil,
  Plus,
  Search,
  Truck,
  X
} from 'lucide-react'
import { BrandMark } from '@renderer/components/layout/brand-mark'
import { Button } from '@renderer/components/ui/button'
import { Field } from '@renderer/components/ui/field'
import { Input } from '@renderer/components/ui/input'
import { useMediaQuery } from '@renderer/hooks/use-media-query'
import { cn } from '@renderer/lib/utils'
import { AppSidebar, type SidebarItem } from './app-sidebar'

const NAV_ITEMS: SidebarItem[] = [
  { key: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { key: 'company', label: 'Company', icon: Building2 },
  { key: 'box-model', label: 'Box Model', icon: Box },
  { key: 'purchase-order', label: 'Purchase Order', icon: ClipboardList },
  { key: 'challan', label: 'Challan', icon: Truck },
  { key: 'credit', label: 'Credit', icon: IndianRupee }
]

type ModuleKey = 'dashboard' | 'company' | 'box-model' | 'purchase-order' | 'challan' | 'credit'
type ModuleListKey = Exclude<ModuleKey, 'dashboard'>
type PrototypeScreen = 'index' | 'purchase-order-detail' | 'new-company'
type ContentWidth = 'wide' | 'form'
type CountNoun = { one: string; other: string }

const WIDE_CONTENT = 'max-w-[1440px]'
const FORM_CONTENT = 'max-w-2xl'
/** Below Tailwind's md breakpoint the sidebar moves into a drawer. */
const COMPACT_QUERY = '(max-width: 767px)'

function pluralize(count: number, noun: CountNoun): string {
  return `${count} ${count === 1 ? noun.one : noun.other}`
}

/** Leaves the story on a clean visual state after a play function finishes. */
function blurActiveElement(): void {
  if (document.activeElement instanceof HTMLElement) {
    document.activeElement.blur()
  }
}

// ---------------------------------------------------------------------------
// Proposed page-header and page-body primitives (story-local prototypes)
// ---------------------------------------------------------------------------

type PageHeaderTab = {
  label: string
  active: boolean
  onSelect: () => void
}

type PageHeaderProps = {
  title: string
  description?: string
  breadcrumb?: ReactNode
  meta?: ReactNode
  leading?: ReactNode
  actions?: ReactNode
  tabs?: PageHeaderTab[]
  tabsLabel?: string
  width?: ContentWidth
}

/**
 * One header slot for every route. It sits at the same 56px height as the
 * sidebar brand row and keeps the title at a stable left edge. Lists pass a
 * title + description, record and create pages pass a breadcrumb + title.
 */
function PageHeader({
  title,
  description,
  breadcrumb,
  meta,
  leading,
  actions,
  tabs,
  tabsLabel,
  width = 'wide'
}: PageHeaderProps) {
  const contentWidth = width === 'form' ? FORM_CONTENT : WIDE_CONTENT

  return (
    <header
      data-slot="prototype-page-header"
      className="shrink-0 border-b border-hairline-soft bg-background"
    >
      <div className="px-5 md:px-8">
        <div className={cn('flex h-14 min-w-0 items-center justify-between gap-4', contentWidth)}>
          <div className="flex min-w-0 items-center gap-2">
            {leading}
            <div className="min-w-0">
              {breadcrumb && (
                <div className="truncate text-[11px] leading-4 text-muted-foreground">
                  {breadcrumb}
                </div>
              )}
              <div className="flex min-w-0 items-center gap-2">
                <h1 className="truncate text-[17px] leading-6 font-semibold tracking-[-0.01em] text-foreground">
                  {title}
                </h1>
                {meta && <span className="hidden min-w-0 md:flex">{meta}</span>}
              </div>
              {description && (
                <p className="hidden truncate text-xs leading-4 text-muted-foreground md:block">
                  {description}
                </p>
              )}
            </div>
          </div>
          {actions && <div className="flex shrink-0 items-center gap-2">{actions}</div>}
        </div>
      </div>

      {tabs && (
        <div className="px-5 md:px-8">
          <div
            role="tablist"
            aria-label={tabsLabel}
            className={cn('flex items-center gap-5', contentWidth)}
          >
            {tabs.map((tab) => (
              <button
                key={tab.label}
                type="button"
                role="tab"
                aria-selected={tab.active}
                onClick={tab.onSelect}
                className={cn(
                  'relative rounded-t-sm px-0.5 pt-1 pb-2.5 text-[13px] font-medium transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring/40',
                  tab.active
                    ? 'text-foreground after:absolute after:inset-x-0 after:bottom-0 after:h-0.5 after:bg-foreground'
                    : 'text-muted-foreground hover:text-foreground'
                )}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>
      )}
    </header>
  )
}

/**
 * The body is the only scroll region in the main column, so the page header
 * stays anchored. Wide and form layouts share the same left gutter; only the
 * available width changes.
 */
function PageBody({ width = 'wide', children }: { width?: ContentWidth; children: ReactNode }) {
  return (
    <div className="min-h-0 flex-1 overflow-y-auto">
      <div className="px-5 py-6 md:px-8">
        <div className={cn('w-full', width === 'form' ? FORM_CONTENT : WIDE_CONTENT)}>
          {children}
        </div>
      </div>
    </div>
  )
}

function BackButton({ label, onClick }: { label: string; onClick: () => void }) {
  return (
    <Button
      type="button"
      variant="ghost"
      size="icon"
      aria-label={label}
      onClick={onClick}
      className="-ml-2 size-8 shrink-0 px-0 text-muted-foreground hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring/40"
    >
      <ArrowLeft />
    </Button>
  )
}

function BreadcrumbButton({ children, onClick }: { children: ReactNode; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="rounded-sm text-left text-[11px] leading-4 font-medium text-muted-foreground transition-colors outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring/40"
    >
      {children}
    </button>
  )
}

type SectionHeaderProps = {
  headingId?: string | undefined
  title: string
  description?: string | undefined
}

/**
 * Shared inner section header for panels and form sections. The tinted band
 * and minimum height keep side-by-side cards aligned whether or not a section
 * has a description.
 */
function SectionHeader({ headingId, title, description }: SectionHeaderProps) {
  return (
    <div className="flex min-h-16 items-center border-b border-hairline-soft bg-background/60 px-5 py-3">
      <div className="flex min-w-0 items-start gap-3">
        <span
          aria-hidden="true"
          className="mt-0.5 h-4 w-[3px] shrink-0 rounded-full bg-foreground/80"
        />
        <div className="min-w-0">
          <h2
            id={headingId}
            className="text-[15px] leading-5 font-semibold tracking-[-0.01em] text-foreground"
          >
            {title}
          </h2>
          {description && (
            <p className="mt-0.5 text-xs leading-4 text-muted-foreground">{description}</p>
          )}
        </div>
      </div>
    </div>
  )
}

function Panel({
  title,
  description,
  children,
  className
}: {
  title: string
  description?: string | undefined
  children: ReactNode
  className?: string
}) {
  return (
    <section className={cn('overflow-hidden rounded-md border border-border bg-card', className)}>
      <SectionHeader title={title} description={description} />
      {children}
    </section>
  )
}

/**
 * Story-local form section that shares the SectionHeader with panels. The
 * production FormSection keeps its border-legend style until this design is
 * adopted in the app.
 */
function PrototypeFormSection({
  title,
  description,
  children,
  className
}: {
  title: string
  description?: string | undefined
  children: ReactNode
  className?: string
}) {
  const headingId = useId()

  return (
    <fieldset aria-labelledby={headingId} className={cn('flex min-w-0 flex-col', className)}>
      <SectionHeader headingId={headingId} title={title} description={description} />
      <div className="flex min-w-0 flex-col gap-4 px-5 py-5">{children}</div>
    </fieldset>
  )
}

type DetailItem = { label: string; value: string }

function DetailGrid({ items, className }: { items: readonly DetailItem[]; className?: string }) {
  return (
    <dl className={cn('grid gap-x-8 gap-y-5 px-5 py-5', className)}>
      {items.map((item) => (
        <div key={item.label} className="flex min-w-0 flex-col gap-1">
          <dt className="text-xs leading-4 text-muted-foreground">{item.label}</dt>
          <dd className="text-[13px] leading-5 font-medium text-foreground tabular-nums">
            {item.value}
          </dd>
        </div>
      ))}
    </dl>
  )
}

// ---------------------------------------------------------------------------
// Module list data (sample content, kept inside the words the schema supports)
// ---------------------------------------------------------------------------

type ModuleColumn = { label: string; align?: 'left' | 'right' }
type ModuleRow = { id: string; group?: string; cells: string[] }

type ModuleListConfig = {
  title: string
  description: string
  noun: CountNoun
  primaryAction: string
  searchPlaceholder: string
  filterLabel?: string
  groups?: string[]
  columns: ModuleColumn[]
  rows: ModuleRow[]
}

const MODULE_LISTS: Record<ModuleListKey, ModuleListConfig> = {
  company: {
    title: 'Company',
    description: 'Companies you manufacture for, with their models, orders and credits.',
    noun: { one: 'company', other: 'companies' },
    primaryAction: 'New company',
    searchPlaceholder: 'Search companies…',
    columns: [
      { label: 'Company' },
      { label: 'Box models', align: 'right' },
      { label: 'Purchase orders', align: 'right' },
      { label: 'Challans', align: 'right' },
      { label: 'Credits', align: 'right' }
    ],
    rows: [
      { id: 'northwind', cells: ['Northwind Packaging', '8', '6', '4', '5'] },
      { id: 'riverbend', cells: ['Riverbend Foods', '12', '9', '7', '8'] },
      { id: 'meridian', cells: ['Meridian Exports', '9', '5', '3', '4'] },
      { id: 'sundaram', cells: ['Sundaram Cartons', '4', '2', '1', '2'] },
      { id: 'kalyani', cells: ['Kalyani Textiles', '6', '3', '2', '3'] }
    ]
  },
  'box-model': {
    title: 'Box Model',
    description: 'Box specifications for your companies.',
    noun: { one: 'box model', other: 'box models' },
    primaryAction: 'New box model',
    searchPlaceholder: 'Search box models…',
    filterLabel: 'Filter by ply',
    groups: ['3-ply', '5-ply', '7-ply'],
    columns: [
      { label: 'Box model' },
      { label: 'Company' },
      { label: 'Size (mm)' },
      { label: 'Ply' },
      { label: 'Box rate', align: 'right' }
    ],
    rows: [
      {
        id: 'shipper',
        group: '5-ply',
        cells: ['Corrugated shipper', 'Northwind Packaging', '400 × 300 × 250', '5-ply', '₹42.50']
      },
      {
        id: 'tray',
        group: '3-ply',
        cells: ['Retail tray', 'Riverbend Foods', '300 × 200 × 75', '3-ply', '₹18.20']
      },
      {
        id: 'export',
        group: '7-ply',
        cells: ['Export carton', 'Meridian Exports', '600 × 400 × 400', '7-ply', '₹96.00']
      },
      {
        id: 'archive',
        group: '5-ply',
        cells: ['Archive box', 'Sundaram Cartons', '450 × 320 × 300', '5-ply', '₹51.40']
      },
      {
        id: 'garment',
        group: '3-ply',
        cells: ['Garment pack', 'Kalyani Textiles', '350 × 250 × 120', '3-ply', '₹21.80']
      }
    ]
  },
  'purchase-order': {
    title: 'Purchase Order',
    description: 'Purchase orders from companies for your box models.',
    noun: { one: 'purchase order', other: 'purchase orders' },
    primaryAction: 'New purchase order',
    searchPlaceholder: 'Search purchase orders…',
    columns: [
      { label: 'Purchase order' },
      { label: 'Order date' },
      { label: 'Company' },
      { label: 'Box model' },
      { label: 'Box order', align: 'right' }
    ],
    rows: [
      {
        id: 'po-21',
        cells: ['PO-2026-021', '24 Dec 2026', 'Riverbend Foods', 'Retail tray', '4,000 boxes']
      },
      {
        id: 'po-20',
        cells: [
          'PO-2026-020',
          '23 Dec 2026',
          'Northwind Packaging',
          'Corrugated shipper',
          '2,500 boxes'
        ]
      },
      {
        id: 'po-19',
        cells: ['PO-2026-019', '21 Dec 2026', 'Meridian Exports', 'Export carton', '1,200 boxes']
      },
      {
        id: 'po-18',
        cells: ['PO-2026-018', '18 Dec 2026', 'Sundaram Cartons', 'Archive box', '3,000 boxes']
      },
      {
        id: 'po-17',
        cells: ['PO-2026-017', '16 Dec 2026', 'Kalyani Textiles', 'Garment pack', '1,800 boxes']
      }
    ]
  },
  challan: {
    title: 'Challan',
    description: 'Delivery challans for boxes dispatched to companies.',
    noun: { one: 'challan', other: 'challans' },
    primaryAction: 'New challan',
    searchPlaceholder: 'Search challans…',
    columns: [
      { label: 'Challan' },
      { label: 'Dispatch date' },
      { label: 'Company' },
      { label: 'Notes' }
    ],
    rows: [
      {
        id: 'ch-42',
        cells: ['CH-2026-042', '24 Dec 2026', 'Riverbend Foods', 'Loaded in two vehicles']
      },
      { id: 'ch-41', cells: ['CH-2026-041', '23 Dec 2026', 'Northwind Packaging', '—'] },
      {
        id: 'ch-40',
        cells: ['CH-2026-040', '22 Dec 2026', 'Meridian Exports', 'Export cartons, palletised']
      },
      { id: 'ch-39', cells: ['CH-2026-039', '20 Dec 2026', 'Northwind Packaging', '—'] },
      { id: 'ch-38', cells: ['CH-2026-038', '18 Dec 2026', 'Sundaram Cartons', 'Hold at gate 2'] }
    ]
  },
  credit: {
    title: 'Credit',
    description: 'Payments received from companies, by bank or cash.',
    noun: { one: 'credit', other: 'credits' },
    primaryAction: 'Record credit',
    searchPlaceholder: 'Search credits…',
    filterLabel: 'Filter by mode',
    groups: ['Bank', 'Cash'],
    columns: [
      { label: 'Company' },
      { label: 'Received' },
      { label: 'Mode' },
      { label: 'Reference' },
      { label: 'Amount', align: 'right' }
    ],
    rows: [
      {
        id: 'credit-northwind',
        group: 'Bank',
        cells: ['Northwind Packaging', '24 Dec 2026', 'Bank', 'NEFT-88214', '₹1,00,000']
      },
      {
        id: 'credit-sundaram',
        group: 'Cash',
        cells: ['Sundaram Cartons', '23 Dec 2026', 'Cash', '—', '₹50,000']
      },
      {
        id: 'credit-meridian',
        group: 'Bank',
        cells: ['Meridian Exports', '21 Dec 2026', 'Bank', 'RTGS-44107', '₹1,50,000']
      },
      {
        id: 'credit-riverbend',
        group: 'Bank',
        cells: ['Riverbend Foods', '20 Dec 2026', 'Bank', 'NEFT-88190', '₹2,00,000']
      },
      {
        id: 'credit-kalyani',
        group: 'Cash',
        cells: ['Kalyani Textiles', '18 Dec 2026', 'Cash', '—', '₹30,000']
      }
    ]
  }
}

function ModuleListScreen({
  moduleKey,
  onPrimaryAction
}: {
  moduleKey: ModuleListKey
  onPrimaryAction?: (() => void) | undefined
}) {
  const config = MODULE_LISTS[moduleKey]
  const [query, setQuery] = useState('')
  const [group, setGroup] = useState('All')

  const groups = config.groups
  const searchValue = query.trim()
  const normalizedQuery = searchValue.toLowerCase()
  const filteredRows = config.rows.filter((row) => {
    const matchesGroup = group === 'All' || row.group === group
    const matchesQuery =
      normalizedQuery.length === 0 ||
      [row.group, ...row.cells].filter(Boolean).join(' ').toLowerCase().includes(normalizedQuery)
    return matchesGroup && matchesQuery
  })

  const clearFilters = (): void => {
    setQuery('')
    setGroup('All')
  }

  const emptyTitle =
    normalizedQuery.length > 0
      ? group === 'All'
        ? `No ${config.noun.other} match “${searchValue}”`
        : `No ${config.noun.other} match “${searchValue}” in ${group}`
      : `No ${config.noun.other} in ${group}`

  return (
    <>
      <PageHeader
        title={config.title}
        description={config.description}
        meta={
          <span
            aria-live="polite"
            className="rounded bg-secondary/80 px-1.5 py-0.5 text-[11px] leading-4 font-medium text-body tabular-nums"
          >
            {pluralize(filteredRows.length, config.noun)}
          </span>
        }
        actions={
          <Button type="button" size="sm" onClick={onPrimaryAction}>
            <Plus aria-hidden="true" />
            {config.primaryAction}
          </Button>
        }
      />

      <PageBody>
        <section
          aria-label={`${config.title} list`}
          className="overflow-hidden rounded-md border border-border bg-card"
        >
          <div className="flex flex-col gap-3 border-b border-hairline-soft px-4 py-3 md:flex-row md:items-center md:justify-between">
            <div className="relative w-full md:max-w-xs">
              <Search
                aria-hidden="true"
                className="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-muted-foreground"
              />
              <Input
                type="search"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder={config.searchPlaceholder}
                aria-label={`Search ${config.noun.other}`}
                className="h-8 bg-card pr-8 pl-8 text-[13px] [&::-webkit-search-cancel-button]:appearance-none"
              />
              {query.length > 0 && (
                <button
                  type="button"
                  aria-label="Clear search"
                  onClick={() => setQuery('')}
                  className="absolute inset-y-0 right-0 grid w-8 place-items-center rounded-r-md text-muted-foreground transition-colors outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring/40"
                >
                  <X aria-hidden="true" className="size-3.5" />
                </button>
              )}
            </div>

            {groups && (
              <div
                role="group"
                aria-label={config.filterLabel}
                className="flex flex-wrap items-center gap-1"
              >
                {['All', ...groups].map((option) => (
                  <button
                    key={option}
                    type="button"
                    aria-pressed={group === option}
                    onClick={() => setGroup(option)}
                    className={cn(
                      'rounded-full px-2.5 py-1 text-xs font-medium transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring/40',
                      group === option
                        ? 'bg-secondary text-foreground'
                        : 'text-muted-foreground hover:bg-secondary/60 hover:text-foreground'
                    )}
                  >
                    {option}
                  </button>
                ))}
              </div>
            )}
          </div>

          {filteredRows.length === 0 ? (
            <div
              role="status"
              className="flex flex-col items-center gap-1.5 px-6 py-14 text-center"
            >
              <Search aria-hidden="true" className="mb-0.5 size-5 text-muted-foreground" />
              <p className="text-[13px] font-medium text-foreground">{emptyTitle}</p>
              <p className="text-xs leading-5 text-muted-foreground">
                Try a different search or clear the filters.
              </p>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="mt-1"
                onClick={clearFilters}
              >
                Clear search and filters
              </Button>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[720px] border-collapse text-left text-[13px]">
                <caption className="sr-only">{config.title} list</caption>
                <thead>
                  <tr className="border-b border-hairline-soft">
                    {config.columns.map((column) => (
                      <th
                        key={column.label}
                        scope="col"
                        className={cn(
                          'px-4 py-2.5 text-[11px] font-semibold tracking-[0.08em] text-muted-foreground uppercase',
                          column.align === 'right' && 'text-right'
                        )}
                      >
                        {column.label}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-hairline-soft">
                  {filteredRows.map((row) => (
                    <tr key={row.id} className="transition-colors hover:bg-background/60">
                      {config.columns.map((column, columnIndex) => (
                        <td
                          key={column.label}
                          className={cn(
                            'px-4 py-3 align-middle text-body',
                            column.align === 'right' && 'text-right tabular-nums',
                            columnIndex === 0 && 'font-medium text-foreground'
                          )}
                        >
                          {row.cells[columnIndex]}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </PageBody>
    </>
  )
}

// ---------------------------------------------------------------------------
// Dashboard
// ---------------------------------------------------------------------------

const RECENT_DOCUMENTS = [
  {
    kind: 'Purchase order',
    reference: 'PO-2026-021',
    company: 'Riverbend Foods',
    date: '24 Dec 2026'
  },
  { kind: 'Challan', reference: 'CH-2026-042', company: 'Riverbend Foods', date: '24 Dec 2026' },
  { kind: 'Credit', reference: 'NEFT-88214', company: 'Northwind Packaging', date: '24 Dec 2026' },
  {
    kind: 'Purchase order',
    reference: 'PO-2026-020',
    company: 'Northwind Packaging',
    date: '23 Dec 2026'
  },
  {
    kind: 'Box model',
    reference: 'Export carton',
    company: 'Meridian Exports',
    date: '22 Dec 2026'
  }
] as const

const WORKSPACE_TOTALS = [
  { label: 'Companies', count: 5 },
  { label: 'Box models', count: 39 },
  { label: 'Purchase orders', count: 25 },
  { label: 'Challans', count: 17 },
  { label: 'Credits', count: 22 }
] as const

function DashboardScreen() {
  return (
    <>
      <PageHeader title="Dashboard" description="Overview of your workspace." />

      <PageBody>
        <div className="grid gap-4 xl:grid-cols-[minmax(0,1.5fr)_minmax(300px,1fr)]">
          <Panel title="Recent documents" description="The latest records across your workspace.">
            <ul className="divide-y divide-hairline-soft">
              {RECENT_DOCUMENTS.map((document) => (
                <li
                  key={`${document.kind}-${document.reference}`}
                  className="grid grid-cols-[112px_minmax(0,1fr)] items-baseline gap-x-3 gap-y-0.5 px-5 py-3 lg:flex lg:flex-nowrap"
                >
                  <span className="w-[112px] shrink-0 text-[11px] leading-4 font-semibold tracking-[0.06em] text-muted-foreground uppercase">
                    {document.kind}
                  </span>
                  <span className="min-w-0 truncate text-[13px] font-medium text-foreground lg:flex-1">
                    {document.reference}
                  </span>
                  <span className="col-span-2 text-xs text-muted-foreground lg:shrink-0">
                    {document.company} · {document.date}
                  </span>
                </li>
              ))}
            </ul>
          </Panel>

          <Panel title="Workspace totals">
            <dl className="divide-y divide-hairline-soft">
              {WORKSPACE_TOTALS.map((total) => (
                <div
                  key={total.label}
                  className="flex items-baseline justify-between gap-4 px-5 py-3"
                >
                  <dt className="text-[13px] text-body">{total.label}</dt>
                  <dd className="text-[13px] font-semibold text-foreground tabular-nums">
                    {total.count}
                  </dd>
                </div>
              ))}
            </dl>
          </Panel>
        </div>
      </PageBody>
    </>
  )
}

// ---------------------------------------------------------------------------
// Record page: Purchase order detail
// ---------------------------------------------------------------------------

type DetailTab = 'order' | 'snapshot'

const PURCHASE_ORDER_ITEMS: DetailItem[] = [
  { label: 'Company', value: 'Riverbend Foods' },
  { label: 'Order date', value: '24 Dec 2026' },
  { label: 'Box model', value: 'Retail tray' },
  { label: 'Box order', value: '4,000 boxes' }
]

const SNAPSHOT_ITEMS: DetailItem[] = [
  { label: 'Box model', value: 'Retail tray' },
  { label: 'Size', value: '300 × 200 × 75 mm' },
  { label: 'Flap', value: '40 mm' },
  { label: 'Ply', value: '3-ply' },
  { label: 'Flute type', value: 'N Flute' },
  { label: 'Box rate', value: '₹18.20' }
]

function PurchaseOrderDetailScreen({ onBack }: { onBack: () => void }) {
  const [tab, setTab] = useState<DetailTab>('order')

  return (
    <>
      <PageHeader
        leading={<BackButton label="Back to purchase orders" onClick={onBack} />}
        breadcrumb={<BreadcrumbButton onClick={onBack}>Purchase Orders</BreadcrumbButton>}
        title="PO-2026-021"
        meta={
          <span className="truncate text-xs leading-4 text-muted-foreground">
            Riverbend Foods · 24 Dec 2026
          </span>
        }
        actions={
          <>
            <Button
              type="button"
              variant="outline"
              size="sm"
              aria-label="Edit purchase order"
              className="px-2 sm:px-3"
            >
              <Pencil aria-hidden="true" />
              <span className="hidden sm:inline">Edit purchase order</span>
            </Button>
            <Button type="button" size="sm" aria-label="Open PDF" className="px-2 sm:px-3">
              <FileText aria-hidden="true" />
              <span className="hidden sm:inline">Open PDF</span>
            </Button>
          </>
        }
        tabs={[
          { label: 'Order details', active: tab === 'order', onSelect: () => setTab('order') },
          {
            label: 'Specification snapshot',
            active: tab === 'snapshot',
            onSelect: () => setTab('snapshot')
          }
        ]}
        tabsLabel="Purchase order sections"
      />

      <PageBody>
        <div
          role="tabpanel"
          aria-label={tab === 'order' ? 'Order details' : 'Specification snapshot'}
        >
          {tab === 'order' ? (
            <Panel title="Purchase order" description="Recorded for one company and one box model.">
              <DetailGrid items={PURCHASE_ORDER_ITEMS} className="sm:grid-cols-2 lg:grid-cols-4" />
            </Panel>
          ) : (
            <Panel
              title="Box model at the time of order"
              description="Saved with the purchase order so later model edits do not change this record."
            >
              <DetailGrid items={SNAPSHOT_ITEMS} className="sm:grid-cols-2 lg:grid-cols-3" />
            </Panel>
          )}
        </div>
      </PageBody>
    </>
  )
}

// ---------------------------------------------------------------------------
// Create page: New company
// ---------------------------------------------------------------------------

function NewCompanyScreen({ onBack }: { onBack: () => void }) {
  return (
    <>
      <PageHeader
        width="form"
        leading={<BackButton label="Back to company list" onClick={onBack} />}
        breadcrumb={<BreadcrumbButton onClick={onBack}>Company</BreadcrumbButton>}
        title="New company"
        actions={
          <>
            <Button type="button" variant="outline" size="sm" onClick={onBack}>
              Cancel
            </Button>
            <Button type="submit" form="prototype-new-company-form" size="sm">
              Save company
            </Button>
          </>
        }
      />

      <PageBody width="form">
        <form
          id="prototype-new-company-form"
          aria-label="New company"
          onSubmit={(event) => {
            event.preventDefault()
            onBack()
          }}
          className="flex flex-col"
        >
          <div className="overflow-hidden rounded-md border border-border bg-card">
            <PrototypeFormSection title="Company details">
              <Field label="Company name" htmlFor="prototype-company-name" required>
                <Input
                  id="prototype-company-name"
                  name="companyName"
                  placeholder="Northwind Packaging"
                  autoComplete="organization"
                  required
                />
              </Field>
            </PrototypeFormSection>

            <PrototypeFormSection
              title="Opening balance"
              description="Optional. Leave it blank when the company starts at zero."
              className="border-t border-hairline-soft"
            >
              <div className="grid gap-x-4 gap-y-5 sm:grid-cols-2">
                <Field label="Amount" htmlFor="prototype-opening-balance">
                  <div className="relative">
                    <span
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-y-0 left-3 flex items-center text-sm text-muted-foreground"
                    >
                      ₹
                    </span>
                    <Input
                      id="prototype-opening-balance"
                      name="openingBalance"
                      inputMode="decimal"
                      placeholder="0.00"
                      className="pl-7"
                    />
                  </div>
                </Field>

                <Field label="As of" htmlFor="prototype-opening-date">
                  <Input id="prototype-opening-date" name="openingDate" type="date" />
                </Field>
              </div>

              <fieldset className="flex min-w-0 flex-col gap-1.5">
                <legend className="text-[13px] font-medium text-body">Direction</legend>
                <div className="grid gap-3 sm:grid-cols-2">
                  <label className="flex cursor-pointer items-start gap-2.5 rounded-md border border-border p-3 transition-colors hover:bg-background/60">
                    <input
                      type="radio"
                      name="direction"
                      value="owed"
                      defaultChecked
                      className="mt-0.5 size-4 shrink-0 accent-foreground"
                    />
                    <span className="flex min-w-0 flex-col gap-0.5">
                      <span className="text-[13px] font-medium text-foreground">Owed</span>
                      <span className="text-xs leading-4 text-muted-foreground">
                        The company owes you.
                      </span>
                    </span>
                  </label>

                  <label className="flex cursor-pointer items-start gap-2.5 rounded-md border border-border p-3 transition-colors hover:bg-background/60">
                    <input
                      type="radio"
                      name="direction"
                      value="advance"
                      className="mt-0.5 size-4 shrink-0 accent-foreground"
                    />
                    <span className="flex min-w-0 flex-col gap-0.5">
                      <span className="text-[13px] font-medium text-foreground">Advance</span>
                      <span className="text-xs leading-4 text-muted-foreground">
                        You hold their advance.
                      </span>
                    </span>
                  </label>
                </div>
              </fieldset>
            </PrototypeFormSection>
          </div>
        </form>
      </PageBody>
    </>
  )
}

// ---------------------------------------------------------------------------
// Prototype shell
// ---------------------------------------------------------------------------

type ErpShellPrototypeProps = {
  initialPage?: ModuleKey
  initialScreen?: PrototypeScreen
  initialCollapsed?: boolean
}

function ErpShellPrototype({
  initialPage = 'dashboard',
  initialScreen = 'index',
  initialCollapsed = false
}: ErpShellPrototypeProps) {
  const [activeKey, setActiveKey] = useState<ModuleKey>(
    initialScreen === 'purchase-order-detail'
      ? 'purchase-order'
      : initialScreen === 'new-company'
        ? 'company'
        : initialPage
  )
  const [screen, setScreen] = useState<PrototypeScreen>(initialScreen)
  const [collapsed, setCollapsed] = useState(initialCollapsed)
  const [drawerOpen, setDrawerOpen] = useState(false)
  const isCompact = useMediaQuery(COMPACT_QUERY)

  // Leaving compact mode renders the drawer out; clear its state so it does not
  // reappear open when the window is narrowed again.
  useEffect(() => {
    const media = window.matchMedia(COMPACT_QUERY)
    const onMediaChange = (event: MediaQueryListEvent): void => {
      if (!event.matches) {
        setDrawerOpen(false)
      }
    }
    media.addEventListener('change', onMediaChange)
    return () => media.removeEventListener('change', onMediaChange)
  }, [])

  useEffect(() => {
    if (!drawerOpen) {
      return
    }
    const onKeyDown = (event: KeyboardEvent): void => {
      if (event.key === 'Escape') {
        setDrawerOpen(false)
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [drawerOpen])

  const handleSelect = (key: string): void => {
    setActiveKey(key as ModuleKey)
    setScreen('index')
    setDrawerOpen(false)
  }

  const showIndex = (): void => {
    setScreen('index')
  }

  let content: ReactNode
  if (screen === 'purchase-order-detail') {
    content = <PurchaseOrderDetailScreen onBack={showIndex} />
  } else if (screen === 'new-company') {
    content = <NewCompanyScreen onBack={showIndex} />
  } else if (activeKey === 'dashboard') {
    content = <DashboardScreen />
  } else {
    const listKey: ModuleListKey = activeKey
    content = (
      <ModuleListScreen
        key={listKey}
        moduleKey={listKey}
        onPrimaryAction={listKey === 'company' ? () => setScreen('new-company') : undefined}
      />
    )
  }

  return (
    <div className="flex h-dvh min-h-[600px] w-full overflow-hidden bg-background text-foreground">
      {!isCompact && (
        <AppSidebar
          items={NAV_ITEMS}
          activeKey={activeKey}
          onSelect={handleSelect}
          collapsed={collapsed}
          onCollapsedChange={setCollapsed}
          showBrand
        />
      )}

      {isCompact && drawerOpen && (
        <>
          <div
            aria-hidden="true"
            className="fixed inset-0 z-40 animate-in bg-scrim/20 fade-in motion-reduce:animate-none"
            onClick={() => setDrawerOpen(false)}
          />
          <div className="fixed inset-y-0 left-0 z-50 animate-in duration-200 fade-in slide-in-from-left-4 motion-reduce:animate-none">
            <AppSidebar
              items={NAV_ITEMS}
              activeKey={activeKey}
              onSelect={handleSelect}
              onCollapsedChange={() => setDrawerOpen(false)}
              showBrand
            />
          </div>
        </>
      )}

      <div className="flex min-w-0 flex-1 flex-col overflow-hidden">
        {isCompact && (
          <header
            data-slot="prototype-compact-topbar"
            className="flex h-14 w-full shrink-0 items-center gap-2.5 border-b border-hairline-soft bg-card px-4 text-foreground"
          >
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="-ml-1 size-8 shrink-0 px-0 text-muted-foreground hover:text-foreground focus-visible:ring-2 focus-visible:ring-foreground/25"
              aria-label="Open sidebar"
              aria-expanded={drawerOpen}
              onClick={() => setDrawerOpen(true)}
            >
              <Menu />
            </Button>
            <BrandMark />
            <span className="min-w-0 truncate text-[13px] font-semibold tracking-[0.02em]">
              Orderbox
            </span>
          </header>
        )}
        <main className="flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden">{content}</main>
      </div>
    </div>
  )
}

// ---------------------------------------------------------------------------
// Stories
// ---------------------------------------------------------------------------

const meta = {
  component: ErpShellPrototype,
  args: {
    initialPage: 'dashboard',
    initialScreen: 'index',
    initialCollapsed: false
  },
  parameters: {
    layout: 'fullscreen',
    docs: {
      description: {
        component: `A story-only prototype of the proposed ERP shell. No application page or production component is wired to it.

**The structure**
- The sidebar owns the brand and its collapse control in one 56px row.
- Main owns a single shared page header at the same height: title and context on the left, actions on the right.
- The page body owns only its width. Lists and dashboards are wide, create/edit pages use a form width, and both start at the same left gutter.
- On compact windows the sidebar becomes a drawer behind a slim brand bar; the shared page header and scrollable body continue below it.

**Try it**
- Move through all six modules from the sidebar; the header stays anchored.
- Search and filter list pages, including the empty state.
- Open the Purchase Order record story or the New Company story to see the record and form patterns.
- Collapse the sidebar from its brand row, or narrow the canvas to see the compact drawer.
- The Company primary action opens the sample create page; the other primary actions are illustrative.`
      }
    }
  },
  tags: ['autodocs']
} satisfies Meta<typeof ErpShellPrototype>

export default meta
type Story = StoryObj<typeof meta>

/**
 * Every module inside the proposed shell. Navigate from the sidebar: each page
 * uses the same page header, pinned above its own scroll region. Search and
 * ply/mode filters work on the sample records.
 */
export const ModulePages: Story = {
  args: {
    initialPage: 'dashboard',
    initialScreen: 'index'
  },
  play: async ({ canvas, userEvent }) => {
    await expect(canvas.getByRole('heading', { level: 1, name: 'Dashboard' })).toBeVisible()

    await userEvent.click(canvas.getByRole('button', { name: 'Company' }))
    await expect(canvas.getByRole('heading', { level: 1, name: 'Company' })).toBeVisible()
    await expect(canvas.getByRole('button', { name: 'Company' })).toHaveAttribute(
      'aria-current',
      'page'
    )

    const companySearch = canvas.getByRole('searchbox', { name: 'Search companies' })
    await userEvent.type(companySearch, 'Riverbend')
    await expect(canvas.getByRole('cell', { name: 'Riverbend Foods' })).toBeVisible()
    await expect(
      canvas.queryByRole('cell', { name: 'Northwind Packaging' })
    ).not.toBeInTheDocument()
    await expect(canvas.getByText('1 company')).toBeInTheDocument()
    await userEvent.click(canvas.getByRole('button', { name: 'Clear search' }))
    await expect(canvas.getByRole('cell', { name: 'Northwind Packaging' })).toBeVisible()

    await userEvent.type(companySearch, 'zzz')
    await expect(canvas.getByText('No companies match “zzz”')).toBeVisible()
    await userEvent.click(canvas.getByRole('button', { name: 'Clear search and filters' }))
    await expect(companySearch).toHaveValue('')
    await expect(canvas.getByRole('cell', { name: 'Northwind Packaging' })).toBeVisible()
    await expect(canvas.getByText('5 companies')).toBeInTheDocument()

    await userEvent.click(canvas.getByRole('button', { name: 'Box Model' }))
    await expect(canvas.getByRole('heading', { level: 1, name: 'Box Model' })).toBeVisible()
    await userEvent.click(canvas.getByRole('button', { name: '5-ply' }))
    await expect(canvas.getByRole('button', { name: '5-ply' })).toHaveAttribute(
      'aria-pressed',
      'true'
    )
    await expect(canvas.getByRole('cell', { name: 'Corrugated shipper' })).toBeVisible()
    await expect(canvas.queryByRole('cell', { name: 'Retail tray' })).not.toBeInTheDocument()
    await expect(canvas.getByText('2 box models')).toBeInTheDocument()

    await userEvent.click(canvas.getByRole('button', { name: 'Purchase Order' }))
    await expect(canvas.getByRole('heading', { level: 1, name: 'Purchase Order' })).toBeVisible()
    await expect(canvas.getByRole('cell', { name: 'PO-2026-021' })).toBeVisible()

    await userEvent.click(canvas.getByRole('button', { name: 'Challan' }))
    await expect(canvas.getByRole('heading', { level: 1, name: 'Challan' })).toBeVisible()
    await expect(canvas.getByRole('cell', { name: 'CH-2026-042' })).toBeVisible()

    await userEvent.click(canvas.getByRole('button', { name: 'Credit' }))
    await expect(canvas.getByRole('heading', { level: 1, name: 'Credit' })).toBeVisible()
    await userEvent.click(canvas.getByRole('button', { name: 'Cash' }))
    await expect(canvas.getByRole('cell', { name: 'Sundaram Cartons' })).toBeVisible()
    await expect(
      canvas.queryByRole('cell', { name: 'Northwind Packaging' })
    ).not.toBeInTheDocument()
    await expect(canvas.getByText('2 credits')).toBeInTheDocument()

    await userEvent.click(canvas.getByRole('button', { name: 'Collapse sidebar' }))
    await expect(canvas.getByRole('button', { name: 'Expand sidebar' })).toBeVisible()
    await expect(canvas.getByRole('heading', { level: 1, name: 'Credit' })).toBeVisible()

    // Return to the opening view so the story is left on its representative state.
    await userEvent.click(canvas.getByRole('button', { name: 'Expand sidebar' }))
    await userEvent.click(canvas.getByRole('button', { name: 'Dashboard' }))
    await expect(canvas.getByRole('heading', { level: 1, name: 'Dashboard' })).toBeVisible()
    blurActiveElement()
  }
}

/**
 * A record page using the same header slot: back control, breadcrumb, record
 * title with inline context, record actions, and a tab row for record
 * sections. The tab switches only the page body.
 */
export const PurchaseOrderDetail: Story = {
  args: {
    initialPage: 'purchase-order',
    initialScreen: 'purchase-order-detail'
  },
  play: async ({ canvas, userEvent }) => {
    await expect(canvas.getByRole('heading', { level: 1, name: 'PO-2026-021' })).toBeVisible()
    await expect(canvas.getByText('Riverbend Foods · 24 Dec 2026')).toBeVisible()
    await expect(canvas.getByRole('button', { name: 'Back to purchase orders' })).toBeVisible()
    await expect(canvas.getByRole('button', { name: 'Purchase Orders' })).toBeVisible()
    await expect(canvas.getByRole('button', { name: 'Edit purchase order' })).toBeVisible()
    await expect(canvas.getByRole('button', { name: 'Open PDF' })).toBeVisible()

    await userEvent.click(canvas.getByRole('tab', { name: 'Specification snapshot' }))
    await expect(canvas.getByRole('tab', { name: 'Specification snapshot' })).toHaveAttribute(
      'aria-selected',
      'true'
    )
    await expect(
      canvas.getByRole('heading', { level: 2, name: 'Box model at the time of order' })
    ).toBeVisible()

    // Return to the opening tab so the story is left on its representative state.
    await userEvent.click(canvas.getByRole('tab', { name: 'Order details' }))
    await expect(canvas.getByRole('tab', { name: 'Order details' })).toHaveAttribute(
      'aria-selected',
      'true'
    )
    await expect(canvas.getByRole('heading', { level: 2, name: 'Purchase order' })).toBeVisible()
    blurActiveElement()
  }
}

/**
 * A create page using the form width. The header stays pinned with back and
 * breadcrumb controls, the page title, and Cancel / Save aligned to the form's
 * right edge. Its left edge still starts at the same gutter as every module.
 */
export const NewCompany: Story = {
  args: {
    initialPage: 'company',
    initialScreen: 'new-company'
  },
  play: async ({ canvas, userEvent }) => {
    await expect(canvas.getByRole('heading', { level: 1, name: 'New company' })).toBeVisible()
    await expect(canvas.getByRole('button', { name: 'Save company' })).toBeVisible()

    const name = canvas.getByRole('textbox', { name: 'Company name' })
    await userEvent.type(name, 'Northwind Packaging')
    await expect(name).toHaveValue('Northwind Packaging')

    // Save returns to the list; reopen and cancel to leave the story on a clean form.
    await userEvent.click(canvas.getByRole('button', { name: 'Save company' }))
    await expect(canvas.getByRole('heading', { level: 1, name: 'Company' })).toBeVisible()

    await userEvent.click(canvas.getByRole('button', { name: 'New company' }))
    await expect(canvas.getByRole('heading', { level: 1, name: 'New company' })).toBeVisible()
    await expect(canvas.getByRole('textbox', { name: 'Company name' })).toHaveValue('')

    await userEvent.click(canvas.getByRole('button', { name: 'Cancel' }))
    await expect(canvas.getByRole('heading', { level: 1, name: 'Company' })).toBeVisible()

    await userEvent.click(canvas.getByRole('button', { name: 'New company' }))
    await expect(canvas.getByRole('heading', { level: 1, name: 'New company' })).toBeVisible()
    await expect(canvas.getByRole('textbox', { name: 'Company name' })).toHaveValue('')
    blurActiveElement()
  }
}
