/**
 * GET /:id/download — stream the ciphertext from R2 after gating checks.
 *
 * One download is consumed per call (KV counter increment after the object is
 * confirmed to exist, before streaming). For a one-time share (maxDownloads === 1)
 * the R2 object is deleted and the server-stored decryption key is cleared after
 * the stream completes. See AGENTS.md for the atomicity caveat.
 *
 * Password-protected shares require a short-lived capability token in the
 * `x-download-token` header (kept out of URLs so it does not leak into logs).
 */

import type { Context } from "hono";
import { verifyDownloadToken } from "../crypto.ts";
import type { Env } from "../env.ts";
import { DOWNLOAD_RATE_LIMIT, DOWNLOAD_RATE_LIMIT_WINDOW_SECONDS } from "../env.ts";
import {
  downloadLimitReached,
  expired,
  fileMissing,
  notFound,
  passwordRequired,
  rateLimited,
  tokenExpired,
} from "../errors.ts";
import { errorResponse, hardenedHeaders } from "../http.ts";
import {
  getShare,
  incrementDownloadCount,
  isValidShareId,
  putShare,
  remainingTtlSeconds,
} from "../kv.ts";
import { checkRateLimit } from "../ratelimit.ts";

type AppContext = Context<{ Bindings: Env }>;

export async function downloadFile(c: AppContext): Promise<Response> {
  const env = c.env;
  const id = c.req.param("id");
  if (id === undefined || !isValidShareId(id)) return errorResponse(notFound());

  const ip = c.req.header("cf-connecting-ip") ?? "unknown";
  if (
    !(await checkRateLimit(
      env.SHARES,
      "download",
      ip,
      DOWNLOAD_RATE_LIMIT,
      DOWNLOAD_RATE_LIMIT_WINDOW_SECONDS,
    ))
  ) {
    return errorResponse(rateLimited());
  }

  const record = await getShare(env.SHARES, id);

  if (record === null) return errorResponse(notFound());

  if (record.expiresAt !== null && Date.parse(record.expiresAt) <= Date.now()) {
    return errorResponse(expired());
  }

  if (record.downloadCount >= record.maxDownloads) {
    return errorResponse(downloadLimitReached());
  }

  if (record.passwordHash !== null) {
    const token = c.req.header("x-download-token");
    if (typeof token !== "string" || token.length === 0) return errorResponse(passwordRequired());
    const ok = await verifyDownloadToken(token, id, env.TOKEN_SECRET);
    if (!ok) return errorResponse(tokenExpired());
  }

  // Confirm the object exists before consuming a download.
  const object = await env.BUCKET.get(record.r2Key);
  if (object === null) return errorResponse(fileMissing());

  const updated = await incrementDownloadCount(env.SHARES, record, remainingTtlSeconds(record));

  const headers = hardenedHeaders("application/octet-stream");
  headers.set("content-disposition", `attachment; filename="${id}.enc"`);
  headers.set("content-length", String(object.size));

  const body = object.body;
  const response = new Response(body, { status: 200, headers });

  if (updated.downloadCount >= record.maxDownloads) {
    c.executionCtx.waitUntil(
      Promise.all([
        env.BUCKET.delete(record.r2Key),
        putShare(env.SHARES, { ...updated, key: null }, remainingTtlSeconds(updated)).catch(
          (error: unknown) => console.error("Failed to clear stored key", error),
        ),
      ]).then(() => undefined),
    );
  }

  return response;
}
