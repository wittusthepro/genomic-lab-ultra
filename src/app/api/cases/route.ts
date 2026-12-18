import { NextRequest, NextResponse } from "next/server";
import { createStoredCase, ensureDemoCase, getLatestCase, listCaseSummaries } from "@/lib/server/cases";
import { CATEGORIES } from "@/lib/genetics/diseases";
import type { CategoryId } from "@/lib/genetics/types";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  try {
    const params = request.nextUrl.searchParams;
    if (params.get("summaries")) return NextResponse.json({ cases: await listCaseSummaries() });
    if (params.get("latest")) {
      const row = await getLatestCase();
      return NextResponse.json(row ? { case: row.payload, state: row.state } : { case: null, state: null });
    }
    const row = await ensureDemoCase();
    return NextResponse.json({ case: row.payload, state: row.state });
  } catch (error) {
    console.error("Unable to load case", error);
    return NextResponse.json({ error: "No se pudo acceder al archivo de casos." }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json() as { demo?: boolean; diseaseId?: string; category?: CategoryId; seed?: string };
    if (body.category && !CATEGORIES.some((category) => category.id === body.category)) {
      return NextResponse.json({ error: "Categoría genética no válida." }, { status: 400 });
    }
    const row = await createStoredCase(body);
    return NextResponse.json({ case: row.payload, state: row.state }, { status: 201 });
  } catch (error) {
    console.error("Unable to create case", error);
    return NextResponse.json({ error: "El motor no pudo generar el caso. Revisa el filtro e inténtalo de nuevo." }, { status: 500 });
  }
}
