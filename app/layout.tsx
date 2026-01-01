import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "AI Calling Agent",
  description: "Simulated autonomous calling agent dashboard"
};

export default function RootLayout({
  children
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
