import { readFile, rm } from "node:fs/promises";
import path from "node:path";
import request from "supertest";
import { afterAll, describe, expect, it } from "vitest";
import { createApp } from "../src/app.js";
import { env } from "../src/config/env.js";
import { seedPlaceholders } from "../src/seed/placeholders.js";
import { SEED_PRODUCTS } from "../src/seed/data/products.js";

const app = createApp();
const SLUG = "tecno-camon-30";
const file = path.resolve(process.cwd(), env.UPLOAD_DIR, "seed", `${SLUG}.webp`);

afterAll(async () => {
  await rm(file, { force: true });
});

describe("seed placeholders lost from disk (ADR-027)", () => {
  it("knows a placeholder for every seeded product", () => {
    expect(seedPlaceholders().size).toBe(SEED_PRODUCTS.length);
    expect(seedPlaceholders().get(SLUG)).toMatchObject({
      brand: "Tecno",
      name: "Camon 30",
      silhouette: "phone",
    });
  });

  it("are drawn again, served as WebP and saved back to disk", async () => {
    await rm(file, { force: true });

    const response = await request(app).get(`/uploads/seed/${SLUG}.webp?w=1080&q=75`);
    expect(response.status).toBe(200);
    expect(response.headers["content-type"]).toContain("image/webp");
    expect(response.body.length).toBeGreaterThan(0);

    const saved = await readFile(file);
    expect(saved.equals(response.body)).toBe(true);

    // Now it is a plain static file.
    const again = await request(app).get(`/uploads/seed/${SLUG}.webp`);
    expect(again.status).toBe(200);
  });

  it("still answer 404 for anything the seed never wrote", async () => {
    expect((await request(app).get("/uploads/seed/not-a-product.webp")).status).toBe(404);
    expect((await request(app).get("/uploads/seed/../products/x.webp")).status).toBe(404);
    expect((await request(app).get("/uploads/products/lost-photo.webp")).status).toBe(404);
  });
});
