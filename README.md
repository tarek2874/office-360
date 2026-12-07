# Office 360

A free, cross-device office workspace. This repository starts with a responsive web/PWA foundation that can be used on Windows, iPad, and iPhone.

## Current milestone (0.1)

- Responsive workspace and file manager
- Create and manage local documents
- Rich-text editing basics (headings, bold, italic, lists, alignment)
- Automatic browser-local saving
- Import TXT, HTML, Markdown, and CSV as text documents
- Export documents as HTML
- Installable PWA manifest and basic service-worker shell caching

## Important status

This is an early foundation, not yet a complete WPS Office replacement. Spreadsheet editing, presentation editing, PDF tools, robust DOCX/XLSX/PPTX import/export, cloud synchronization, and native Windows/iOS packages remain future milestones. The current local save uses browser storage and is limited to this browser/device profile.

## Run locally

```bash
npm install
npm run dev
```

Open http://localhost:3000.

## Roadmap

1. Harden local storage with IndexedDB and file recovery
2. Writer: DOCX import/export, page layout, tables, images, headers and footers
3. Spreadsheet: workbook grid, formulas, charts, XLSX import/export
4. Presentation: slide editor, themes, transitions, PPTX import/export
5. PDF: viewer, annotation, merge/split, export
6. Sync: account system, encrypted transport, conflict handling and cloud backup
7. Native packaging: Tauri for Windows and React Native/iOS integration

## Architecture principles

- Local-first: never require an internet connection to edit a local document
- Autosave before sync
- Conflict detection instead of silent overwrite
- Shared TypeScript domain logic across platforms
- No paid feature gate; keep the product free
