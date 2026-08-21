# Feasibility: PDF merge/delete-pages + thumbnails in a single self-contained `.html` file, `file://`, zero network

Date: 2026-08-21
Constraint under test: one `.html` file, JS/CSS inlined by esbuild at build time, opened via double-click from `file://` behind a VPN with **no network access at runtime**. Current bundle (`dist/check-pdf-tool.html`, jsPDF-based) measures **782,743 bytes (≈764 KiB)** as of this repo's current state.

---

## 1. `pdf-lib` (merge + remove pages)

**Verdict: viable, no blockers.**

- **Pure JS, no runtime network/worker dependency.** `pdf-lib`'s own pitch is "Create and modify PDF documents in **any** JavaScript environment" (browser, Node, Deno, React Native) — https://pdf-lib.js.org/. It has exactly 4 dependencies, all pure JS: `@pdf-lib/standard-fonts`, `@pdf-lib/upng` (pure-JS PNG decoder), `pako` (pure-JS zlib), `tslib`. None of these touch Node built-ins (`fs`, `Buffer`, `process`). Checked `src/utils/index.ts` in the GitHub source directly — barrel file of pure re-exports, no Node API usage. It operates on `Uint8Array`, not `Buffer`. Confirmed nothing to polyfill or that would break an esbuild browser target.
- **Size / tree-shaking.** Bundlephobia for `pdf-lib@1.17.1`: **429,066 bytes minified / 177,499 bytes gzip**, `hasSideEffects: true`, 4 dependencies (https://bundlephobia.com/package/pdf-lib@1.17.1). `hasSideEffects: true` means esbuild/webpack cannot safely drop unused exports at the module level. More importantly, tree-shaking *within* the module doesn't help either: a maintainer-acknowledged GitHub issue, **"Tree-shaking standard fonts possible?" (Hopding/pdf-lib#566)**, documents that importing only `PDFDocument` and creating an *empty* PDF still pulls in ~344 KiB, because the standard-font metric tables are wired into the one big `PDFDocument` class regardless of which methods (`load`/`copyPages`/`removePage`/`save`) you actually call. **Practical expectation: budget ~350–430 KB minified (roughly the whole library) for this feature, not a slice of it.**
- **Maintenance status.** Not archived (`archived: false` via GitHub API). `pushed_at: 2024-07-17T12:18:51Z`, `created_at: 2017-09-04`. Latest npm version **1.17.1**, published ~2 years ago per `npm view` ("published over a year ago" but repo push is mid-2024, current date 2026-08-21). 316 open issues, 38 open PRs. The maintainer's own `docs/MAINTAINERSHIP.md` (still current on GitHub) states he spends ~5 hrs/week on the project, prioritizes PR review/issue triage, gives initial feedback in 1–2 weeks, and makes no mention of abandoning it or recommending a fork. **Characterization: actively but slowly maintained, not abandoned.** (A community fork, `pdfme/pdf-lib`, exists with more recent commits if a faster-moving alternative is ever wanted — same API surface.)
- Sources: https://pdf-lib.js.org/ · https://github.com/Hopding/pdf-lib · https://github.com/Hopding/pdf-lib/blob/master/docs/MAINTAINERSHIP.md · https://github.com/Hopding/pdf-lib/issues/566 · https://bundlephobia.com/package/pdf-lib@1.17.1 · `npm view pdf-lib` (run locally: latest `1.17.1`, deps: `@pdf-lib/standard-fonts@^1.0.0`, `@pdf-lib/upng@^1.0.1`, `pako@^1.0.11`, `tslib@^1.11.1`)

`pdfjs-dist` and `pdf-lib` are **not** in this repo's `node_modules` today; only `jspdf` is installed (used for PDF *creation*, not loading/editing existing PDFs — hence the need for `pdf-lib` for merge/delete).

---

## 2. `pdfjs-dist` (page thumbnails) — the risky one

Current version checked: **6.2.108** (`npm view pdfjs-dist dist-tags` → `latest: 6.2.108`, published ~3 weeks ago; 1564 historical versions; zero declared npm dependencies).

### 2a. Can pdf.js render with literally no worker?

**No — not as a supported, non-deprecated public mode.** Read the current `src/display/api.js` on the `master` branch of `mozilla/pdf.js` directly (https://github.com/mozilla/pdf.js/blob/master/src/display/api.js):

```js
static get workerSrc() {
  if (GlobalWorkerOptions.workerSrc) {
    return GlobalWorkerOptions.workerSrc;
  }
  throw new Error('No "GlobalWorkerOptions.workerSrc" specified.');
}
```

This getter is read inside `PDFWorker`'s `#initialize()` **outside** any try/catch, so if `GlobalWorkerOptions.workerSrc` is simply left unset, `PDFWorker` throws synchronously — it does not fall through to a "no worker" mode. The historical "fake worker" (main-thread) fallback still exists (`#setupFakeWorker()`, logs `warn("Setting up fake worker.")`), but it is only reached from the `catch` block **after** a real `new Worker(workerSrc, { type: "module" })` construction attempt throws (e.g., CSP blocking it, wrong MIME type, cross-origin block) — i.e., `workerSrc` must already be a value that got past the getter. There is no public flag (`disableWorker`, `useWorkerFetch: false`-equivalent, etc.) to *intentionally* request main-thread-only rendering; the only internal toggle is a private static `#isWorkerDisabled`, settable only by pdf.js internals or its test-only `_resetGlobalState()`. **So "worker-less by design" is not the mechanism — the fake-worker path is a failure fallback, not a feature you opt into.**

### 2b. Blob-URL worker on `file://` — the actual mechanism

**Yes, this is the viable path — with one real gap left unverified.**

- `pdf.js` itself already builds workers from Blob URLs for its *cross-origin CDN* case: `_createCDNWrapper` does `URL.createObjectURL(new Blob([...], { type: "text/javascript" }))` and constructs `new Worker(workerSrc, { type: "module" })` from it. So the library's own code proves Blob-URL module workers are a first-class code path it already relies on for a similar problem (loading a worker whose origin differs from the page).
- MDN, on the `Worker()` constructor page (https://developer.mozilla.org/en-US/docs/Web/API/Worker/Worker), states plainly: *"`blob:` URLs should be used instead, where possible, because the URL inherits the origin of the document that created it. This ensures that a worker created with a `blob:` URL is same-origin with the page that created it."* MDN's own documented workaround for a cross-origin worker script is exactly: `fetch` the script text → `new Blob([script], {type:'application/javascript'})` → `URL.createObjectURL(blob)` → `new Worker(url, {type:'module'})`. Module workers themselves are "Baseline widely available" (supported since 2015-era Blink/Chrome, well before the `chrome110` esbuild target this project already uses).
- **The `file://` origin question is the one MDN does not explicitly test.** `file://` pages are commonly described as having an "opaque origin," but the Blob-URL-inherits-creator-origin behavior MDN documents is specifically the mechanism designed to sidestep origin mismatches — a Blob URL created by script running on the `file://` page inherits *that* context, so there's no second, different origin to fail an equality check against. I could not find a citation of someone explicitly confirming "a `type:'module'` Blob-URL worker instantiates on a bare `file://` page in Chrome" in so many words — every real-world example I found addresses the cross-origin-HTTP case, not `file://` specifically. **This is the single highest-leverage thing to spike (15 minutes: open a blank `file://…/test.html`, inline a tiny worker script string, build a Blob URL, `new Worker(url,{type:'module'})`, `postMessage`/`onmessage` round-trip) before committing a full day of integration work.**
- **Practical build plan implied by this:** don't rely on the "fake worker" deprecated fallback. Instead: inline `pdf.worker.min.mjs`'s source as a JS string in the bundle, at runtime do `URL.createObjectURL(new Blob([workerSrcString], {type:'text/javascript'}))`, and set `GlobalWorkerOptions.workerSrc` to that Blob URL before calling `getDocument()`. This gives a *real* worker (full parsing performance), not the slow, discouraged fake-worker path.
- Sources: https://github.com/mozilla/pdf.js/blob/master/src/display/api.js · https://developer.mozilla.org/en-US/docs/Web/API/Worker/Worker · https://github.com/mozilla/pdf.js/issues/14172 ("include an example to load the worker inline")

### 2c. Other runtime asset fetches

| Asset | Purpose | If absent |
|---|---|---|
| `standardFontDataUrl` | Metrics/glyph data for the 14 PDF standard fonts (Helvetica, Times, etc.) when a PDF references one *without* embedding an actual font program — common for PDFs exported straight from Word/Excel/LibreOffice using non-embedded fonts | Documented as a graceful/silent fallback: the `useWorkerFetch` condition in `api.js` requires `cMapUrl && cMapPacked && standardFontDataUrl && wasmUrl` all to be truthy and fetchable; if any is missing it just evaluates to `false` and pdf.js falls back to its `BinaryDataFactory` path. No thrown error was found tied to this specific option alone — expect **degraded typography (wrong/substitute glyph shapes for non-embedded standard fonts)**, not a crash. This matters for **generic business PDFs** (invoices, exported reports) that lean on standard fonts. |
| `cMapUrl` (+ `cMapPacked`) | Character maps for composite/CJK fonts | Same silent-fallback path as above. Matters specifically for **CJK-language business documents**; without it, CJK glyphs are reported elsewhere in the ecosystem to render as blanks/boxes rather than crashing the page. |
| `wasmUrl` | As of the 2025-era pdf.js releases, **OpenJPEG (JPX/JPEG2000 images)** and, more importantly for a "business/scanned PDF" tool, **JBIG2 decoding was moved to a WASM build of PDFium's decoder** (confirmed via pdf.js PR history: "PDFium JBig2 decoder compiled into wasm" #20546, plus a follow-up "fix for wasm url issues for the jbig2 decoder"). Documented failure mode without it: a **thrown `JpxError: OpenJPEG failed to initialize`** / *"Ensure that the `wasmUrl` API parameter is provided"* (mozilla/pdf.js discussion #20585, issue #19336). A pure-JS OpenJPEG fallback was added for the JPX case (PR #19525) for when WASM itself is unsupported, but it still requires `wasmUrl` to be set to find it. **This is the sharpest specific risk for this product**: JBIG2 is a very common encoding for bilevel scanned/faxed business documents, and a missing/misconfigured `wasmUrl` throws rather than degrading — a scanned-PDF page hitting this without a catch around the per-page render call would blow up that page's thumbnail generation (should be caught per-page, but confirms wasm assets can't just be skipped for "scanned business PDFs" the way font/cmap assets can). |

`pdfjs-dist@6.2.108`'s package contents (verified via unpkg's file browser) confirm all three exist as real, sizeable binary payloads that would need base64/data-URI embedding to stay offline:
- `wasm/` ≈ **1.55 MB**
- `cmaps/` ≈ **1.17 MB**
- `standard_fonts/` ≈ **780 KB**

### 2d. Bundled size of library + worker

From unpkg's directory listing of `pdfjs-dist@6.2.108/build/`:

| File | Size |
|---|---|
| `pdf.min.mjs` (main/display API, minified) | 455 KB |
| `pdf.mjs` (unminified) | 854 KB |
| `pdf.worker.min.mjs` (worker, minified) | **1.26 MB** |
| `pdf.worker.mjs` (unminified) | 2.22 MB |
| `pdf.sandbox.min.mjs` (only needed for interactive PDF JS forms — not needed here) | 66.7 KB |

Both the display build and the worker build are **ESM-only** in this version (`.mjs`; no classic `.js`/UMD build is shipped in `build/` any more — a `legacy/` directory exists for older-JS-feature environments but is even larger, 16.2 MB unpacked, and is about syntax compatibility, not module format). This confirms the worker **must** be constructed with `{ type: 'module' }`, which is exactly the Blob-URL-supporting mode discussed in 2b.

**Minimum realistic inline cost for thumbnails-only (no cmaps/fonts/wasm embedded): ~455 KB (main lib, subject to esbuild's own minification when bundled into the IIFE) + ~1.26–1.4 MB (worker source embedded as an escaped string) ≈ 1.7–1.9 MB added**, before any correctness work for CJK text or JBIG2/JPX scanned images.

### 2e. `isEvalSupported`

Needed as a deliberate `false`, for security, not correctness. Default `true` lets pdf.js `eval()` strings for a font-glyph-generation performance optimization; a documented CVE (GHSA-87hq-q4gp-9wr4) shows this is exploitable via a malicious PDF to run arbitrary JS in the hosting page's context — serious given this product opens arbitrary user-supplied PDFs. Setting it `false` is pdf.js's own documented mitigation. I could not find an official doc line stating the precise cost of disabling it, but the consistent characterization across the ecosystem (docstring intent: "primarily used to improve performance of font rendering") is that turning it off makes glyph-path generation for certain font types slower, not incorrect — no report found of `isEvalSupported: false` breaking rendering output. **Recommendation: set `false`; treat any residual perf cost as acceptable for a tool that must be safe to open other people's PDFs.**

---

## 3. Alternatives

### 3a. Lighter no-worker, no-fetch canvas renderer?

**Not really — nothing found that avoids the same tradeoffs.** Searched current (2025–2026) alternatives:
- `unpdf` — explicitly built for edge runtimes (Cloudflare Workers/Vercel Edge); bundles a trimmed pdf.js **without canvas rendering** at all. Not usable for thumbnails.
- `mupdf.js` / `mupdf` (Artifex) — WASM-based, browser + Node. Same category of problem as pdf.js's wasm assets, and MuPDF's WASM payload is reported to be multi-megabyte; would need the same "inline the wasm as a data URI, no runtime fetch" treatment, likely at a worse size than pdf.js's optional wasm assets.
- `@embedpdf/pdfium`, `pdfium.js` — PDFium compiled to WASM. Same shape of problem, generally larger.
- Everything React-ecosystem (`react-pdf`, etc.) wraps pdf.js — doesn't sidestep the worker/wasm question, just adds a UI layer on top of it.

**Conclusion: pdf.js, warts and all, is still the least-risky option if thumbnails are required.** There is no meaningfully lighter, no-worker, no-fetch, canvas-capable PDF renderer available.

### 3b. Could thumbnails be dropped or replaced?

Technically straightforward alternatives that avoid pdf.js entirely:
- Show page **count + per-page dimensions** (readable directly from the PDF's `/MediaBox` via a few dozen lines of manual PDF parsing, or via `pdf-lib`'s already-loaded `PDFDocument` — `page.getSize()` — zero extra dependency).
- Render only a generic placeholder icon per page with its index/number, no visual content.
- Render **only the first page** of each *file* (not each page) as a representative thumbnail, if the point is mainly "which file is this," not "what does each page look like."

**Opinion on product acceptability:** for a tool whose job is literally *merging and deleting pages*, the actual page content is usually the reason a page gets deleted (duplicate scan, blank page, wrong attachment) — an index number and dimensions don't let a user distinguish "page 4" from "page 7" when they look at the file. A dimensions-only or first-page-only fallback is a materially worse product for the stated use case, not a neutral simplification. It is an acceptable **fallback tier** (e.g., "thumbnail unavailable" placeholder for a specific page that fails to decode, such as a JBIG2 page with no wasm loaded) but not an acceptable **replacement** for per-page thumbnails as the primary feature.

---

## 4. Total budget

Baseline today (measured): **782,743 bytes ≈ 764 KiB** (`dist/check-pdf-tool.html`, jsPDF only).

| Scenario | Added JS/assets | Estimated new total |
|---|---|---|
| + `pdf-lib` only (merge/delete pages, no thumbnails) | ~350–430 KB minified | **~1.1–1.2 MB** |
| + `pdf-lib` + pdf.js thumbnails, **no cmaps/standard-fonts/wasm embedded** (degraded CJK text, degraded non-embedded-standard-font glyphs, JBIG2/JPX scanned pages fail per-page) | + ~455 KB (pdf.js display) + ~1.3 MB (worker string) | **~2.9–3.1 MB** |
| + full correctness (cmaps 1.17 MB + standard_fonts 780 KB + wasm subset, all base64-embedded at +~33% overhead each) | + roughly 2.5–4 MB more, depending on how much of `wasm/` is actually needed | **~5.5–7 MB+** |

**Flag:** none of these sizes are large enough to break outright as an email attachment (well under common 10–25 MB caps), so this is not a hard technical wall. But going from a 764 KB "instant" file to a multi-megabyte one is a real, qualitative regression for a tool whose selling point is being a trivial single-file double-click artifact — and the full-correctness tier requires genuinely new build-pipeline work (base64/data-URI embedding of binary assets, a Blob-URL-based fetch-stub, one you don't have today — today's `build.mjs` only string-inlines JS/CSS text, it doesn't have any binary-asset-embedding step). The thumbnails-only-degraded tier (~3 MB) is the realistic target if you proceed; it should be scoped and estimated as **new infrastructure**, not a drop-in library add.

---

## What I could not determine (explicit unknowns)

1. **The crux, unresolved by documentation search:** whether `new Worker(blobURL, {type:'module'})` actually instantiates and runs, without throwing, on a bare `file://`-origin page in current Chrome. Strong circumstantial evidence it should (MDN's documented blob-URL-inherits-creator-origin behavior; pdf.js's own reliance on the same Blob-URL-worker mechanism for its cross-origin case; module workers being baseline-supported since long before this project's `chrome110` esbuild target) — but I found no source that tests this exact combination explicitly. **Recommended first step of the actual implementation work: a 15-minute throwaway spike confirming this, before scoping the rest.**
2. Exact post-esbuild-minification size of `pdf-lib` and `pdfjs-dist`'s `pdf.min.mjs` *as re-minified by this project's own esbuild pipeline* (target `chrome110`, IIFE) — the numbers above are from Bundlephobia/unpkg's own published minified builds (typically Terser/Rollup), which may differ somewhat (better or worse) from what esbuild alone produces for the same source when re-bundled into this project's IIFE.
3. Whether the currently-shipped `pdf.worker.min.mjs` for 6.2.108 has *already* landed the PDFium-wasm JBIG2 decoder in the published package (the wasm-JBIG2 work was tracked via a PR number, not tied to a specific confirmed version boundary in what I could retrieve) — i.e., whether JBIG2 pages fail today on a wasmUrl-less setup with *this exact* version, or only in some later release. Treat "JBIG2 scanned pages need wasm" as a real, current-generation risk regardless of the exact version boundary.
4. Real-world frequency of non-embedded-standard-font PDFs and JBIG2-encoded scans specifically within this company's actual PDF corpus — this determines whether the degraded-fallback tier (~3 MB, skip cmaps/fonts/wasm) is good enough in practice, or whether the full-correctness tier is required. Not answerable from documentation; needs a sample of real files from this VPN's users.

Full report: `C:\Users\longtp\Documents\CCI\.superpowers\pdf-libs-feasibility.md`
