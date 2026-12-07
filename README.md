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

## Free hosting (Vercel alternative)

The repository includes a GitHub Pages workflow that builds the static app and publishes the `out` directory whenever `main` changes.

One-time repository setting: open **Settings → Pages** and choose **GitHub Actions** under Build and deployment. GitHub Pages is available for public repositories on GitHub Free. After that, pushes to `main` publish automatically.

Cloudflare Pages is also supported. Connect this GitHub repository and set the build command to `npm run build` and output directory to `out` (Next.js Static HTML Export preset).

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
