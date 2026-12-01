import type { Metadata, Viewport } from "next";
import { Inter, Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";

const plusJakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["700", "800"],
  variable: "--font-jakarta",
  display: "swap",
});

const inter = Inter({
  subsets: ["latin"],
  weight: ["400", "600", "700"],
  variable: "--font-inter",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Penjadwal Cerdas Mahasiswa",
  description:
    "Simulasi jadwal, peringatan bentrok 3 level, skor beban harian, dan kartu keputusan berbasis aturan untuk mahasiswa.",
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "Penjadwal",
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#F6F7F9",
  viewportFit: "cover",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="id" className={`${plusJakarta.variable} ${inter.variable}`}>
      <body className="antialiased selection:bg-[#DEE8FD] selection:text-[#0F2A6B]">
        {children}
      </body>
    </html>
  );
}
