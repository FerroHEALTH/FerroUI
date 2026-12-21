"use client"

import * as React from "react"
import { cn } from "cn"

const TableCaptionIdContext = React.createContext<string | undefined>(undefined)

type Overflow = { scrolls: boolean; captioned: boolean }

// A container that scrolls is a named, focusable region, so a keyboard user
// can reach and scroll it (WCAG 2.2 SC 2.1.1, axe scrollable-region-focusable).
function useOverflow(ref: React.RefObject<HTMLDivElement | null>): Overflow {
  const [overflow, setOverflow] = React.useState<Overflow>({ scrolls: false, captioned: false })
  React.useLayoutEffect(() => {
    const container = ref.current
    if (!container) return
    const measure = () => {
      const scrolls = container.scrollWidth > container.clientWidth
      const captioned = container.querySelector(":scope > table > caption") !== null
      setOverflow((current) =>
        current.scrolls === scrolls && current.captioned === captioned ? current : { scrolls, captioned }
      )
    }
    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(container)
    const table = container.firstElementChild
    if (table) observer.observe(table)
    return () => observer.disconnect()
  }, [ref])
  return overflow
}

function Table({ className, ...props }: React.ComponentProps<"table">) {
  const containerRef = React.useRef<HTMLDivElement>(null)
  const captionId = React.useId()
  const { scrolls, captioned } = useOverflow(containerRef)
  return (
    <TableCaptionIdContext value={captionId}>
      <div
        ref={containerRef}
        data-slot="table-container"
        className="relative w-full overflow-x-auto focus-visible:outline-2 focus-visible:outline-ring"
        tabIndex={scrolls ? 0 : undefined}
        role={scrolls && captioned ? "region" : undefined}
        aria-labelledby={scrolls && captioned ? captionId : undefined}
      >
        <table
          data-slot="table"
          className={cn("w-full caption-bottom text-sm", className)}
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
      className={cn("[&_tr]:border-b", className)}
      {...props}
    />
  )
}

function TableBody({ className, ...props }: React.ComponentProps<"tbody">) {
  return (
    <tbody
      data-slot="table-body"
      className={cn("[&_tr:last-child]:border-0", className)}
      {...props}
    />
  )
}

function TableFooter({ className, ...props }: React.ComponentProps<"tfoot">) {
  return (
    <tfoot
      data-slot="table-footer"
      className={cn(
        "border-t bg-muted/50 font-medium [&>tr]:last:border-b-0",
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
        "border-b transition-colors hover:bg-muted/50 has-aria-expanded:bg-muted/50 data-[state=selected]:bg-muted",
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
        "h-10 px-2 text-left align-middle font-medium whitespace-nowrap text-foreground [&:has([role=checkbox])]:pr-0",
        phone && phoneHidden,
        className
      )}
      {...props}
    />
  )
}

// The values a phone writes under the first cell, each after its column's name for a screen reader.
function TableUnderLine({ values }: Readonly<{ values: readonly TableUnder[] }>) {
  return (
    <div
      data-slot="table-under"
      className="mt-0.5 text-xs whitespace-normal text-muted-foreground [overflow-wrap:anywhere] sm:hidden"
    >
      {values.map((value, index) => (
        <span key={value.label}>
          {index > 0 ? <span aria-hidden="true"> · </span> : null}
          <span className="sr-only">{value.label}: </span>
          {value.value}
        </span>
      ))}
    </div>
  )
}

function TableCell({
  className,
  phone,
  under,
  children,
  ...props
}: React.ComponentProps<"td"> & {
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
        "p-2 align-middle whitespace-nowrap [&:has([role=checkbox])]:pr-0",
        phone && phoneHidden,
        shown.length > 0 && "max-sm:whitespace-normal",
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
