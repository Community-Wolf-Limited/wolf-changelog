"use client"

import { cn } from "@/lib/utils"
import type { Product } from "@/lib/products"
import { useSearchParams } from "next/navigation"
import Link from "next/link"

interface ChangelogTabsProps {
  products: Product[]
  labs?: string[]
}

export function ChangelogTabs({ products, labs = [] }: ChangelogTabsProps) {
  const searchParams = useSearchParams()
  const currentProduct = searchParams.get("product")
  const currentLab = searchParams.get("lab")
  const currentArchive = searchParams.get("archive")

  const buildHref = (nextProduct: string | null, nextLab?: string | null) => {
    const params = new URLSearchParams()
    if (nextProduct) params.set("product", nextProduct)
    if (nextLab) params.set("lab", nextLab)
    if (currentArchive === "1") params.set("archive", "1")
    const qs = params.toString()
    return qs ? `/?${qs}` : "/"
  }

  if (products.length <= 1) {
    return null
  }

  return (
    <div className="mb-8 space-y-3">
      <div className="inline-flex flex-wrap gap-2" role="tablist">
        <Link
          href={buildHref(null)}
          role="tab"
          aria-selected={currentProduct === null}
          className={cn(
            "px-3 py-1.5 text-sm font-medium rounded-lg transition-all border",
            "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
            currentProduct === null
              ? "bg-foreground text-background border-foreground"
              : "text-muted-foreground border-border hover:text-foreground hover:border-foreground/50"
          )}
        >
          All
        </Link>

        {products.map((product) => (
          <Link
            key={product.slug}
            href={buildHref(product.slug)}
            role="tab"
            aria-selected={currentProduct === product.slug}
            className={cn(
              "px-3 py-1.5 text-sm font-medium rounded-lg transition-all border",
              "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
              currentProduct === product.slug
                ? "bg-foreground text-background border-foreground"
                : "text-muted-foreground border-border hover:text-foreground hover:border-foreground/50"
            )}
          >
            {product.displayName}
          </Link>
        ))}
      </div>

      {currentProduct === "labs" && labs.length > 0 && (
        <div
          className="flex flex-wrap items-center gap-2"
          role="tablist"
          aria-label="Community Wolf Labs areas"
        >
          <span className="text-xs font-medium text-muted-foreground mr-1">
            Lab:
          </span>
          <Link
            href={buildHref("labs")}
            role="tab"
            aria-selected={currentLab === null}
            className={cn(
              "px-2.5 py-1 text-xs font-medium rounded-md transition-all border",
              "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
              currentLab === null
                ? "bg-primary text-primary-foreground border-primary"
                : "text-muted-foreground border-border hover:text-foreground hover:border-foreground/50"
            )}
          >
            All Labs
          </Link>
          {labs.map((lab) => (
            <Link
              key={lab}
              href={buildHref("labs", lab)}
              role="tab"
              aria-selected={currentLab === lab}
              className={cn(
                "px-2.5 py-1 text-xs font-medium rounded-md transition-all border",
                "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                currentLab === lab
                  ? "bg-primary text-primary-foreground border-primary"
                  : "text-muted-foreground border-border hover:text-foreground hover:border-foreground/50"
              )}
            >
              {lab}
            </Link>
          ))}
        </div>
      )}
    </div>
  )
}
