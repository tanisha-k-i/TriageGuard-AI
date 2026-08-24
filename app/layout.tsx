import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "TriageGuard AI",
  description: "Continuous, safety-aware emergency prioritization prototype"
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
