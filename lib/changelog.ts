import { docs, meta } from "@/.source"
import { loader } from "fumadocs-core/source"
import { createMDXSource } from "fumadocs-mdx"
import type { ComponentType } from "react"
import {
  slugToDisplayName,
  productMetaSchema,
  type Product,
  type ProductMeta,
} from "./products"
import fs from "fs"
import path from "path"

export interface ChangelogData {
  title: string
  description?: string
  date: string
  version?: string
  tags?: string[]
  images?: string[]
  lab?: string
  period?: string
  weight?: number
  body: ComponentType
}

export interface ChangelogPage {
  url: string
  slugs: string[]
  file: {
    path: string
    flattenedPath: string
  }
  data: ChangelogData
}

const mdxSource = createMDXSource(docs, meta)
const source = loader({
  baseUrl: "/docs",
  source: {
    // @ts-expect-error - fumadocs types don't match runtime
    files: mdxSource.files(),
  },
})

const LAB_ORDER: Record<string, number> = {
  "Risk Intelligence": 1,
  "Spatial Intelligence": 2,
}

export function getProductFromPath(filePath: string): string {
  const segments = filePath.split("/")
  if (segments.length > 1) {
    return segments[0]
  }
  return "default"
}

export function getAllChangelogs(): (ChangelogPage & { product: string })[] {
  const pages = source.getPages() as unknown as ChangelogPage[]

  return pages.map((page) => ({
    ...page,
    product: getProductFromPath(page.file?.path || ""),
  }))
}

export function discoverProducts(): Product[] {
  const changelogs = getAllChangelogs()
  const productSlugs = new Set<string>()

  changelogs.forEach((changelog) => {
    if (changelog.product) {
      productSlugs.add(changelog.product)
    }
  })

  const products: Product[] = []

  productSlugs.forEach((slug) => {
    const metaPath = path.join(process.cwd(), "changelog", slug, "_meta.json")
    let productMeta: ProductMeta = {}

    try {
      if (fs.existsSync(metaPath)) {
        const raw = JSON.parse(fs.readFileSync(metaPath, "utf-8"))
        productMeta = productMetaSchema.parse(raw)
      }
    } catch {
      // No _meta.json or invalid, use defaults
    }

    products.push({
      slug,
      displayName: productMeta.displayName || slugToDisplayName(slug),
      order: productMeta.order ?? 999,
      description: productMeta.description,
    })
  })

  return products.sort((a, b) => {
    if (a.order !== b.order) return a.order - b.order
    return a.displayName.localeCompare(b.displayName)
  })
}

export function discoverLabs(productSlug: string): string[] {
  const labs = new Set<string>()
  getAllChangelogs().forEach((entry) => {
    if (entry.product === productSlug && entry.data.lab) {
      labs.add(entry.data.lab)
    }
  })

  return Array.from(labs).sort((a, b) => {
    const orderA = LAB_ORDER[a] ?? 100
    const orderB = LAB_ORDER[b] ?? 100
    if (orderA !== orderB) return orderA - orderB
    return a.localeCompare(b)
  })
}

export function getChangelogsByProduct(
  product: string | null,
  lab?: string | null
): (ChangelogPage & { product: string })[] {
  const all = getAllChangelogs()

  const filtered = all.filter((c) => {
    if (product && c.product !== product) return false
    if (lab && c.data.lab !== lab) return false
    return true
  })

  return filtered.sort((a, b) => {
    const dateDiff =
      new Date(b.data.date).getTime() - new Date(a.data.date).getTime()
    if (dateDiff !== 0) return dateDiff
    return (b.file?.path || "").localeCompare(a.file?.path || "")
  })
}
