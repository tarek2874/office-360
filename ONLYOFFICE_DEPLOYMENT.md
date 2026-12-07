# Office 360 — full office-engine deployment

## Why this is a separate service

The GitHub Pages site is a static PWA. It cannot run a document conversion/editing server or receive Office editor save callbacks. The supported path to high-fidelity DOCX/XLSX/PPTX/PDF editing is to run an office document server and connect it to an authenticated file-storage/API layer.

This deployment bundle provisions the **ONLYOFFICE Docs Community Edition** document server behind Caddy HTTPS. It is an open-source office engine, not WPS Office itself, and format fidelity still varies by feature. Community Edition is AGPLv3; review the license and network-use obligations before operating it.

## Server requirements

Use a public Linux x86-64 or ARM64 server with Docker Compose, a public DNS name, inbound TCP 80/443, at least 4 GB RAM, 40 GB disk, and swap. More CPU/RAM is recommended for multiple simultaneous editors. A domain name must point to the server. These are based on the official Community Edition deployment requirements.

## Deploy

1. Point a DNS record such as `docs.yourdomain.com` to the server's public IP.
2. Copy this folder to the server.
3. Copy `.env.example` to `.env`; set the real domain, contact email, and a unique random JWT secret. Never commit the real `.env`.
4. Start it:

   ```bash
   docker compose up -d
   docker compose logs -f onlyoffice
   ```

5. Verify `https://docs.yourdomain.com/healthcheck` returns `true`.
6. Keep Docker volumes backed up. Upgrade the image deliberately rather than blindly pulling latest in production.

## Security

- Keep the JWT secret private and configure the same secret in the integration backend.
- Do not expose the Document Server directly without HTTPS and JWT.
- The Document Server must be able to download document URLs and post save callbacks to the integration backend.
- The integration backend must authenticate users, issue short-lived document URLs, verify callback JWTs, validate ownership and persist the returned file. Do not use browser-only credentials or public write buckets.
- Do not put Supabase service-role keys or the Document Server JWT in the public GitHub Pages build.

## Integration status

This bundle deploys the editing engine only. It does **not** automatically connect it to Office 360's current IndexedDB/Supabase document model. That requires a server-side document broker, upload/download endpoints, callback handling, JWT signing/verification, and editor configuration per file. The current GitHub Pages build cannot host those endpoints. A live server and a secure backend must be provisioned before the Office 360 app can hand files to the engine and save edited versions back.

## Official references

- ONLYOFFICE Docker install: https://helpcenter.onlyoffice.com/docs/installation/community/docker/install
- Docker Compose: https://helpcenter.onlyoffice.com/docs/installation/community/docker/installing/compose
- System requirements: https://helpcenter.onlyoffice.com/docs/installation/community/docker/sys-reqs
- Source and feature overview: https://github.com/ONLYOFFICE/DocumentServer
