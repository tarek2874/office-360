# Office 360

A free, local-first office suite inspired by the workflow of desktop office apps. This is an independent product and does not use WPS branding, assets, or proprietary code.

## Current build (0.2)

- Workspace with tabs, recent files, search, rename, star and delete
- Local-first IndexedDB file storage (works offline after the app shell is cached)
- Writer: rich-text editing, headings, lists, tables, image URL insertion, HTML export and basic DOCX export
- Spreadsheet: editable grid, basic SUM/AVERAGE/MIN/MAX/COUNT formulas, XLSX import/export
- Presentations: slide list, add/remove/reorder, editable slide title/body, PPTX export
- PDF: browser preview, merge PDFs, rotate pages, add footer stamp, optimize/re-save, print and download
- Import TXT, Markdown, HTML, DOCX, XLSX, XLS, CSV, PPTX (preview placeholder) and PDF
- Installable PWA shell for Windows, iPad and iPhone browsers

## Run

```bash
npm install
npm run dev
```

## Cloudflare Pages (Vercel alternative)

This repository is configured for Next.js static export. In Cloudflare Pages, connect this GitHub repository and use:

- Production branch: `main`
- Framework preset: `Next.js (Static HTML Export)`
- Build command: `npm run build`
- Build output directory: `out`

Cloud sync and server-backed collaboration are not included in this static build. Files currently stay in the local browser's IndexedDB. Full Office-format fidelity, advanced formulas, PowerPoint animations, OCR, PDF page rearrangement and native desktop/mobile packages remain future milestones.

## Roadmap

1. Improve Writer DOCX fidelity and page layout
2. Spreadsheet formula engine, charts, multiple sheets and XLSX styling
3. Presentation themes, images, shapes and slide notes
4. PDF page thumbnails, page extraction/reorder, annotation and form filling
5. Optional account/cloud sync with conflict-safe synchronization
6. Windows installer and native iOS/iPadOS distribution

## Privacy and compatibility

This project is not affiliated with Kingsoft/WPS. File processing runs in the browser where possible. Avoid uploading confidential files to third-party services; the current application does not send documents to a cloud backend.
