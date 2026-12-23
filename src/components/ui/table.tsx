"use client"

import * as React from "react"
import { cn } from "cn"

const TableCaptionIdContext = React.createContext<string | undefined>(undefined)

type Layout = {
  scrolls: boolean
  captioned: boolean
  /** The header row sticks to the page: nothing between the table and the page scrolls. */
  onPage: boolean
  /** The first column stands before a column of checkboxes. */
  select: boolean
  pinStart: boolean
  pinEnd: boolean
  moreStart: boolean
  moreEnd: boolean
}

function isOnPage(container: HTMLElement): boolean {
  for (let node = container.parentElement; node && node !== document.body; node = node.parentElement) {
    const { overflowX, overflowY } = getComputedStyle(node)
    if (/auto|scroll|hidden/.test(`${overflowX} ${overflowY}`)) return false
  }
  return true
}

function layoutOf(container: HTMLElement): Layout {
  const table = container.querySelector<HTMLTableElement>(":scope > table")
  const row = table?.tHead?.rows[0] ?? table?.rows[0]
  const select = row?.cells[0]?.querySelector("[role=checkbox]") != null
  const menu = table?.tBodies[0]?.querySelector(":scope > tr > :last-child [aria-haspopup=menu]") != null
  const widthOf = (cell: Element | null | undefined) => cell?.getBoundingClientRect().width ?? 0
  const checks = select ? widthOf(row?.cells[0]) : 0
  const start = checks + widthOf(row?.cells[select ? 1 : 0])
  const end = menu ? widthOf(row?.cells[row.cells.length - 1]) : 0
  // The bar of a container that scrolls down narrows it; without the bar the table may fit.
  const width = Math.max(container.clientWidth, container.offsetWidth)
  const scrolls = container.scrollWidth > width
  // NOTE: no specification governs this: our own design, pinned columns that would leave less than
  // a third of the place to the others are not pinned.
  const roomy = start + end <= (width * 2) / 3
  container.style.setProperty("--table-head", `${table?.tHead?.getBoundingClientRect().height ?? 0}px`)
  container.style.setProperty("--table-select", `${checks}px`)
  container.style.setProperty("--table-start", `${scrolls && roomy ? start : 0}px`)
  container.style.setProperty("--table-end", `${scrolls && roomy ? end : 0}px`)
  return {
    scrolls,
    captioned: table?.caption != null,
    onPage: !scrolls && isOnPage(container),
    select,
    pinStart: scrolls && roomy,
    pinEnd: scrolls && roomy && menu,
    moreStart: scrolls && container.scrollLeft > 0,
    moreEnd: scrolls && container.scrollLeft + container.clientWidth < container.scrollWidth - 1,
  }
}

// How the table lies in its container, or null before the first measure. While the table fits, the
// container does not scroll, so the header row can stick to the page. A container that scrolls is a
// named, focusable region, so a keyboard user can reach and scroll it (WCAG 2.2 SC 2.1.1, axe
// scrollable-region-focusable).
function useLayout(ref: React.RefObject<HTMLDivElement | null>): Layout | null {
  const [layout, setLayout] = React.useState<Layout | null>(null)
  React.useLayoutEffect(() => {
    const container = ref.current
    if (!container) return
    const measure = () => {
      const next = layoutOf(container)
      setLayout((current) =>
        current && (Object.keys(next) as (keyof Layout)[]).every((key) => current[key] === next[key]) ? current : next
      )
    }
    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(container)
    const table = container.firstElementChild
    if (table) observer.observe(table)
    container.addEventListener("scroll", measure, { passive: true })
    return () => {
      observer.disconnect()
      container.removeEventListener("scroll", measure)
    }
  }, [ref])
  return layout
}

// The columns it pins, the edges and the header row's place are drawn by `ferrohealth.css`.
function Table({ className, ...props }: React.ComponentProps<"table">) {
  const containerRef = React.useRef<HTMLDivElement>(null)
  const captionId = React.useId()
  const layout = useLayout(containerRef)
  const named = layout?.scrolls && layout.captioned
  return (
    <TableCaptionIdContext value={captionId}>
      <div
        ref={containerRef}
        data-slot="table-container"
        data-on-page={layout?.onPage || undefined}
        data-select={layout?.select || undefined}
        data-pin-start={layout?.pinStart || undefined}
        data-pin-end={layout?.pinEnd || undefined}
        data-more-start={layout?.moreStart || undefined}
        data-more-end={layout?.moreEnd || undefined}
        className={cn(
          "relative w-full focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring",
          layout === null && "overflow-x-auto",
          layout?.scrolls &&
            "max-h-[max(16rem,calc(100dvh-var(--shell-top,0px)-12rem))] overflow-auto sm:max-h-[max(16rem,calc(100dvh-var(--shell-top,0px)-8rem))]"
        )}
        tabIndex={layout?.scrolls ? 0 : undefined}
        role={named ? "region" : undefined}
        aria-labelledby={named ? captionId : undefined}
      >
        <table
          data-slot="table"
          className={cn("w-full caption-bottom border-separate border-spacing-0 text-sm", className)}
          {...props}
        />
      </div>
    </TableCaptionIdContext>
  )
}

function TableHeader({ className, ...props }: React.ComponentProps<"thead">) {
  return (
    <thead
      data-slot="table-header"
      className={cn("sticky top-0 z-2 bg-background", className)}
      {...props}
    />
  )
}

function TableBody({ className, ...props }: React.ComponentProps<"tbody">) {
  return (
    <tbody
      data-slot="table-body"
      className={cn("[&>tr:last-child>*]:border-b-0", className)}
      {...props}
    />
  )
}

function TableFooter({ className, ...props }: React.ComponentProps<"tfoot">) {
  return (
    <tfoot
      data-slot="table-footer"
      className={cn(
        "bg-muted/50 font-medium [&>tr:first-child>*]:border-t [&>tr:last-child>*]:border-b-0",
        className
      )}
      {...props}
    />
  )
}

function TableRow({ className, ...props }: React.ComponentProps<"tr">) {
  return (
    <tr
      data-slot="table-row"
      className={cn(
        "transition-colors *:border-b hover:bg-muted/50 has-aria-expanded:bg-muted/50 data-[state=selected]:bg-muted",
        className
      )}
      {...props}
    />
  )
}

/**
 * What a column does on a phone, below `sm`: `hide` leaves it out, and `under` writes it as a
 * secondary line under the row's first cell (`TableCell`'s `under`). A column without it draws as
 * on a wider screen.
 */
type TablePhone = "hide" | "under"

/** A value a phone writes under a row's first cell, after its column's name for a screen reader. */
type TableUnder = { label: string; value: React.ReactNode }

// A column with a phone option leaves the row below `sm`, as a column or as a line under the first cell.
const phoneHidden = "hidden sm:table-cell"

function TableHead({
  className,
  phone,
  ...props
}: React.ComponentProps<"th"> & { phone?: TablePhone }) {
  return (
    <th
      data-slot="table-head"
      className={cn(
        "h-10 px-2 py-1.5 text-left align-middle font-medium text-foreground [&:has([role=checkbox])]:pr-0",
        phone && phoneHidden,
        className
      )}
      {...props}
    />
  )
}

// The values a phone writes under the first cell, each after its column's name for a screen reader.
// NOTE: no specification governs this: our own design, a value that renders no node hides its entry,
// and a dot shows only after an entry that shows, so the line never opens or ends on one.
// An entry that wraps starts a new line, and the clip hides its dot, which stands left of the cell.
// A link or a button in it is at least 24 px high and wide, the target WCAG 2.2 SC 2.5.8 asks for,
// while plain text keeps its line.
function TableUnderLine({ values }: Readonly<{ values: readonly TableUnder[] }>) {
  return (
    <div
      data-slot="table-under"
      className="mt-0.5 text-xs whitespace-normal [clip-path:inset(-4px)] text-muted-foreground [overflow-wrap:anywhere] sm:hidden [&_:is(a,button)]:inline-flex [&_:is(a,button)]:min-h-6 [&_:is(a,button)]:min-w-6 [&_:is(a,button)]:max-w-full [&_:is(a,button)]:items-center [&:not(:has([data-slot=table-under-value]:not(:empty)))]:hidden"
    >
      <div className="-ms-4 flex flex-wrap items-center">
        {values.map((value, index) => (
          <span
            key={value.label}
            data-slot="table-under-entry"
            className="relative max-w-full ps-4 [&:has(>[data-slot=table-under-value]:empty)]:hidden"
          >
            {index > 0 ? (
              <span aria-hidden="true" data-slot="table-under-dot" className="absolute inset-y-0 start-0 hidden w-4 items-center justify-center [[data-slot=table-under-entry]:has(>[data-slot=table-under-value]:not(:empty))~*>&]:flex">
                {" · "}
              </span>
            ) : null}
            <span className="sr-only">{value.label}: </span>
            <span data-slot="table-under-value">{value.value}</span>
          </span>
        ))}
      </div>
    </div>
  )
}

/**
 * A cell. Its text wraps, and a word longer than its column breaks. `oneLine` keeps a short value
 * (a date, a count, an id) on one line, which its column is then never narrower than.
 */
function TableCell({
  className,
  oneLine = false,
  phone,
  under,
  children,
  ...props
}: React.ComponentProps<"td"> & {
  oneLine?: boolean
  phone?: TablePhone
  under?: readonly TableUnder[]
}) {
  if (phone && under)
    throw new RangeError("TableCell: the cell that holds the phone line stays on a phone and takes no phone option")
  // NOTE: no specification governs this: our own design, a value with nothing to show writes no
  // entry, so the line never reads a column name with no value after it.
  const shown = under?.filter(({ value }) => value !== null && value !== undefined && value !== false && value !== "") ?? []
  return (
    <td
      data-slot="table-cell"
      className={cn(
        "p-2 align-middle [&:has([role=checkbox])]:min-w-0 [&:has([role=checkbox])]:pr-0",
        phone && phoneHidden,
        oneLine ? "whitespace-nowrap" : "min-w-28 [overflow-wrap:anywhere]",
        // The line under the first cell holds the values of other columns, so it wraps, in a width
        // that holds a word of its smaller text.
        shown.length > 0 && "max-sm:min-w-22 max-sm:whitespace-normal",
        className
      )}
      {...props}
    >
      {children}
      {shown.length > 0 ? <TableUnderLine values={shown} /> : null}
    </td>
  )
}

function TableCaption({
  className,
  ...props
}: React.ComponentProps<"caption">) {
  const captionId = React.useContext(TableCaptionIdContext)
  return (
    <caption
      id={captionId}
      data-slot="table-caption"
      className={cn("mt-4 text-sm text-muted-foreground", className)}
      {...props}
    />
  )
}

export {
  Table,
  TableHeader,
  TableBody,
  TableFooter,
  TableHead,
  TableRow,
  TableCell,
  TableCaption,
  type TablePhone,
  type TableUnder,
}
