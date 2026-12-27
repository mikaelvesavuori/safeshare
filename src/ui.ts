/**
 * Client-facing UI assets: shared CSS, inline SVG icons, and the browser-side
 * scripts that perform the end-to-end encryption (upload) and decryption (share).
 *
 * All scripts are plain vanilla JS using WebCrypto; they are inlined into the
 * SSR HTML and run with `script-src 'unsafe-inline'`.
 */

import { MAX_ENCRYPTED_BYTES } from "./env.ts";
import { Messages } from "./messages.ts";

/**
 * Shared CSS — design tokens, molnos lineage.
 * Near-black paper (#06070a) · Inter/system stack · monochrome · hairlines ·
 * white-fill primary actions · semantic color only for status.
 * Light theme mirrors Hertz to Pitch (warm paper, ink-fill primary).
 */
export function sharedCss(): string {
  return `
/* ═════════════════════════════════════════════════════════════════════════
   SafeShare — design tokens, molnos lineage
   Layers: primitives → semantic → usage
   ═════════════════════════════════════════════════════════════════════════ */

:root {
  /* Surfaces + ink (light values first, dark second) */
  --bg:        light-dark(#f6f4ef, #06070a);
  --panel:     light-dark(#eceae3, #0a0a0a);
  --panel-2:   light-dark(#e3e1d9, #101014);
  --ink:       light-dark(#1c1a17, #f5f5f7);
  --muted:     light-dark(#6f6a61, #8b9097);
  --faint:     light-dark(#a8a49a, #565b63);
  --on-ink:    light-dark(#f6f4ef, #06070a);

  /* Hairlines */
  --hairline:        light-dark(rgb(28 26 23 / .16), rgb(255 255 255 / 8%));
  --hairline-strong: light-dark(rgb(28 26 23 / .30), rgb(255 255 255 / 14%));

  /* Semantic status — the only hues in the system */
  --ok:         light-dark(#2f7d4f, #4ade80);
  --warn:       light-dark(#8a5a00, #febc2e);
  --danger:     light-dark(#b3342c, #ff5f57);
  --ok-soft:    light-dark(rgb(47 125 79 / .10), rgb(74 222 128 / .12));
  --danger-soft: light-dark(rgb(179 52 44 / .10), rgb(255 95 87 / .12));

  --shadow-sm: light-dark(0 1px 2px rgb(23 21 15 / .06), 0 1px 2px rgb(0 0 0 / .5));

  /* Scale tokens */
  --space-1: .25rem;
  --space-2: .5rem;
  --space-3: .75rem;
  --space-4: 1rem;

  --radius-sm: .4rem;
  --radius-md: .6rem;
  --radius-lg: .8rem;
  --radius-full: 999px;

  --text-xs: .68rem;
  --text-sm: .78rem;
  --text-md: .875rem;

  --header-pad: clamp(1.1rem, 4vw, 2rem);

  --font-ui: system-ui, -apple-system, "Segoe UI", Roboto, "Helvetica Neue", sans-serif;
  --font-mono: ui-monospace, "SF Mono", SFMono-Regular, Menlo, Consolas, monospace;

  --ease-out: cubic-bezier(.22, 1, .36, 1);
  --dur-fast: .15s;
  --dur-base: .25s;

  color-scheme: light dark;
}

/* Manual theme override flips the resolved scheme (and thus light-dark()) */
:root[data-theme="light"] { color-scheme: light; }
:root[data-theme="dark"]  { color-scheme: dark; }

/* ═════════════════════════════════════════════════════════════════════════
   Base
   ═════════════════════════════════════════════════════════════════════════ */

*, *::before, *::after { box-sizing: border-box; }
html, body { height: 100%; }

body {
  margin: 0;
  min-height: 100dvh;
  display: flex;
  flex-direction: column;
  background: var(--bg);
  color: var(--ink);
  font-family: var(--font-ui);
  font-size: var(--text-md);
  line-height: 1.5;
  letter-spacing: -0.01em;
  -webkit-font-smoothing: antialiased;
  transition: background var(--dur-base) ease, color var(--dur-base) ease;
}

::selection { background: var(--ink); color: var(--on-ink); }
:focus-visible { outline: 2px solid var(--ink); outline-offset: 3px; border-radius: var(--radius-sm); }
button, input, select { font: inherit; color: inherit; }
button { cursor: pointer; -webkit-tap-highlight-color: transparent; }
[hidden] { display: none !important; }
.sr-only { position: absolute; inline-size: 1px; block-size: 1px; overflow: hidden; clip: rect(0 0 0 0); white-space: nowrap; }
.mono { font-family: var(--font-mono); font-variant-numeric: tabular-nums; }
code { font-family: var(--font-mono); font-size: .92em; background: var(--panel-2); padding: .08em .4em; border-radius: var(--radius-sm); }

/* ═════════════════════════════════════════════════════════════════════════
   Header — sticky, blurred, hairline, wordmark left, icon action right
   ═════════════════════════════════════════════════════════════════════════ */

.app-header {
  position: sticky;
  top: 0;
  z-index: 40;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-3);
  padding: .8rem var(--header-pad);
  background: color-mix(in srgb, var(--bg) 76%, transparent);
  -webkit-backdrop-filter: blur(12px);
  backdrop-filter: blur(12px);
  border-block-end: 1px solid var(--hairline);
}

.wordmark { display: flex; align-items: center; gap: .55rem; user-select: none; }
.wordmark-mark { color: var(--ink); display: grid; place-items: center; }
.wordmark-text { font-size: 1.02rem; font-weight: 600; letter-spacing: -0.02em; }
.wordmark-sub { font-size: var(--text-xs); color: var(--muted); letter-spacing: .02em; }
@media (max-width: 560px) { .wordmark-sub { display: none; } }

.icon-btn {
  display: inline-grid;
  place-items: center;
  inline-size: 2.1rem;
  block-size: 2.1rem;
  border: 0;
  background: transparent;
  color: var(--muted);
  transition: color var(--dur-base) var(--ease-out);
}
.icon-btn:hover { color: var(--ink); }

.theme-toggle .icon-sun { display: none; }
.theme-toggle .icon-moon { display: inline; }
html[data-theme="light"] .theme-toggle .icon-sun { display: inline; }
html[data-theme="light"] .theme-toggle .icon-moon { display: none; }

/* ═════════════════════════════════════════════════════════════════════════
   Layout + hero type
   ═════════════════════════════════════════════════════════════════════════ */

main {
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: clamp(1.5rem, 5vh, 3.5rem) var(--header-pad);
}

.shell { width: 100%; max-width: 29rem; }

.hero {
  font-size: clamp(2rem, 8vw, 3rem);
  font-weight: 200;
  letter-spacing: -0.03em;
  line-height: 1.05;
  margin: 0 0 .7rem;
}
.hero-sm { font-size: clamp(1.4rem, 5.5vw, 2rem); font-weight: 300; }

.sub {
  color: var(--muted);
  font-size: var(--text-md);
  line-height: 1.55;
  margin: 0 0 1.5rem;
  max-width: 48ch;
}

/* ═════════════════════════════════════════════════════════════════════════
   Panel + form fields
   ═════════════════════════════════════════════════════════════════════════ */

.field { margin-block-end: .9rem; }

.micro {
  display: block;
  margin: 0 0 .38rem;
  font-size: var(--text-xs);
  font-weight: 600;
  letter-spacing: .13em;
  text-transform: uppercase;
  color: var(--muted);
}

input[type="text"],
input[type="password"],
input[type="number"],
select {
  width: 100%;
  padding: .6rem .7rem;
  background: var(--panel-2);
  color: var(--ink);
  border: 1px solid var(--hairline);
  border-radius: var(--radius-sm);
  font-size: var(--text-md);
  transition: border-color var(--dur-base) var(--ease-out);
}
input:hover, select:hover { border-color: var(--hairline-strong); }
input:focus, select:focus { outline: none; border-color: var(--ink); }
::placeholder { color: var(--faint); }

.file-drop {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: .45rem;
  width: 100%;
  padding: 1.5rem 1rem;
  background: var(--panel-2);
  border: 1px dashed var(--hairline-strong);
  border-radius: var(--radius-md);
  color: var(--muted);
  transition: border-color var(--dur-base) var(--ease-out), color var(--dur-base) var(--ease-out);
}
.file-drop:hover { border-color: var(--ink); color: var(--ink); }
.file-drop svg { color: var(--faint); transition: color var(--dur-base) var(--ease-out); }
.file-drop:hover svg { color: var(--muted); }
.file-drop-name {
  font-size: var(--text-sm);
  color: var(--muted);
  max-width: 100%;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.file-drop.has-file { border-style: solid; border-color: var(--hairline-strong); }
.file-drop.has-file .file-drop-name { color: var(--ink); font-family: var(--font-mono); font-size: .82rem; }

/* Full-window drop veil — the whole page is a drop target */
.drop-veil {
  position: fixed;
  inset: .6rem;
  z-index: 100;
  display: grid;
  place-items: center;
  border: 2px dashed var(--hairline-strong);
  border-radius: var(--radius-lg);
  background: color-mix(in srgb, var(--bg) 62%, transparent);
  backdrop-filter: blur(2px);
  pointer-events: none;
  animation: veil-in var(--dur-fast) var(--ease-out);
}
@keyframes veil-in { from { opacity: 0; } to { opacity: 1; } }
.drop-veil-inner { text-align: center; }
.drop-veil-inner svg { inline-size: 2.2rem; block-size: 2.2rem; color: var(--ink); }
.drop-veil-inner p { font-size: clamp(1.4rem, 4vw, 2rem); font-weight: 250; letter-spacing: -0.02em; margin: .6rem 0 0; color: var(--ink); }

select {
  appearance: none;
  -webkit-appearance: none;
  background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='16' height='16' viewBox='0 0 24 24' fill='none' stroke='%238b9097' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpolyline points='6 9 12 15 18 9'/%3E%3C/svg%3E");
  background-repeat: no-repeat;
  background-position: right .7rem center;
  padding-right: 2.2rem;
}

.row { display: flex; gap: .75rem; }
.row > div { flex: 1; min-width: 0; }

.checkbox-row {
  display: flex;
  align-items: center;
  gap: .55rem;
  margin: .9rem 0 .2rem;
  font-size: var(--text-sm);
  color: var(--muted);
  cursor: pointer;
  user-select: none;
}
.checkbox-row input { width: auto; margin: 0; accent-color: var(--ink); }

.notice {
  color: var(--faint);
  font-size: .78rem;
  line-height: 1.45;
  margin: .5rem 0 0;
}

/* ═════════════════════════════════════════════════════════════════════════
   Buttons — molnos idiom: filled ink primary, bordered ghost
   ═════════════════════════════════════════════════════════════════════════ */

.btn,
button[type="submit"] {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: .5rem;
  width: 100%;
  margin-top: 1.1rem;
  padding: .72rem 1.1rem;
  background: var(--ink);
  color: var(--on-ink);
  border: 1px solid var(--ink);
  border-radius: var(--radius-md);
  font-size: var(--text-md);
  font-weight: 550;
  letter-spacing: -0.01em;
  text-decoration: none;
  transition: transform var(--dur-fast) var(--ease-out), opacity var(--dur-fast) ease;
}
.btn:hover, button[type="submit"]:hover { transform: translateY(-1px); }
.btn:active, button[type="submit"]:active { transform: translateY(0); }
.btn:disabled, button[type="submit"]:disabled { opacity: .55; cursor: default; transform: none; }

.btn-ghost {
  background: transparent;
  color: var(--ink);
  border: 1px solid var(--hairline-strong);
}
.btn-ghost:hover { border-color: var(--ink); transform: none; }

.btn-auto { width: auto; margin-top: 0; }

/* ═════════════════════════════════════════════════════════════════════════
   Status + link box
   ═════════════════════════════════════════════════════════════════════════ */

#status {
  min-height: 1.3em;
  margin: .9rem 0 0;
  font-size: .82rem;
  color: var(--muted);
}
.err { color: var(--danger); }
.ok { color: var(--ok); }

.linkbox { display: flex; gap: .6rem; margin-top: .9rem; }
.linkbox input {
  flex: 1;
  min-width: 0;
  font-family: var(--font-mono);
  font-size: .78rem;
  background: var(--panel-2);
  color: var(--ink);
  border: 1px solid var(--hairline);
  border-radius: var(--radius-sm);
  padding: .6rem .7rem;
}
.linkbox .btn { width: auto; margin: 0; padding-inline: .9rem; }

/* ═════════════════════════════════════════════════════════════════════════
   Share page — decrypted filename is the hero
   ═════════════════════════════════════════════════════════════════════════ */

.file-hero {
  font-size: clamp(1.4rem, 5.5vw, 2rem);
  font-weight: 300;
  letter-spacing: -0.02em;
  line-height: 1.18;
  word-break: break-word;
  margin: 0 0 1.1rem;
}
.file-hero.is-decrypting { color: var(--faint); font-weight: 350; }

.pills {
  display: flex;
  flex-wrap: wrap;
  gap: .45rem;
  margin: 0 0 1.3rem;
}
.pill {
  display: inline-flex;
  align-items: center;
  gap: .35rem;
  padding: .28rem .65rem;
  border: 1px solid var(--hairline);
  border-radius: var(--radius-full);
  background: transparent;
  color: var(--muted);
  font-family: var(--font-mono);
  font-size: .72rem;
  font-variant-numeric: tabular-nums;
  letter-spacing: 0;
}

/* ═════════════════════════════════════════════════════════════════════════
   Footer
   ═════════════════════════════════════════════════════════════════════════ */

/* ═════════════════════════════════════════════════════════════════════════
   Fine print
   ═════════════════════════════════════════════════════════════════════════ */

a {
  color: inherit;
  text-decoration: underline;
  text-underline-offset: 3px;
  text-decoration-color: var(--hairline-strong);
}
a:hover { text-decoration-color: var(--ink); }

@media (max-width: 520px) {
  .row { flex-direction: column; gap: 0; }
  .linkbox { flex-direction: column; }
  .linkbox .btn { width: 100%; }
}

@media (prefers-reduced-motion: reduce) {
  *, *::before, *::after { transition: none !important; animation: none !important; }
}
`.trim();
}

/** Inline SVG icons (no icon library, no external assets). */
export function moonIconSvg(): string {
  return `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/></svg>`;
}

export function sunIconSvg(): string {
  return `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="5"/><line x1="12" y1="1" x2="12" y2="3"/><line x1="12" y1="21" x2="12" y2="23"/><line x1="4.22" y1="4.22" x2="5.64" y2="5.64"/><line x1="18.36" y1="18.36" x2="19.78" y2="19.78"/><line x1="1" y1="12" x2="3" y2="12"/><line x1="21" y1="12" x2="23" y2="12"/><line x1="4.22" y1="19.78" x2="5.64" y2="18.36"/><line x1="18.36" y1="5.64" x2="19.78" y2="4.22"/></svg>`;
}

export function lockIconSvg(): string {
  return `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>`;
}

export function uploadIconSvg(): string {
  return `<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 5 17 10"/><line x1="12" y1="5" x2="12" y2="15"/></svg>`;
}


export function downloadIconSvg(): string {
  return `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>`;
}

/**
 * Browser script for the landing/upload page: generates an AES-GCM-256 key,
 * encrypts the file and its metadata, and POSTs only ciphertext to the server.
 */
export function landingScript(): string {
  return `
(function () {
  var MAX_BYTES = ${MAX_ENCRYPTED_BYTES};
  var form = document.getElementById('uploadForm');
  var fileInput = document.getElementById('fileInput');
  var fileDrop = document.getElementById('fileDrop');
  var fileDropName = document.getElementById('fileDropName');
  var dropVeil = document.getElementById('dropVeil');
  var currentFile = null;
  var passwordInput = document.getElementById('passwordInput');
  var uploadTokenInput = document.getElementById('uploadTokenInput');
  var maxDownloadsInput = document.getElementById('maxDownloadsInput');
  var expiresInInput = document.getElementById('expiresInInput');
  var shortUrlInput = document.getElementById('shortUrlInput');
  var shortUrlNotice = document.getElementById('shortUrlNotice');
  var statusEl = document.getElementById('status');
  var resultEl = document.getElementById('result');
  var linkInput = document.getElementById('shareLink');
  var copyBtn = document.getElementById('copyBtn');
  var anotherBtn = document.getElementById('anotherBtn');

  function setStatus(msg, cls) {
    statusEl.textContent = msg || '';
    statusEl.className = cls || '';
  }
  function bytesToB64(bytes) {
    var bin = '';
    for (var i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
    return btoa(bin);
  }
  function bytesToB64Url(bytes) {
    return bytesToB64(bytes).replace(/\\+/g, '-').replace(/\\//g, '_').replace(/=+$/, '');
  }

  shortUrlInput.addEventListener('change', function () {
    shortUrlNotice.style.display = shortUrlInput.checked ? '' : 'none';
  });

  function formatSize(n) {
    if (n < 1024) return n + ' B';
    if (n < 1048576) return (n / 1024).toFixed(1) + ' KB';
    if (n < 1073741824) return (n / 1048576).toFixed(1) + ' MB';
    return (n / 1073741824).toFixed(2) + ' GB';
  }
  function setFile(f) {
    currentFile = f || null;
    if (f) {
      fileDropName.textContent = f.name + ' · ' + formatSize(f.size);
      fileDrop.classList.add('has-file');
    } else {
      fileDropName.textContent = '${Messages.FILE_DROP_EMPTY}';
      fileDrop.classList.remove('has-file');
    }
  }
  fileDrop.addEventListener('click', function () { fileInput.click(); });
  fileInput.addEventListener('change', function () { setFile(fileInput.files[0] || null); });

  var dragDepth = 0;
  function hasFiles(e) { return e.dataTransfer && Array.prototype.indexOf.call(e.dataTransfer.types, 'Files') !== -1; }
  function showVeil() { dropVeil.hidden = false; }
  function hideVeil() { dropVeil.hidden = true; }
  window.addEventListener('dragenter', function (e) {
    if (!hasFiles(e)) return;
    e.preventDefault();
    dragDepth += 1;
    showVeil();
  });
  window.addEventListener('dragleave', function (e) {
    if (!hasFiles(e)) return;
    e.preventDefault();
    dragDepth = Math.max(0, dragDepth - 1);
    if (dragDepth === 0) hideVeil();
  });
  window.addEventListener('dragover', function (e) {
    if (!hasFiles(e)) return;
    e.preventDefault();
  });
  window.addEventListener('drop', function (e) {
    if (!hasFiles(e)) return;
    e.preventDefault();
    dragDepth = 0;
    hideVeil();
    var f = e.dataTransfer.files[0];
    if (f) setFile(f);
  });

  form.addEventListener('submit', async function (e) {
    e.preventDefault();
    var file = currentFile;
    if (!file) return setStatus('Please choose a file.', 'err');
    if (file.size > MAX_BYTES) return setStatus('File is too large (max 100 MB).', 'err');

    try {
      setStatus('Encrypting…');
      var key = await crypto.subtle.generateKey({ name: 'AES-GCM', length: 256 }, true, ['encrypt', 'decrypt']);
      var iv = crypto.getRandomValues(new Uint8Array(12));
      var fileBuf = await file.arrayBuffer();
      var cipherBuf = await crypto.subtle.encrypt({ name: 'AES-GCM', iv: iv }, key, fileBuf);
      var metaIv = crypto.getRandomValues(new Uint8Array(12));
      var meta = JSON.stringify({ name: file.name, type: file.type });
      var metaBuf = await crypto.subtle.encrypt(
        { name: 'AES-GCM', iv: metaIv }, key, new TextEncoder().encode(meta)
      );
      var rawKey = await crypto.subtle.exportKey('raw', key);
      var keyStr = bytesToB64Url(new Uint8Array(rawKey));

      setStatus('Uploading…');
      var fd = new FormData();
      fd.append('file', new Blob([cipherBuf]));
      fd.append('iv', bytesToB64(iv));
      fd.append('meta', new Blob([metaBuf]));
      fd.append('metaIv', bytesToB64(metaIv));
      fd.append('size', String(file.size));
      if (passwordInput.value) fd.append('password', passwordInput.value);
      fd.append('maxDownloads', maxDownloadsInput.value || '1');
      fd.append('expiresIn', expiresInInput.value);
      if (shortUrlInput.checked) fd.append('key', keyStr);

      var uploadHeaders = uploadTokenInput.value ? { 'x-upload-token': uploadTokenInput.value } : {};
      var res = await fetch('/api/upload', {
        method: 'POST',
        body: fd,
        headers: uploadHeaders,
      });
      var data = await res.json().catch(function () { return {}; });
      if (!res.ok || !data.url) return setStatus(data.message || 'Upload failed.', 'err');
      var fullUrl = data.shortUrl ? data.url : data.url + '#k=' + keyStr;

      form.style.display = 'none';
      resultEl.style.display = '';
      linkInput.value = fullUrl;
      var msg = data.shortUrl
        ? 'Your short link is ready. Anyone with the 8-character URL can open it.'
        : 'Your share link is ready. The key is in the link after #.';
      setStatus(msg, 'ok');
    } catch (err) {
      setStatus('Error: ' + (err && err.message ? err.message : 'unknown'), 'err');
    }
  });

  copyBtn.addEventListener('click', function () {
    linkInput.select();
    linkInput.setSelectionRange(0, 99999);
    function done() {
      copyBtn.textContent = 'Copied!';
      setTimeout(function () { copyBtn.textContent = 'Copy link'; }, 1500);
    }
    function fallback() {
      try { document.execCommand('copy'); done(); } catch (e) {}
    }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(linkInput.value).then(done, fallback);
    } else {
      fallback();
    }
  });

  anotherBtn.addEventListener('click', function () { location.reload(); });

  var toggle = document.getElementById('themeToggle');
  toggle.addEventListener('click', function () {
    var cur = document.documentElement.getAttribute('data-theme');
    document.documentElement.setAttribute('data-theme', cur === 'dark' ? 'light' : 'dark');
    try { localStorage.setItem('safeshare-theme', document.documentElement.getAttribute('data-theme')); } catch (e) {}
  });
})();
`.trim();
}

/**
 * Browser script for the share page: reads the key from the URL fragment or
 * a server-stored data attribute (short-URL mode), decrypts the inline metadata
 * to reveal the filename, handles the optional password gate, and fetches +
 * decrypts the ciphertext on download.
 */
export function shareScript(): string {
  return `
(function () {
  var keyStr = location.hash.startsWith('#k=') ? location.hash.slice(3) : null;
  var html = document.documentElement;
  var shareId = html.getAttribute('data-share-id');
  var metaCipher = html.getAttribute('data-meta-cipher');
  var metaIv = html.getAttribute('data-meta-iv');
  var fileIv = html.getAttribute('data-file-iv');
  var hasPassword = html.getAttribute('data-has-password') === '1';
  var storedKey = html.getAttribute('data-key');
  if (storedKey && !keyStr) keyStr = storedKey;

  var nameEl = document.getElementById('fileName');
  var passwordForm = document.getElementById('passwordForm');
  var downloadBtn = document.getElementById('downloadBtn');
  var statusEl = document.getElementById('status');

  function setStatus(msg, cls) {
    statusEl.textContent = msg || '';
    statusEl.className = cls || '';
  }
  function b64ToBytes(b64) {
    var bin = atob(b64);
    var bytes = new Uint8Array(bin.length);
    for (var i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    return bytes;
  }
  function b64UrlToBytes(s) {
    var b = s.replace(/-/g, '+').replace(/_/g, '/');
    b += '='.repeat((4 - (b.length % 4)) % 4);
    return b64ToBytes(b);
  }

  var keyPromise = null;
  function getKey() {
    if (keyPromise) return keyPromise;
    if (!keyStr) { keyPromise = Promise.reject(new Error('no-key')); return keyPromise; }
    keyPromise = crypto.subtle.importKey('raw', b64UrlToBytes(keyStr), { name: 'AES-GCM' }, false, ['decrypt']);
    return keyPromise;
  }

  (async function decryptMeta() {
    if (!keyStr) { nameEl.textContent = '${Messages.SHARE_ENCRYPTED_NAME}'; setStatus('${Messages.ERROR_NO_KEY}', 'err'); return; }
    try {
      var key = await getKey();
      var plain = await crypto.subtle.decrypt(
        { name: 'AES-GCM', iv: b64ToBytes(metaIv) }, key, b64ToBytes(metaCipher)
      );
      var meta = JSON.parse(new TextDecoder().decode(plain));
      nameEl.textContent = meta.name || 'file';
      nameEl.classList.remove('is-decrypting');
    } catch (e) {
      nameEl.textContent = '${Messages.SHARE_ENCRYPTED_NAME}';
      nameEl.classList.remove('is-decrypting');
      setStatus('Could not decrypt the file name. The link may be incomplete.', 'err');
    }
  })();

  var authToken = null;

  if (hasPassword) {
    passwordForm.style.display = '';
    downloadBtn.style.display = 'none';
    passwordForm.addEventListener('submit', async function (e) {
      e.preventDefault();
      var pw = document.getElementById('pwInput').value;
      if (!pw) return;
      setStatus('Verifying…');
      try {
        var res = await fetch('/' + shareId + '/verify', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ password: pw })
        });
        var data = await res.json().catch(function () { return {}; });
        if (!res.ok || !data.token) return setStatus('${Messages.SHARE_PASSWORD_WRONG}', 'err');
        authToken = data.token;
        passwordForm.style.display = 'none';
        downloadBtn.style.display = '';
        setStatus('');
      } catch (err) {
        setStatus('Error verifying password.', 'err');
      }
    });
  } else {
    if (passwordForm) passwordForm.style.display = 'none';
    downloadBtn.style.display = '';
  }

  downloadBtn.addEventListener('click', async function () {
    downloadBtn.disabled = true;
    if (!keyStr) { setStatus('${Messages.ERROR_NO_KEY}', 'err'); downloadBtn.disabled = false; return; }
    setStatus('${Messages.SHARE_DOWNLOADING}');
    try {
      var url = '/' + shareId + '/download';
      var headers = authToken ? { 'x-download-token': authToken } : {};
      var res = await fetch(url, { headers: headers });
      if (!res.ok) {
        var data = await res.json().catch(function () { return {}; });
        setStatus(data.message || ('Download failed (' + res.status + ').'), 'err');
        downloadBtn.disabled = false;
        return;
      }
      var cipherBuf = await res.arrayBuffer();
      var key = await getKey();
      var plainBuf = await crypto.subtle.decrypt(
        { name: 'AES-GCM', iv: b64ToBytes(fileIv) }, key, cipherBuf
      );
      var blob = new Blob([plainBuf]);
      var meta = nameEl.textContent || 'file';
      var a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = meta;
      document.body.appendChild(a);
      a.click();
      setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
      setStatus('Done.', 'ok');
    } catch (err) {
      setStatus('Could not decrypt the file. The link may be invalid.', 'err');
      downloadBtn.disabled = false;
    }
  });

  var toggle = document.getElementById('themeToggle');
  toggle.addEventListener('click', function () {
    var cur = document.documentElement.getAttribute('data-theme');
    document.documentElement.setAttribute('data-theme', cur === 'dark' ? 'light' : 'dark');
    try { localStorage.setItem('safeshare-theme', document.documentElement.getAttribute('data-theme')); } catch (e) {}
  });
})();
`.trim();
}
