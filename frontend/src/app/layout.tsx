import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: {
    default: "CRM Simple · Project Monitoring",
    template: "%s · CRM Simple",
  },
  description:
    "Pantau proyek dari penawaran deal sampai serah terima pemasangan.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="id">
      <body>{children}</body>
    </html>
  );
}
