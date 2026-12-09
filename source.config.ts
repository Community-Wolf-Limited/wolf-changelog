import {
  defineConfig,
  defineDocs,
  frontmatterSchema,
} from "fumadocs-mdx/config"
import { z } from "zod"

export default defineConfig({
  lastModifiedTime: "git",
  mdxOptions: {
    providerImportSource: "@/mdx-components",
  },
})

export const { docs, meta } = defineDocs({
  dir: "changelog",
  docs: {
    schema: frontmatterSchema.extend({
      date: z.string(),
      tags: z.array(z.string()).optional(),
      version: z.string().optional(),
      images: z.array(z.string()).optional(),
      lab: z.string().optional(),
      period: z.string().optional(),
      weight: z.number().int().min(1).max(10).optional(),
    }),
  },
})
