import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "TriageGuard AI",
  description: "Continuous, Safety-Aware Emergency Prioritization demo"
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
