import { NextResponse } from "next/server";
import type { SubTaskItem } from "@/lib/engine/types";

export async function POST(req: Request) {
  try {
    const body = (await req.json()) as {
      judul?: string;
      mataKuliah?: string;
      estimasiJamMaks?: number;
    };

    const judul = (body.judul || "Tugas kuliah").trim();
    const total = Math.max(2, Number(body.estimasiJamMaks || 4));

    await new Promise((r) => setTimeout(r, 380));

    const ts = Date.now();
    const subtugas: SubTaskItem[] =
      total <= 3
        ? [
            {
              id: `st-${ts}-1`,
              judul: `Riset bahan & kerangka ${judul}`,
              estimasiJamMin: 1,
              estimasiJamMaks: 1.5,
            },
            {
              id: `st-${ts}-2`,
              judul: `Penyusunan & finalisasi ${judul}`,
              estimasiJamMin: 1,
              estimasiJamMaks: 2,
            },
          ]
        : [
            {
              id: `st-${ts}-1`,
              judul: `Analisis kebutuhan & referensi`,
              estimasiJamMin: 1,
              estimasiJamMaks: 1.5,
            },
            {
              id: `st-${ts}-2`,
              judul: `Pengerjaan inti ${judul}`,
              estimasiJamMin: 1.5,
              estimasiJamMaks: 2.5,
            },
            {
              id: `st-${ts}-3`,
              judul: `Revisi, cek format & pengumpulan`,
              estimasiJamMin: 0.5,
              estimasiJamMaks: 1,
            },
          ];

    return NextResponse.json({
      subtugas,
      catatan: "Estimasi berupa rentang perkiraan dan dapat kamu ubah sebelum ditempatkan ke slot kosong.",
    });
  } catch {
    return NextResponse.json(
      { error: "Gagal memecah tugas. Kamu tetap bisa menjadwalkan manual." },
      { status: 500 }
    );
  }
}
