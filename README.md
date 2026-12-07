# Office 360

Office 360 is an independent, browser-based office workspace. It is not affiliated with WPS or Microsoft Office. It uses open-source libraries and browser APIs; it does not reproduce proprietary WPS code.

## Current application

- **Workspace:** local IndexedDB storage, recent/starred files, tabs, import/export and backup/restore.
- **Cloud:** optional Supabase account sync with private document records, PDF object storage, revision checks and conflict copies. Cloud sync requires signing in on each device.
- **Writer:** rich-text editing, headings, lists, tables, images, links, formatting, find/replace, print and basic DOCX import/export.
- **Spreadsheets:** multiple worksheets, cell formatting, common formulas, XLSX/CSV import/export, chart previews and generated pivot summaries.
- **Presentations:** editable slide text, themes, images, speaker notes, slide duplication/reordering and PPTX export.
- **PDF:** browser PDF workflow with page operations, merging, extraction, rotation, stamps, form filling, signatures and print/download tools.
- **PWA:** installable browser app for supported desktop and mobile devices; offline app shell and local document editing.

## Development

```bash
npm install
npm run dev
npm run lint
npm run build
```

## Hosting

The repository includes a GitHub Pages workflow that builds the static app into `out`. Cloudflare Pages can also host the static export. Supabase is used only for optional account/cloud features; never put a service-role key in browser code.

## Compatibility status

Office 360 is **not yet a full WPS Office replacement**. DOCX, XLSX and PPTX support is implemented through browser-side libraries and is not lossless for every advanced feature. The current spreadsheet chart feature is an in-app preview and pivot summaries are generated as worksheet data; this does not yet provide Excel-native chart objects or the complete Excel PivotTable engine.

Remaining major compatibility work includes advanced Word page/section layout and tracked changes; Excel-grade formula coverage, chart objects, pivot tables, filters and conditional formatting; PowerPoint master/layout fidelity, media, shapes, animations and transitions; and advanced PDF text editing, OCR, redaction and certificate-backed signatures. Native Windows and iOS packages are also separate work from the installable PWA.

The goal is practical file interoperability, but imported/exported files must be tested against representative Microsoft Office and WPS documents before claiming full compatibility.

## High-fidelity office engine deployment

A self-hosted ONLYOFFICE Docs Community Edition Docker/Caddy deployment bundle is provided in [`ops/onlyoffice`](ops/onlyoffice), with setup and security notes in [`ONLYOFFICE_DEPLOYMENT.md`](ONLYOFFICE_DEPLOYMENT.md). This provisions the document server only; a secure server-side broker and callback integration are still required before the GitHub Pages app can open and save files through it. Do not enter a public JWT secret in the frontend.
