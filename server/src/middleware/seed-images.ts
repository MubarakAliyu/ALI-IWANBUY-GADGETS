/**
 * Redraws a seeded product's placeholder when the file is missing (ADR-027).
 *
 * With `STORAGE_PROVIDER=local` on Render, the disk is wiped on every deploy, restart and wake from sleep, and
 * the seeded catalogue's images went with it while the database kept pointing at them — so every product card
 * on the live site showed a broken image. Those images are generated, not uploaded, so nothing is really lost:
 * this answers the request by drawing the placeholder again, writes it back to disk so the next request is a
 * plain static file, and needs no re-seed, no CDN and no change to the database. It is the same idea as the
 * invoice PDFs, which are re-rendered whenever the stored file is missing (ADR-021).
 *
 * It only ever redraws a file the seed itself would have written. A photo uploaded in admin cannot be redrawn;
 * that is what `STORAGE_PROVIDER=cloudinary` is for.
 */

import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import type { NextFunction, Request, Response } from "express";
import { env } from "../config/env.js";
import { logger } from "../lib/logger.js";
import { renderPlaceholderWebp } from "../seed/placeholder-image.js";
import { seedPlaceholders } from "../seed/placeholders.js";

const SEED_FILE = /^\/([a-z0-9-]+)\.webp$/;
const ONE_WEEK_SECONDS = 7 * 24 * 60 * 60;

/** One drawing per file at a time, however many requests arrive for it while it is being drawn. */
const inFlight = new Map<string, Promise<Buffer>>();

async function redraw(slug: string): Promise<Buffer | null> {
  const spec = seedPlaceholders().get(slug);
  if (!spec) {
    return null;
  }

  let pending = inFlight.get(slug);
  if (!pending) {
    pending = (async () => {
      const webp = await renderPlaceholderWebp(spec);
      // Put it back on disk so the static handler serves it next time. Failing to write is not a reason to
      // fail the request: the picture is already drawn.
      try {
        const directory = path.resolve(process.cwd(), env.UPLOAD_DIR, "seed");
        await mkdir(directory, { recursive: true });
        await writeFile(path.join(directory, `${slug}.webp`), webp);
      } catch (error) {
        logger.warn({ err: error, slug }, "Redrew a seed placeholder but could not save it");
      }
      return webp;
    })().finally(() => inFlight.delete(slug));
    inFlight.set(slug, pending);
  }
  return pending;
}

/** Mounted at `/uploads/seed`, after the static handler, so it only sees requests for files that are missing. */
export async function seedImageFallback(req: Request, res: Response, next: NextFunction): Promise<void> {
  if (req.method !== "GET" && req.method !== "HEAD") {
    next();
    return;
  }

  const match = SEED_FILE.exec(req.path);
  if (!match?.[1]) {
    next();
    return;
  }

  try {
    const webp = await redraw(match[1]);
    if (!webp) {
      next();
      return;
    }
    res.set("Cache-Control", `public, max-age=${ONE_WEEK_SECONDS}`).type("image/webp").send(webp);
  } catch (error) {
    next(error);
  }
}
