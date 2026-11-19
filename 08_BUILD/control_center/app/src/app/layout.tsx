import type { Metadata } from "next";
import type { ReactNode } from "react";

export const metadata: Metadata = {
  title: "MASTER Control Center",
  description: "Private operator workspace",
  robots: { index: false, follow: false, noarchive: true }
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return <html lang="nl"><body style={{ margin: 0, background: "#10151d", color: "#edf2f7", fontFamily: "system-ui, sans-serif" }}>{children}</body></html>;
}
