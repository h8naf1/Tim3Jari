import { NextResponse } from "next/server";
import { buildGroundedAIExplanation } from "@/lib/ai/nlp";
import type { SimulationResult } from "@/lib/engine/types";

export async function POST(req: Request) {
  try {
    const body = (await req.json()) as {
      simulation?: SimulationResult;
    };

    if (!body.simulation) {
      return NextResponse.json(
        { error: "Hasil simulasi diperlukan." },
        { status: 400 }
      );
    }

    await new Promise((r) => setTimeout(r, 320));
    const output = buildGroundedAIExplanation(body.simulation, false);
    return NextResponse.json(output);
  } catch {
    return NextResponse.json(
      { error: "Penjelasan otomatis belum tersedia." },
      { status: 500 }
    );
  }
}
