import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "BioLedger — FinOps for Nutrition",
  description: "Local-only nutrition baseline and planning.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="dark">
      <body className="min-h-screen bg-background antialiased">
        <main className="mx-auto min-h-screen max-w-3xl px-4 py-6 sm:px-6 sm:py-8">
          {children}
        </main>
      </body>
    </html>
  );
}
