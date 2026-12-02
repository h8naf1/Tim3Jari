import { NextResponse } from "next/server";
import { DEMO_WEEK_DATES } from "@/lib/demo/personas";
import type { KrsExtractedRow } from "@/lib/engine/types";

export async function POST(req: Request) {
  try {
    const body = (await req.json()) as {
      namaBerkas?: string;
      weekDates?: string[];
    };
    const dates =
      Array.isArray(body.weekDates) && body.weekDates.length === 7
        ? body.weekDates
        : DEMO_WEEK_DATES;

    await new Promise((r) => setTimeout(r, 520));

    const ts = Date.now();
    const rows: KrsExtractedRow[] = [
      {
        id: `krs-${ts}-1`,
        judul: "Sistem Operasi (KRS)",
        tanggal: dates[0], // Senin
        mulaiMenit: 630, // 10.30
        selesaiMenit: 750, // 12.30
        lokasi: "Gd. FTI R.301",
        keyakinan: 0.96,
        dipilih: true,
      },
      {
        id: `krs-${ts}-2`,
        judul: "Statistika Probabilitas (KRS)",
        tanggal: dates[2], // Rabu
        mulaiMenit: 780, // 13.00
        selesaiMenit: 900, // 15.00
        lokasi: "Gd. FTI R.205",
        keyakinan: 0.93,
        dipilih: true,
      },
      {
        id: `krs-${ts}-3`,
        judul: "Praktikum Pemrograman Mobile (KRS)",
        tanggal: dates[4], // Jumat
        mulaiMenit: 960, // 16.00
        selesaiMenit: 1080, // 18.00
        lokasi: "Lab Mobile Lt.3",
        keyakinan: 0.81,
        dipilih: true,
      },
    ];

    return NextResponse.json({
      berkas: body.namaBerkas || "screenshot-krs-semester.png",
      baris: rows,
    });
  } catch {
    return NextResponse.json(
      { error: "Gagal membaca tangkapan layar KRS. Silakan coba lagi atau impor .ics." },
      { status: 500 }
    );
  }
}
