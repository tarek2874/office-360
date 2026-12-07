# Office 360

Office 360 is an independent, offline-first office workspace. It is not affiliated with WPS or Microsoft Office and does not reproduce proprietary WPS code.

## Product direction

Office 360 is designed to work without an Office 360 server. Editing, autosave and recovery happen on the device. Google Drive and Microsoft OneDrive are intended to act as optional cloud file storage providers: users can open/download files from cloud storage, edit locally while offline, and upload/sync changes when connected. Cloud providers store files; they do not run the editors.

## Current application

- **Workspace:** local IndexedDB storage, recent/starred files, tabs, import/export and backup/restore.
- **Cloud files:** open and save through the operating system file picker; users can choose Google Drive or OneDrive locations exposed by their device. Direct in-app OAuth browsing and background sync are not implemented yet.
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

## Hosting and storage

The app is a static PWA and can be hosted on GitHub Pages or Cloudflare Pages. No Office 360 editing server is required. Local editing must remain available without network access. Drive/OneDrive integration should use their official user-authorized APIs and OAuth; never embed client secrets or service-role credentials in the public app. Cloud sync must preserve local edits, handle offline queues and surface conflicts rather than silently overwriting files.

## Compatibility status

Office 360 is **not yet a full WPS Office replacement**. DOCX, XLSX and PPTX support is implemented through browser-side libraries and is not lossless for every advanced feature. The current spreadsheet chart feature is an in-app preview and pivot summaries are generated as worksheet data; this does not yet provide Excel-native chart objects or the complete Excel PivotTable engine.

Remaining major compatibility work includes advanced Word page/section layout and tracked changes; Excel-grade formula coverage, chart objects, pivot tables, filters and conditional formatting; PowerPoint master/layout fidelity, media, shapes, animations and transitions; and advanced PDF text editing, OCR, redaction and certificate-backed signatures. Native Windows and iOS packages are also separate work from the installable PWA.

Drive and OneDrive file-provider integrations are a separate implementation task; do not describe them as complete until OAuth, file browsing, upload/download, offline reconciliation and conflict handling have been tested.

The goal is practical file interoperability, but imported/exported files must be tested against representative Microsoft Office and WPS documents before claiming full compatibility.
