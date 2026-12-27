/**
 * Server-rendered HTML for the landing, share, and expired pages.
 *
 * Pages are plain HTML strings styled with `sharedCss()` and run the inline
 * browser scripts from `ui.ts`. All user-controlled values are escaped.
 * Layout follows the molnos lineage: wordmark header, hero type, hairline
 * panel, footer fine print.
 */

import type { ShareRecord } from "./kv.ts";
import { hasDownloadsRemaining, isExpired } from "./kv.ts";
import { Messages } from "./messages.ts";
import {
  downloadIconSvg,
  landingScript,
  lockIconSvg,
  moonIconSvg,
  sharedCss,
  shareScript,
  sunIconSvg,
  uploadIconSvg,
} from "./ui.ts";

/** Escape a string for safe interpolation into HTML text content. */
function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

/** Escape a value for safe use inside a double-quoted HTML attribute. */
function escapeAttr(value: string): string {
  return value.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;");
}

/** Format a byte count into a human-readable size string. */
export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  if (bytes < 1024 * 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  return `${(bytes / (1024 * 1024 * 1024)).toFixed(2)} GB`;
}

/** Format a share's remaining expiry into a friendly label. */
export function formatExpiryLabel(record: ShareRecord): string {
  if (record.expiresAt === null) return Messages.SHARE_EXPIRES_NEVER;
  const remainingMs = Date.parse(record.expiresAt) - Date.now();
  if (remainingMs <= 0) return "expired";
  const minutes = Math.round(remainingMs / 60_000);
  const hours = Math.round(remainingMs / 3_600_000);
  const days = Math.round(remainingMs / 86_400_000);
  if (minutes < 60) return Messages.SHARE_EXPIRES_IN(`${minutes}m`);
  if (hours < 24) return Messages.SHARE_EXPIRES_IN(`${hours}h`);
  return Messages.SHARE_EXPIRES_IN(`${days}d`);
}

/** Inline script that applies the stored theme before first paint (no FOUC). */
function themeBootstrap(): string {
  return `
(function () {
  try {
    var t = localStorage.getItem('safeshare-theme');
    if (t !== 'light' && t !== 'dark') t = 'dark';
    document.documentElement.setAttribute('data-theme', t);
  } catch (e) {
    document.documentElement.setAttribute('data-theme', 'dark');
  }
})();
`.trim();
}

/** Shared <head> metas: description + per-scheme theme color. */
function headMeta(title: string, description: string): string {
  return `
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="color-scheme" content="light dark">
<meta name="description" content="${escapeAttr(description)}">
<meta name="theme-color" content="#f6f4ef" media="(prefers-color-scheme: light)">
<meta name="theme-color" content="#06070a" media="(prefers-color-scheme: dark)">
<meta property="og:type" content="website">
<meta property="og:title" content="${escapeAttr(title)}">
<meta property="og:description" content="${escapeAttr(description)}">
<title>${escapeHtml(title)}</title>`;
}

/** Wordmark + theme toggle, sticky and hairline-bordered. */
function headerBar(): string {
  return `<header class="app-header">
  <a class="wordmark" href="/" aria-label="SafeShare home" style="text-decoration:none;color:inherit">
    <span class="wordmark-mark">${lockIconSvg()}</span>
    <span class="wordmark-text">${escapeHtml(Messages.APP_NAME)}</span>
    <span class="wordmark-sub">${escapeHtml(Messages.WORDMARK_SUB)}</span>
  </a>
  <button id="themeToggle" class="icon-btn theme-toggle" type="button" aria-label="Toggle theme"><span class="icon-moon">${moonIconSvg()}</span><span class="icon-sun">${sunIconSvg()}</span></button>
</header>`;
}

/** The landing/upload page. */
export function renderLandingPage(): string {
  const title = `${Messages.APP_NAME} — ${Messages.APP_TAGLINE}`;
  return `<!doctype html>
<html lang="en" data-theme="dark">
<head>
${headMeta(title, Messages.LANDING_SUBTEXT)}
<style>${sharedCss()}</style>
<script>${themeBootstrap()}</script>
</head>
<body>
${headerBar()}
<main>
  <div class="shell">
    <h1 class="hero">${escapeHtml(Messages.LANDING_HEADING)}</h1>
    <p class="sub">${escapeHtml(Messages.LANDING_SUBTEXT)}</p>
    <form id="uploadForm" autocomplete="off">
      <div class="field">
        <span class="micro" id="fileLabel">${escapeHtml(Messages.UPLOAD_LABEL_FILE)}</span>
        <button type="button" class="file-drop" id="fileDrop" aria-labelledby="fileLabel fileDropName">
          ${uploadIconSvg()}
          <span class="file-drop-name" id="fileDropName">${escapeHtml(Messages.FILE_DROP_EMPTY)}</span>
        </button>
        <input id="fileInput" name="file" type="file" class="sr-only" tabindex="-1" aria-hidden="true">
      </div>
      <div class="field">
        <label class="micro" for="passwordInput">${escapeHtml(Messages.UPLOAD_LABEL_PASSWORD)}</label>
        <input id="passwordInput" name="password" type="password" autocomplete="off">
      </div>
      <div class="field">
        <label class="micro" for="uploadTokenInput">${escapeHtml(Messages.UPLOAD_LABEL_TOKEN)}</label>
        <input id="uploadTokenInput" name="uploadToken" type="password" autocomplete="off">
      </div>
      <div class="row">
        <div class="field">
          <label class="micro" for="maxDownloadsInput">${escapeHtml(Messages.UPLOAD_LABEL_MAX_DOWNLOADS)}</label>
          <input id="maxDownloadsInput" name="maxDownloads" type="number" min="1" max="100" value="1">
        </div>
        <div class="field">
          <label class="micro" for="expiresInInput">${escapeHtml(Messages.UPLOAD_LABEL_EXPIRES_IN)}</label>
          <select id="expiresInInput" name="expiresIn">
            <option value="3600">${escapeHtml(Messages.EXPIRY_1_HOUR)}</option>
            <option value="86400" selected>${escapeHtml(Messages.EXPIRY_1_DAY)}</option>
            <option value="604800">${escapeHtml(Messages.EXPIRY_7_DAYS)}</option>
            <option value="0">${escapeHtml(Messages.EXPIRY_NEVER)}</option>
          </select>
        </div>
      </div>
      <label class="checkbox-row">
        <input id="shortUrlInput" name="shortUrl" type="checkbox">
        <span>${escapeHtml(Messages.UPLOAD_LABEL_SHORT_URL)}</span>
      </label>
      <p id="shortUrlNotice" class="notice" style="display:none">${escapeHtml(Messages.UPLOAD_SHORT_URL_NOTICE)}</p>
      <button type="submit">${escapeHtml(Messages.UPLOAD_BUTTON)}</button>
      <p id="status"></p>
    </form>
    <div id="result" style="display:none;margin-top:.9rem">
      <p class="sub" style="margin:0 0 .2rem">${escapeHtml(Messages.UPLOAD_SUCCESS)}</p>
      <div class="linkbox">
        <input id="shareLink" type="text" readonly aria-label="Share link">
        <button id="copyBtn" class="btn btn-ghost" type="button">${escapeHtml(Messages.UPLOAD_COPY)}</button>
      </div>
      <button id="anotherBtn" class="btn btn-ghost" type="button">${escapeHtml(Messages.UPLOAD_ANOTHER)}</button>
    </div>
  </div>
</main>
<div class="drop-veil" id="dropVeil" hidden aria-hidden="true"><div class="drop-veil-inner">${uploadIconSvg()}<p>${escapeHtml(Messages.DROP_VEIL)}</p></div></div>
<script>${landingScript()}</script>
</body>
</html>`;
}

/** The share page for a given record. Metadata is decrypted client-side. */
export function renderSharePage(record: ShareRecord): string {
  const downloadsPill =
    record.downloadCount >= record.maxDownloads
      ? Messages.SHARE_DOWNLOADS_REMAINING(0)
      : record.maxDownloads === 1
        ? Messages.SHARE_ONE_TIME
        : Messages.SHARE_DOWNLOADS_REMAINING(record.maxDownloads - record.downloadCount);

  const title = `${Messages.APP_NAME} — ${Messages.SHARE_HEADING}`;
  return `<!doctype html>
<html lang="en" data-theme="dark"
  data-share-id="${escapeAttr(record.id)}"
  data-meta-cipher="${escapeAttr(record.metaCipher)}"
  data-meta-iv="${escapeAttr(record.metaIv)}"
  data-file-iv="${escapeAttr(record.fileIv)}"
  data-has-password="${record.passwordHash !== null ? "1" : "0"}"
  ${record.key !== null ? `data-key="${escapeAttr(record.key)}"` : ""}>
<head>
${headMeta(title, Messages.APP_TAGLINE)}
<style>${sharedCss()}</style>
<script>${themeBootstrap()}</script>
</head>
<body>
${headerBar()}
<main>
  <div class="shell">
    <h1 class="file-hero is-decrypting" id="fileName">${escapeHtml(Messages.SHARE_DECRYPTING_NAME)}</h1>
    <div class="pills">
      <span class="pill">${escapeHtml(formatBytes(record.sizeBytes))}</span>
      <span class="pill">${escapeHtml(formatExpiryLabel(record))}</span>
      <span class="pill">${escapeHtml(downloadsPill)}</span>
    </div>
    <form id="passwordForm" style="display:none" autocomplete="off">
      <div class="field">
        <label class="micro" for="pwInput">${escapeHtml(Messages.SHARE_PASSWORD_LABEL)}</label>
        <input id="pwInput" name="password" type="password" autocomplete="current-password">
      </div>
      <button type="submit">${escapeHtml(Messages.SHARE_PASSWORD_BUTTON)}</button>
    </form>
    <button id="downloadBtn" class="btn" type="button" style="display:none">${downloadIconSvg()} ${escapeHtml(Messages.SHARE_DOWNLOAD)}</button>
    <p id="status"></p>
  </div>
</main>
<script>${shareScript()}</script>
</body>
</html>`;
}

/** The expired / not-found page. */
export function renderExpiredPage(): string {
  const title = `${Messages.APP_NAME} — ${Messages.EXPIRED_HEADING}`;
  return `<!doctype html>
<html lang="en" data-theme="dark">
<head>
${headMeta(title, Messages.EXPIRED_TEXT)}
<style>${sharedCss()}</style>
<script>${themeBootstrap()}</script>
</head>
<body>
${headerBar()}
<main>
  <div class="shell">
    <h1 class="hero hero-sm">${escapeHtml(Messages.EXPIRED_HEADING)}</h1>
    <p class="sub">${escapeHtml(Messages.EXPIRED_TEXT)}</p>
    <a class="btn btn-ghost" href="/" style="text-decoration:none">${escapeHtml(Messages.EXPIRED_ANOTHER)}</a>
  </div>
</main>
</body>
</html>`;
}

/** Whether a record should render as the share page (still alive). */
export function isShareAlive(record: ShareRecord): boolean {
  return !isExpired(record) && hasDownloadsRemaining(record);
}
