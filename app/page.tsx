import { Suspense } from "react"
import Link from "next/link"
import { ThemeToggle } from "@/components/theme-toggle"
import { WolfIcon } from "@/components/wolf-icon"
import { ChangelogTabs } from "@/components/changelog-tabs"
import { ChangelogMediaGallery } from "@/components/changelog-media-gallery"
import {
  VelocitySwimlane,
  type SwimlaneEntry,
} from "@/components/velocity-swimlane"
import {
  discoverLabs,
  discoverProducts,
  getAllChangelogs,
  getChangelogsByProduct,
} from "@/lib/changelog"
import { formatDate } from "@/lib/utils"

const ARCHIVE_CUTOFF = "2026-04-01"

interface PageProps {
  searchParams: Promise<{ product?: string; lab?: string; archive?: string }>
}

function buildFilterUrl(params: {
  product?: string
  lab?: string
  archive?: string
}) {
  const qs = new URLSearchParams()
  if (params.product) qs.set("product", params.product)
  if (params.lab && params.product === "labs") qs.set("lab", params.lab)
  if (params.archive) qs.set("archive", params.archive)
  const str = qs.toString()
  return str ? `/?${str}` : "/"
}

export default async function HomePage({ searchParams }: PageProps) {
  const { product, lab, archive } = await searchParams
  const activeLab = product === "labs" ? lab || null : null
  const showArchive = archive === "1"

  const products = discoverProducts()
  const labs = discoverLabs("labs")
  const allMatching = getChangelogsByProduct(product || null, activeLab)

  const recentEntries = allMatching.filter(
    (entry) => entry.data.date >= ARCHIVE_CUTOFF
  )
  const earlierEntriesCount = allMatching.length - recentEntries.length
  const hasRecentAndArchive =
    recentEntries.length > 0 && earlierEntriesCount > 0

  const changelogs =
    showArchive || recentEntries.length === 0 ? allMatching : recentEntries

  const swimlaneEntries: SwimlaneEntry[] = getAllChangelogs()
    .filter((entry) => entry.data.date >= ARCHIVE_CUTOFF)
    .sort((a, b) => a.data.date.localeCompare(b.data.date))
    .map((entry) => ({
      id: `entry-${entry.slugs.join("-")}`,
      product: entry.product,
      lab: entry.data.lab,
      date: entry.data.date,
      month: entry.data.date.slice(0, 7),
      title: entry.data.title,
      description: entry.data.description,
      tags: entry.data.tags,
      period: entry.data.period,
      weight: entry.data.weight ?? 1,
      isLaunch: Boolean(
        entry.data.tags?.some((t) => t.toLowerCase() === "launch")
      ),
    }))

  return (
    <div className="min-h-screen bg-background relative">
      {/* Header */}
      <div className="border-b border-border/50">
        <div className="max-w-5xl mx-auto relative">
          <div className="p-3 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Link
                href="https://www.communitywolf.com"
                aria-label="Community Wolf home"
                className="hover:opacity-80 transition-opacity"
              >
                <WolfIcon size={28} className="text-foreground" />
              </Link>
              <h1 className="text-xl font-semibold tracking-tight">
                Changelog
              </h1>
            </div>
            <ThemeToggle />
          </div>
        </div>
      </div>

      {/* Timeline with Tabs */}
      <div className="max-w-5xl mx-auto px-6 lg:px-10 pt-10 pb-16">
        <div className="mb-6 max-w-2xl">
          <p className="text-sm text-muted-foreground">
            Product and engineering velocity across{" "}
            <span className="text-foreground font-medium">Outpost</span>,{" "}
            <span className="text-foreground font-medium">Namola</span>,{" "}
            <span className="text-foreground font-medium">Buzzer</span>, and{" "}
            <span className="text-foreground font-medium">
              Community Wolf Labs
            </span>{" "}
            (Risk Intelligence &amp; Spatial Intelligence).
          </p>
        </div>

        <Suspense fallback={null}>
          <ChangelogTabs products={products} labs={labs} />
        </Suspense>

        {/* Product description */}
        {product && products.find((p) => p.slug === product)?.description && (
          <p className="text-muted-foreground text-sm mb-8 max-w-2xl">
            {products.find((p) => p.slug === product)?.description}
          </p>
        )}

        <VelocitySwimlane
          entries={swimlaneEntries}
          activeProduct={product || null}
          activeLab={activeLab}
        />

        <div className="relative">
          {changelogs.map((changelog) => {
            const MDX = changelog.data.body
            const date = new Date(changelog.data.date)
            const formattedDate = formatDate(date)
            const productInfo = products.find(
              (p) => p.slug === changelog.product
            )

            const pillarBadgeLabel = !product
              ? changelog.data.lab && productInfo
                ? `${productInfo.displayName} · ${changelog.data.lab}`
                : productInfo?.displayName
              : product === "labs" && !activeLab && changelog.data.lab
                ? changelog.data.lab
                : null

            return (
              <div
                key={changelog.url}
                id={`entry-${changelog.slugs.join("-")}`}
                className="relative scroll-mt-10"
              >
                <div className="flex flex-col md:flex-row gap-y-6">
                  <div className="md:w-48 flex-shrink-0">
                    <div className="md:sticky md:top-8 pb-10">
                      <time className="text-sm font-medium text-muted-foreground block mb-3">
                        {formattedDate}
                      </time>

                      {changelog.data.version && (
                        <div className="inline-flex relative z-10 items-center justify-center px-2.5 h-8 min-w-10 text-foreground border border-border rounded-lg text-xs font-bold">
                          {changelog.data.version}
                        </div>
                      )}

                      {pillarBadgeLabel && (
                        <div className="mt-2">
                          <span className="inline-block text-xs px-2 py-1 bg-muted text-muted-foreground rounded-lg">
                            {pillarBadgeLabel}
                          </span>
                        </div>
                      )}

                      {changelog.data.period && (
                        <div className="mt-1.5">
                          <span className="text-[11px] font-medium text-muted-foreground/80">
                            {changelog.data.period}
                          </span>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Right side - Content */}
                  <div className="flex-1 md:pl-8 relative pb-10">
                    {/* Vertical timeline line */}
                    <div className="hidden md:block absolute top-2 left-0 w-px h-full bg-border">
                      {/* Timeline dot */}
                      <div className="hidden md:block absolute -translate-x-1/2 size-3 bg-primary rounded-full z-10" />
                    </div>

                    <div className="space-y-6">
                      <div className="relative z-10 flex flex-col gap-2">
                        <h2 className="text-2xl font-semibold tracking-tight text-balance">
                          {changelog.data.title}
                        </h2>

                        {/* Tags */}
                        {changelog.data.tags &&
                          changelog.data.tags.length > 0 && (
                            <div className="flex flex-wrap gap-2">
                              {changelog.data.tags.map((tag: string) => (
                                <span
                                  key={tag}
                                  className="h-6 w-fit px-2 text-xs font-medium bg-muted text-muted-foreground rounded-lg border flex items-center justify-center"
                                >
                                  {tag}
                                </span>
                              ))}
                            </div>
                          )}
                        {/* Description */}
                        {changelog.data.description && (
                          <p className="text-base text-muted-foreground mt-1">
                            {changelog.data.description}
                          </p>
                        )}
                      </div>

                      {/* Images/videos from frontmatter (rendered as a slideshow + lightbox when multiple exist) */}
                      {changelog.data.images &&
                        changelog.data.images.length > 0 && (
                          <ChangelogMediaGallery
                            title={changelog.data.title}
                            productSlug={changelog.product}
                            fileNames={changelog.data.images}
                          />
                        )}

                      <div className="prose prose-sm dark:prose-invert max-w-none prose-h2:text-base prose-h2:mt-6 prose-h2:mb-3 prose-h3:text-sm prose-headings:scroll-mt-8 prose-headings:font-semibold prose-a:no-underline prose-headings:tracking-tight prose-headings:text-balance prose-p:tracking-tight prose-p:text-balance">
                        <MDX />
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )
          })}

          {changelogs.length === 0 && (
            <div className="text-center py-12 text-muted-foreground">
              No changelog entries found.
            </div>
          )}
        </div>

        {hasRecentAndArchive && (
          <div className="mt-6 pt-6 border-t border-border/50 flex justify-center">
            {showArchive ? (
              <Link
                href={buildFilterUrl({ product, lab: activeLab || undefined })}
                className="px-4 py-2 text-sm font-medium rounded-lg border border-border text-muted-foreground hover:text-foreground hover:border-foreground/50 transition-colors"
              >
                Hide earlier archive
              </Link>
            ) : (
              <Link
                href={buildFilterUrl({
                  product,
                  lab: activeLab || undefined,
                  archive: "1",
                })}
                className="px-4 py-2 text-sm font-medium rounded-lg border border-border text-muted-foreground hover:text-foreground hover:border-foreground/50 transition-colors"
              >
                View earlier archive ({earlierEntriesCount}{" "}
                {earlierEntriesCount === 1 ? "entry" : "entries"})
              </Link>
            )}
          </div>
        )}
      </div>
    </div>
  )
}
