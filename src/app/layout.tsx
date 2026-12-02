import type { Metadata, Viewport } from "next";
import { IBM_Plex_Mono, Inter } from "next/font/google";
import "./globals.css";

const inter = Inter({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--font-inter",
  display: "swap",
});

const plexMono = IBM_Plex_Mono({
  subsets: ["latin"],
  weight: ["400", "500"],
  variable: "--font-mono",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Penjadwal Cerdas Mahasiswa",
  description:
    "Simulasi beban mingguan, deteksi bentrok tiga tingkat, dan kartu keputusan berbasis aturan untuk mahasiswa.",
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "Penjadwal",
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#F7F6F3",
  viewportFit: "cover",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="id" className={`${inter.variable} ${plexMono.variable}`}>
      <body className="antialiased selection:bg-[#E4ECFA] selection:text-[#16347A]">
        {children}
      </body>
    </html>
  );
}
