import { NextResponse } from "next/server";
import { extractEventsFromIndonesianText } from "@/lib/ai/nlp";
import { DEMO_WEEK_DATES } from "@/lib/demo/personas";

export async function POST(req: Request) {
  try {
    const body = (await req.json()) as {
      teks?: string;
      weekDates?: string[];
    };

    if (!body.teks || typeof body.teks !== "string" || body.teks.trim().length < 3) {
      return NextResponse.json(
        { error: "Teks kegiatan terlalu pendek untuk diekstrak." },
        { status: 400 }
      );
    }

    // Small realistic latency to show the "AI sedang menyusun..." micro-interaction cleanly
    await new Promise((r) => setTimeout(r, 420));

    const result = extractEventsFromIndonesianText(
      body.teks,
      Array.isArray(body.weekDates) && body.weekDates.length === 7
        ? body.weekDates
        : DEMO_WEEK_DATES
    );

    return NextResponse.json(result);
  } catch {
    return NextResponse.json(
      { error: "Gagal memproses ekstraksi kegiatan. Silakan isi manual." },
      { status: 500 }
    );
  }
}
