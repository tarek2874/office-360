import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Office 360 — Your workspace",
  description: "A free, personal office workspace for documents, spreadsheets, presentations and PDFs.",
  applicationName: "Office 360",
  appleWebApp: { capable: true, statusBarStyle: "default", title: "Office 360" },
  manifest: process.env.GITHUB_PAGES === "true" ? "/office-360/manifest.json" : "/manifest.json",
};
export const viewport: Viewport = { themeColor: "#101827", width: "device-width", initialScale: 1, maximumScale: 1 };

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en"><body>{children}</body></html>;
}
