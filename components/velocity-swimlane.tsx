"use client"

import * as React from "react"
import Link from "next/link"
import { cn } from "@/lib/utils"

export interface SwimlaneEntry {
  id: string
  product: string
  lab?: string
  date: string
  month: string
  title: string
  description?: string
  tags?: string[]
  period?: string
  weight: number
  isLaunch: boolean
}

interface VelocitySwimlaneProps {
  entries: SwimlaneEntry[]
  activeProduct: string | null
  activeLab: string | null
}

interface TrackDef {
  key: string
  product: string
  lab?: string
  label: string
  href: string
  dotClass: string
  ringClass: string
  badgeClass: string
  strokeColor: string
}

const TRACKS: TrackDef[] = [
  {
    key: "outpost",
    product: "outpost",
    label: "Outpost",
    href: "/?product=outpost",
    dotClass: "bg-[#EA580C] dark:bg-[#FB923C]",
    ringClass: "ring-[#EA580C]/25 dark:ring-[#FB923C]/30",
    badgeClass:
      "bg-[#EA580C]/10 text-[#C2410C] dark:text-[#FDBA74] border-[#EA580C]/25",
    strokeColor: "oklch(0.64 0.20 55)",
  },
  {
    key: "namola",
    product: "namola",
    label: "Namola",
    href: "/?product=namola",
    dotClass: "bg-[#264D7A] dark:bg-[#5B8EC9]",
    ringClass: "ring-[#264D7A]/25 dark:ring-[#5B8EC9]/30",
    badgeClass:
      "bg-[#264D7A]/10 text-[#264D7A] dark:text-[#93B8E4] border-[#264D7A]/25",
    strokeColor: "#264D7A",
  },
  {
    key: "buzzer",
    product: "buzzer",
    label: "Buzzer",
    href: "/?product=buzzer",
    dotClass:
      "bg-[#EAB92B] dark:bg-[#F5CF60] border border-[#B88A0F]/35 dark:border-transparent",
    ringClass: "ring-[#F5CF60]/40 dark:ring-[#F5CF60]/30",
    badgeClass:
      "bg-[#F5CF60]/25 text-[#7A5600] dark:text-[#F9E591] border-[#E5B622]/40",
    strokeColor: "#D4A319",
  },
  {
    key: "labs:Risk Intelligence",
    product: "labs",
    lab: "Risk Intelligence",
    label: "Labs · Risk Intelligence",
    href: "/?product=labs&lab=Risk+Intelligence",
    dotClass: "bg-violet-600 dark:bg-violet-400",
    ringClass: "ring-violet-500/25",
    badgeClass:
      "bg-violet-500/10 text-violet-700 dark:text-violet-300 border-violet-500/20",
    strokeColor: "oklch(0.58 0.19 295)",
  },
  {
    key: "labs:Spatial Intelligence",
    product: "labs",
    lab: "Spatial Intelligence",
    label: "Labs · Spatial Intelligence",
    href: "/?product=labs&lab=Spatial+Intelligence",
    dotClass: "bg-teal-600 dark:bg-teal-400",
    ringClass: "ring-teal-500/25",
    badgeClass:
      "bg-teal-500/10 text-teal-700 dark:text-teal-300 border-teal-500/20",
    strokeColor: "oklch(0.60 0.14 185)",
  },
]

const MONTH_SHORT = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
]

function buildMonthRange(entries: SwimlaneEntry[]): string[] {
  if (entries.length === 0) return []
  const months = entries.map((e) => e.month).sort()
  const min = months[0]
  const max = months[months.length - 1]
  const [minY, minM] = min.split("-").map(Number)
  const [maxY, maxM] = max.split("-").map(Number)

  const list: string[] = []
  let y = minY
  let m = minM
  while (y < maxY || (y === maxY && m <= maxM)) {
    list.push(`${y}-${String(m).padStart(2, "0")}`)
    m++
    if (m > 12) {
      m = 1
      y++
    }
  }
  return list
}

function formatMonthLabel(
  ym: string,
  index: number
): { short: string; year?: string } {
  const [y, m] = ym.split("-").map(Number)
  const short = MONTH_SHORT[m - 1] || ym
  return {
    short,
    year: index === 0 || m === 1 ? String(y) : undefined,
  }
}

function formatEntryDate(iso: string): string {
  const d = new Date(`${iso}T00:00:00Z`)
  return d.toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  })
}

function matchesTrack(entry: SwimlaneEntry, track: TrackDef): boolean {
  if (entry.product !== track.product) return false
  if (track.lab) return entry.lab === track.lab
  return true
}

function getBubbleDiameterPx(weightSum: number): number {
  const capped = Math.min(Math.max(weightSum, 1), 12)
  return Math.round(5 + Math.pow(capped, 0.72) * 2.8)
}

function getBubbleOpacityClass(weightSum: number): string {
  if (weightSum <= 2) return "opacity-60"
  if (weightSum <= 5) return "opacity-85"
  return "opacity-100"
}

function buildSmoothCurvePaths(
  points: { x: number; y: number }[],
  baselineY: number
): { linePath: string; areaPath: string } {
  if (points.length === 0) return { linePath: "", areaPath: "" }
  if (points.length === 1) {
    const p = points[0]
    const linePath = `M ${p.x} ${p.y}`
    const areaPath = `M ${p.x} ${baselineY} L ${p.x} ${p.y} L ${p.x} ${baselineY} Z`
    return { linePath, areaPath }
  }

  let linePath = `M ${points[0].x} ${points[0].y}`
  for (let i = 0; i < points.length - 1; i++) {
    const curr = points[i]
    const next = points[i + 1]
    const midX = (curr.x + next.x) / 2
    linePath += ` C ${midX} ${curr.y}, ${midX} ${next.y}, ${next.x} ${next.y}`
  }

  const first = points[0]
  const last = points[points.length - 1]
  const areaPath = `${linePath} L ${last.x} ${baselineY} L ${first.x} ${baselineY} Z`
  return { linePath, areaPath }
}

export function VelocitySwimlane({
  entries,
  activeProduct,
  activeLab,
}: VelocitySwimlaneProps) {
  const gradientId = React.useId()

  const visibleTracks = React.useMemo(() => {
    return TRACKS.filter((track) => {
      if (activeProduct === null) return true
      if (track.product !== activeProduct) return false
      if (activeProduct === "labs" && activeLab) {
        return track.lab === activeLab
      }
      return true
    })
  }, [activeProduct, activeLab])

  const months = React.useMemo(() => buildMonthRange(entries), [entries])

  const visibleEntries = React.useMemo(() => {
    return entries.filter((entry) =>
      visibleTracks.some((track) => matchesTrack(entry, track))
    )
  }, [entries, visibleTracks])

  const defaultEntry = React.useMemo(() => {
    if (visibleEntries.length === 0) return null
    const sorted = [...visibleEntries].sort((a, b) =>
      b.date.localeCompare(a.date)
    )
    return sorted[0]
  }, [visibleEntries])

  const [hoveredId, setHoveredId] = React.useState<string | null>(null)
  const [hoveredMonth, setHoveredMonth] = React.useState<string | null>(null)

  React.useEffect(() => {
    setHoveredId(null)
    setHoveredMonth(null)
  }, [activeProduct, activeLab])

  const activeEntry =
    visibleEntries.find((e) => e.id === hoveredId) ?? defaultEntry

  const activeEntryTrack = activeEntry
    ? TRACKS.find((t) => matchesTrack(activeEntry, t))
    : undefined

  const activeExtraCount = React.useMemo(() => {
    if (!activeEntry || !activeEntryTrack) return 0
    return (
      visibleEntries.filter(
        (e) => e.month === activeEntry.month && matchesTrack(e, activeEntryTrack)
      ).length - 1
    )
  }, [activeEntry, activeEntryTrack, visibleEntries])

  const monthlyTotals = React.useMemo(() => {
    return months.map((ym) => {
      const monthEntries = visibleEntries.filter((e) => e.month === ym)
      const totalWeight = monthEntries.reduce((sum, e) => sum + e.weight, 0)
      const topEntry =
        [...monthEntries].sort(
          (a, b) => b.weight - a.weight || b.date.localeCompare(a.date)
        )[0] ?? null
      return { ym, totalWeight, topEntry }
    })
  }, [months, visibleEntries])

  if (months.length === 0 || visibleTracks.length === 0) {
    return null
  }

  const maxMonthlyWeight = Math.max(
    ...monthlyTotals.map((m) => m.totalWeight),
    1
  )

  const svgWidth = months.length * 100
  const svgHeight = 56
  const topPad = 10
  const bottomPad = 48

  const curvePoints = monthlyTotals.map((m, idx) => {
    const x = idx * 100 + 50
    const ratio = m.totalWeight / maxMonthlyWeight
    const y = bottomPad - ratio * (bottomPad - topPad)
    return { x, y, ym: m.ym, totalWeight: m.totalWeight, topEntry: m.topEntry }
  })

  const { linePath, areaPath } = buildSmoothCurvePaths(curvePoints, svgHeight)

  const curveColor =
    visibleTracks.length === 1
      ? visibleTracks[0].strokeColor
      : "var(--primary)"

  const curveDotClass =
    visibleTracks.length === 1 ? visibleTracks[0].dotClass : "bg-primary"

  const firstMonthMeta = formatMonthLabel(months[0], 0)
  const lastMonthMeta = formatMonthLabel(
    months[months.length - 1],
    months.length - 1
  )
  const rangeLabel =
    firstMonthMeta.year === lastMonthMeta.year || !lastMonthMeta.year
      ? `${firstMonthMeta.short} – ${lastMonthMeta.short} ${firstMonthMeta.year ?? ""}`.trim()
      : `${firstMonthMeta.short} ${firstMonthMeta.year} – ${lastMonthMeta.short} ${lastMonthMeta.year}`

  const scopeLabel =
    activeProduct === null
      ? null
      : activeProduct === "labs" && activeLab
        ? activeLab
        : activeProduct === "labs"
          ? "Community Wolf Labs"
          : visibleTracks[0]?.label

  const jumpToEntry = (id: string) => {
    const el = document.getElementById(id)
    if (el) {
      el.scrollIntoView({ behavior: "smooth", block: "start" })
    }
  }

  return (
    <section
      aria-label="Shipping velocity across pillars"
      className="mb-10 rounded-lg border border-border bg-card/60 p-4 sm:p-5"
    >
      {/* Card Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-4 mb-4 border-b border-border/60">
        <div className="flex flex-wrap items-baseline gap-x-2.5 gap-y-1">
          <h2 className="text-sm font-semibold tracking-tight text-foreground">
            Shipping Velocity
          </h2>
          <span className="text-xs font-mono text-muted-foreground">
            {scopeLabel ? `${scopeLabel} · ` : ""}
            {visibleEntries.length}{" "}
            {visibleEntries.length === 1 ? "milestone" : "milestones"} ·{" "}
            {rangeLabel}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-4 text-[11px] text-muted-foreground">
          <span className="inline-flex items-center gap-1.5">
            <span className="inline-flex items-center gap-1">
              <span className="size-1.5 rounded-full bg-foreground/45" />
              <span className="size-2.5 rounded-full bg-foreground/70" />
              <span className="size-3.5 rounded-full bg-foreground/90" />
            </span>
            <span>Minor → Major shift</span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="size-2.5 rounded-full bg-primary ring-3 ring-primary/25" />
            <span>Launch</span>
          </span>
        </div>
      </div>

      {/* Aligned Momentum Curve + Swimlane Grid */}
      <div className="overflow-x-auto pb-1">
        <div className="min-w-[600px]">
          {/* Aligned Momentum Curve Row */}
          <div className="flex items-stretch mb-3">
            <div className="w-44 sm:w-52 shrink-0 pr-3 flex flex-col justify-end pb-1">
              <span className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground/80">
                Momentum
              </span>
              <span className="text-[10px] text-muted-foreground/60">
                Relative product shift
              </span>
            </div>

            <div className="relative flex-1 h-14 border-b border-border/60">
              <svg
                viewBox={`0 0 ${svgWidth} ${svgHeight}`}
                preserveAspectRatio="none"
                aria-hidden="true"
                className="absolute inset-0 w-full h-full overflow-visible"
              >
                <defs>
                  <linearGradient
                    id={gradientId}
                    x1="0"
                    y1="0"
                    x2="0"
                    y2="1"
                  >
                    <stop
                      offset="0%"
                      stopColor={curveColor}
                      stopOpacity="0.22"
                    />
                    <stop
                      offset="100%"
                      stopColor={curveColor}
                      stopOpacity="0.01"
                    />
                  </linearGradient>
                </defs>
                <path d={areaPath} fill={`url(#${gradientId})`} />
                <path
                  d={linePath}
                  fill="none"
                  stroke={curveColor}
                  strokeWidth="1.75"
                  vectorEffect="non-scaling-stroke"
                />
              </svg>

              {/* Column-aligned interactive hover columns + crisp CSS circle points */}
              <div
                className="relative z-10 w-full h-full grid gap-1"
                style={{
                  gridTemplateColumns: `repeat(${months.length}, minmax(0, 1fr))`,
                }}
              >
                {curvePoints.map((pt) => {
                  const topPct = (pt.y / svgHeight) * 100
                  const isColHovered = hoveredMonth === pt.ym
                  return (
                    <div
                      key={pt.ym}
                      onMouseEnter={() => {
                        setHoveredMonth(pt.ym)
                        if (pt.topEntry) setHoveredId(pt.topEntry.id)
                      }}
                      onMouseLeave={() => setHoveredMonth(null)}
                      className={cn(
                        "relative h-full rounded-t-sm transition-colors",
                        isColHovered && "bg-muted/40"
                      )}
                    >
                      {pt.topEntry && (
                        <button
                          type="button"
                          onClick={() =>
                            pt.topEntry && jumpToEntry(pt.topEntry.id)
                          }
                          aria-label={`Jump to ${pt.ym} highlight: ${pt.topEntry.title}`}
                          style={{ top: `${topPct}%` }}
                          className={cn(
                            "absolute left-1/2 -translate-x-1/2 -translate-y-1/2 rounded-full transition-transform cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                            curveDotClass,
                            isColHovered
                              ? "size-2.5 scale-110 ring-4 ring-foreground/15"
                              : "size-1.5 opacity-85"
                          )}
                        />
                      )}
                    </div>
                  )
                })}
              </div>
            </div>
          </div>

          {/* Month Headers */}
          <div className="flex items-end mb-2">
            <div className="w-44 sm:w-52 shrink-0 pr-3 text-[11px] font-medium uppercase tracking-wider text-muted-foreground/70">
              Pillar
            </div>
            <div
              className="flex-1 grid gap-1"
              style={{
                gridTemplateColumns: `repeat(${months.length}, minmax(0, 1fr))`,
              }}
            >
              {months.map((ym, idx) => {
                const { short, year } = formatMonthLabel(ym, idx)
                const isColHovered = hoveredMonth === ym
                return (
                  <div
                    key={ym}
                    className={cn(
                      "text-center text-[11px] font-mono leading-tight transition-colors",
                      isColHovered
                        ? "text-foreground font-semibold"
                        : "text-muted-foreground"
                    )}
                  >
                    <div>{short}</div>
                    {year && (
                      <div className="text-[10px] text-muted-foreground/60">
                        {year}
                      </div>
                    )}
                  </div>
                )
              })}
            </div>
          </div>

          {/* Track Rows */}
          <div className="space-y-1">
            {visibleTracks.map((track) => {
              const trackEntries = visibleEntries.filter((e) =>
                matchesTrack(e, track)
              )

              return (
                <div
                  key={track.key}
                  className="group/row flex items-center py-1 rounded-md hover:bg-muted/35 transition-colors"
                >
                  {/* Track Label */}
                  <div className="w-44 sm:w-52 shrink-0 pr-3 flex items-center justify-between gap-2">
                    <Link
                      href={track.href}
                      className="inline-flex items-center gap-2 text-xs font-medium text-foreground hover:text-primary transition-colors truncate"
                    >
                      <span
                        className={cn(
                          "size-2 rounded-full shrink-0",
                          track.dotClass
                        )}
                      />
                      <span className="truncate">{track.label}</span>
                    </Link>
                    <span className="text-[10px] font-mono text-muted-foreground/80 tabular-nums shrink-0">
                      {trackEntries.length}
                    </span>
                  </div>

                  {/* Month Rail */}
                  <div className="relative flex-1 flex items-center">
                    <div
                      aria-hidden="true"
                      className="absolute inset-x-3 h-px bg-border/80"
                    />
                    <div
                      className="relative z-10 w-full grid gap-1 items-center"
                      style={{
                        gridTemplateColumns: `repeat(${months.length}, minmax(0, 1fr))`,
                      }}
                    >
                      {months.map((ym) => {
                        const cellEntries = trackEntries.filter(
                          (e) => e.month === ym
                        )
                        const isColHovered = hoveredMonth === ym

                        if (cellEntries.length === 0) {
                          return (
                            <div
                              key={ym}
                              onMouseEnter={() => setHoveredMonth(ym)}
                              onMouseLeave={() => setHoveredMonth(null)}
                              className={cn(
                                "flex items-center justify-center h-7 rounded-sm transition-colors",
                                isColHovered && "bg-muted/35"
                              )}
                            >
                              <span
                                aria-hidden="true"
                                className="size-1 rounded-full bg-border"
                              />
                            </div>
                          )
                        }

                        const cellWeight = cellEntries.reduce(
                          (sum, e) => sum + e.weight,
                          0
                        )
                        const hasLaunch = cellEntries.some((e) => e.isLaunch)
                        const primaryEntry = [...cellEntries].sort(
                          (a, b) =>
                            b.weight - a.weight || b.date.localeCompare(a.date)
                        )[0]
                        const sizePx = getBubbleDiameterPx(cellWeight)
                        const opacityClass = getBubbleOpacityClass(cellWeight)
                        const isSelected = cellEntries.some(
                          (e) => e.id === activeEntry?.id
                        )

                        return (
                          <div
                            key={ym}
                            onMouseEnter={() => setHoveredMonth(ym)}
                            onMouseLeave={() => setHoveredMonth(null)}
                            className={cn(
                              "flex items-center justify-center h-7 rounded-sm transition-colors",
                              isColHovered && "bg-muted/35"
                            )}
                          >
                            <button
                              type="button"
                              style={{
                                width: `${sizePx}px`,
                                height: `${sizePx}px`,
                              }}
                              title={`${track.label} · ${formatEntryDate(primaryEntry.date)}: ${primaryEntry.title}`}
                              aria-label={`${track.label}, ${formatEntryDate(primaryEntry.date)}: ${primaryEntry.title}`}
                              onMouseEnter={() => {
                                setHoveredId(primaryEntry.id)
                                setHoveredMonth(ym)
                              }}
                              onFocus={() => {
                                setHoveredId(primaryEntry.id)
                                setHoveredMonth(ym)
                              }}
                              onClick={() => jumpToEntry(primaryEntry.id)}
                              className={cn(
                                "rounded-full transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                                track.dotClass,
                                opacityClass,
                                hasLaunch && cn("ring-4", track.ringClass),
                                isSelected
                                  ? "scale-115 opacity-100 ring-4 ring-foreground/20"
                                  : "hover:scale-115 hover:opacity-100"
                              )}
                            />
                          </div>
                        )
                      })}
                    </div>
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      </div>

      {/* Pinned Milestone Preview Bar */}
      {activeEntry && activeEntryTrack && (
        <div className="mt-4 pt-3 border-t border-border/60 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
          <button
            type="button"
            onClick={() => jumpToEntry(activeEntry.id)}
            className="flex flex-wrap items-center gap-2 text-left group/preview cursor-pointer min-w-0"
          >
            <span
              className={cn(
                "px-2 py-0.5 rounded border text-[11px] font-medium shrink-0",
                activeEntryTrack.badgeClass
              )}
            >
              {activeEntryTrack.label}
            </span>
            <span className="font-mono text-muted-foreground shrink-0">
              {formatEntryDate(activeEntry.date)}
            </span>
            <span className="font-medium text-foreground group-hover/preview:text-primary transition-colors truncate">
              {activeEntry.title}
              {activeExtraCount > 0 && (
                <span className="ml-1.5 font-normal text-muted-foreground">
                  (+{activeExtraCount} more this month)
                </span>
              )}
            </span>
          </button>

          <button
            type="button"
            onClick={() => jumpToEntry(activeEntry.id)}
            className="text-[11px] font-mono text-muted-foreground hover:text-foreground transition-colors shrink-0 self-start sm:self-auto cursor-pointer"
          >
            Jump to entry ↓
          </button>
        </div>
      )}
    </section>
  )
}
