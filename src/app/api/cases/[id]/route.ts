import { NextResponse } from "next/server";
import { getCaseAttempts, getStoredCase } from "@/lib/server/cases";

export const dynamic = "force-dynamic";

export async function GET(_request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await context.params;
    const row = await getStoredCase(id);
    if (!row) return NextResponse.json({ error: "Caso no encontrado." }, { status: 404 });
    const attempts = await getCaseAttempts(id);
    return NextResponse.json({ case: row.payload, state: row.state, attempts });
  } catch (error) {
    console.error("Unable to retrieve case", error);
    return NextResponse.json({ error: "No se pudo recuperar el caso." }, { status: 500 });
  }
}
