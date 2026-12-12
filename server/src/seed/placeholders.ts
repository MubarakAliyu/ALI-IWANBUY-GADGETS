/**
 * Which placeholder each seeded product gets (ADR-006, ADR-027).
 *
 * The seed and the API's on-demand fallback both read this, so the picture the API redraws after a restart is
 * the same one the seed drew, under the same file name. Nothing here touches the database: a seeded product's
 * image URL is `/uploads/seed/<slug of its seed name>.webp`, and the slug is stored once and never changes
 * (see `lib/slug.ts`), so the seed data alone is enough to redraw any of them.
 */

import { slugify } from "../lib/slug.js";
import { SEED_PRODUCTS, type SeedProduct } from "./data/products.js";
import { SEED_BRANDS } from "./data/taxonomy.js";
import type { PlaceholderSpec } from "./placeholder-image.js";

/** The placeholder for one seed product, given its brand's display name. */
export function placeholderSpecFor(seed: SeedProduct, brandName: string): PlaceholderSpec {
  return {
    slug: slugify(seed.name),
    brand: brandName,
    name: seed.name.replace(new RegExp(`^${brandName}\\s+`, "i"), ""),
    silhouette: seed.silhouette,
  };
}

let bySlug: Map<string, PlaceholderSpec> | null = null;

/** Every seeded placeholder, by the slug in its file name. Built once, on first use. */
export function seedPlaceholders(): Map<string, PlaceholderSpec> {
  if (!bySlug) {
    const brandNames = new Map(SEED_BRANDS.map((brand) => [brand.slug, brand.name]));
    bySlug = new Map();
    for (const seed of SEED_PRODUCTS) {
      const brandName = brandNames.get(seed.brand);
      if (brandName) {
        const spec = placeholderSpecFor(seed, brandName);
        bySlug.set(spec.slug, spec);
      }
    }
  }
  return bySlug;
}
