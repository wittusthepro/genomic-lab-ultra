import { NextResponse } from "next/server";
import { DISEASE_MAP } from "@/lib/genetics/diseases";
import { uninformativeResult } from "@/lib/genetics/engine";
import { getStoredCase, recordAttempt, saveCaseState } from "@/lib/server/cases";
import { TESTS } from "@/lib/genetics/types";
import type { CaseState, ClinicalCase, RiskBasis, TestId } from "@/lib/genetics/types";

export const dynamic = "force-dynamic";

type ActionBody = {
  action?: string;
  station?: number;
  selected?: string[];
  pattern?: string;
  test?: TestId;
  diagnosis?: string;
  mechanism?: string;
  risk?: number;
  method?: RiskBasis;
};

function unlock(state: CaseState, station: number) {
  if (!state.completedStations.includes(station)) {
    state.completedStations.push(station);
    state.completedStations.sort();
    state.xp += [0, 100, 140, 170, 200, 260][station] ?? 100;
  }
  state.unlockedStation = Math.max(state.unlockedStation, Math.min(5, station + 1));
  state.currentStation = Math.min(5, station + 1);
}

function automaticHint(caseData: ClinicalCase, state: CaseState, station: number) {
  const key = String(station);
  const used = state.revealedHints[key]?.length ?? 0;
  const hints = caseData.hints[key] ?? [];
  if (used >= hints.length) return;
  state.revealedHints[key] = [...(state.revealedHints[key] ?? []), hints[used] as string];
  state.hintsUsed[key] = used + 1;
}

export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await context.params;
    const row = await getStoredCase(id);
    if (!row) return NextResponse.json({ error: "Caso no encontrado." }, { status: 404 });
    const body = await request.json() as ActionBody;
    const caseData = row.payload;
    const disease = DISEASE_MAP[caseData.diseaseId];
    if (!disease) return NextResponse.json({ error: "La entidad clínica ya no está disponible." }, { status: 409 });
    const state = structuredClone(row.state);
    const action = body.action;
    const requiredUnlock: Record<string, number> = { pattern: 2, "order-test": 3, diagnosis: 4, risk: 5 };
    if (action && requiredUnlock[action] && state.unlockedStation < requiredUnlock[action]) {
      return NextResponse.json({ error: "La estación solicitada todavía está bloqueada. Completa la evidencia previa." }, { status: 409 });
    }
    if (state.completedAt && ["findings", "pattern", "order-test", "diagnosis", "risk"].includes(action ?? "")) {
      return NextResponse.json({ error: "Este caso ya está cerrado. Puedes revisarlo o generar una nueva práctica." }, { status: 409 });
    }
    let correct = false;
    let attemptStation = state.currentStation;
    let attemptKind = action ?? "unknown";
    let attemptPayload: unknown = body;
    let shouldRecord = true;

    if (action === "navigate") {
      const station = Number(body.station);
      if (!Number.isInteger(station) || station < 1 || station > state.unlockedStation) {
        return NextResponse.json({ error: "Esa estación todavía está bloqueada." }, { status: 400 });
      }
      state.currentStation = station;
      state.feedback = undefined;
      shouldRecord = false;
    } else if (action === "hint") {
      const station = Math.max(1, Math.min(5, Number(body.station ?? state.currentStation)));
      if (station > state.unlockedStation) return NextResponse.json({ error: "No puedes solicitar pistas de una estación bloqueada." }, { status: 409 });
      if (state.completedAt) return NextResponse.json({ error: "El caso ya está resuelto; la infografía y las respuestas están disponibles." }, { status: 409 });
      const key = String(station);
      const used = state.revealedHints[key]?.length ?? 0;
      if (used < (caseData.hints[key]?.length ?? 0)) {
        automaticHint(caseData, state, station);
        state.score = Math.max(0, state.score - 25);
        state.feedback = { type: "info", title: "Mentor socrático", message: `Pista ${used + 1} de 3 desbloqueada. Reflexiona antes de volver a responder.` };
      } else {
        state.feedback = { type: "info", title: "Mentor socrático", message: "Ya has desbloqueado las tres pistas. Integra fenotipo, patrón y molecular antes de repetir." };
      }
      attemptStation = station;
      attemptKind = "hint";
      correct = false;
      attemptPayload = { station, hint: used + 1 };
    } else if (action === "findings") {
      attemptStation = 1;
      const selected = body.selected ?? [];
      state.findingsSelected = selected;
      const required = caseData.findingsOptions.filter((item) => item.key).map((item) => item.id);
      const selectedKey = caseData.findingsOptions.filter((item) => selected.includes(item.id) && item.key).length;
      const noise = caseData.findingsOptions.filter((item) => selected.includes(item.id) && !item.key).length;
      correct = required.every((id) => selected.includes(id)) && noise === 0;
      if (correct) {
        unlock(state, 1);
        state.feedback = { type: "success", title: "Fenotipo estructurado", message: `Has separado ${selectedKey} hallazgos coherentes de los distractores. La sala de genealogía está disponible.` };
      } else {
        state.score = Math.max(0, state.score - 35);
        automaticHint(caseData, state, 1);
        state.feedback = { type: "error", title: "Síndrome aún no delimitado", message: noise > 0 ? `Incluiste ${noise} hallazgo(s) que no pertenecen al cuadro y faltan ${required.length - selectedKey} datos clave. Revisa coherencia fisiopatológica.` : `Has identificado ${selectedKey}/${required.length} hallazgos clave. Vuelve a leer exploración e historia sin buscar todavía una etiqueta diagnóstica.` };
      }
    } else if (action === "pattern") {
      attemptStation = 2;
      state.patternAttempts += 1;
      correct = body.pattern === caseData.correctPattern;
      if (correct) {
        unlock(state, 2);
        state.feedback = { type: "success", title: "Patrón de segregación válido", message: "Tu lectura integra transmisión, sexo y penetrancia. Ya puedes diseñar la estrategia molecular." };
      } else {
        state.score = Math.max(0, state.score - 45);
        automaticHint(caseData, state, 2);
        state.feedback = { type: "error", title: "El árbol contradice esa hipótesis", message: "No cuentes únicamente símbolos rellenos: sigue quién transmite, qué generación salta y si un portador sano cambia la interpretación." };
      }
    } else if (action === "order-test") {
      attemptStation = 3;
      const test = body.test;
      if (!test || !TESTS.some((item) => item.id === test)) return NextResponse.json({ error: "Prueba no válida." }, { status: 400 });
      if (state.orderedTests.some((item) => item.test === test)) {
        state.feedback = { type: "info", title: "Prueba ya disponible", message: "Abre su informe en el historial molecular antes de solicitar otra." };
        shouldRecord = false;
      } else {
        correct = disease.keyTests.includes(test);
        const base = correct ? caseData.molecular : uninformativeResult(test, disease);
        const result = correct ? { ...base, test, title: `${TESTS.find((item) => item.id === test)?.name} · informe molecular` } : base;
        if (correct && caseData.category === "imprinting") {
          if (test === "methylation") {
            result.finding = `Patrón de metilación anormal compatible con ${disease.name}. Esta prueba detecta la alteración de impronta, pero no distingue por sí sola deleción, UPD ni defecto del centro de impronta.`;
            result.metricLabel = "Metilación de la región crítica";
            result.metricValue = "Patrón anormal · mecanismo pendiente";
          } else if (test === "upd-microsatellites") {
            result.finding = disease.labFinding;
            result.metricLabel = "Origen parental por STR";
            result.metricValue = "Disomía uniparental demostrada";
          } else if (test === "mlpa") {
            result.finding = "Dosis de la región crítica conservada: no se detecta deleción. Este resultado hace plausible UPD o defecto epigenético, pero no demuestra el origen parental.";
            result.metricLabel = "Dosificación";
            result.metricValue = "2 copias · sin deleción";
          }
        }
        state.orderedTests.push({ test, result, orderedAt: new Date().toISOString() });
        if (correct) {
          const requiredTests = caseData.requiredTests ?? [];
          const pendingRequired = requiredTests.filter((requiredTest) => requiredTest !== test && !state.orderedTests.some((ordered) => ordered.test === requiredTest && ordered.result.informative));
          if (pendingRequired.length === 0) {
            unlock(state, 3);
            state.currentStation = 3;
            state.feedback = { type: "success", title: "Resultado molecular informativo", message: requiredTests.length ? "Metilación y origen parental ya están integrados: el mecanismo de UPD queda demostrado, no solo sospechado." : "La prueba tiene resolución suficiente para el mecanismo. Examina FASTA, codones y gel antes de avanzar a integración." };
          } else {
            state.currentStation = 3;
            state.feedback = { type: "info", title: "Resultado parcial: completa el algoritmo", message: `La prueba es útil, pero todavía falta determinar ${pendingRequired.includes("upd-microsatellites") ? "el origen parental mediante microsatélites STR" : "el estado de metilación de la región crítica"}. No desbloquearemos integración con una inferencia incompleta.` };
          }
        } else {
          state.score = Math.max(0, state.score - 30);
          automaticHint(caseData, state, 3);
          state.feedback = { type: "error", title: "Prueba no resolutiva", message: "Un negativo con la técnica equivocada no excluye la hipótesis. Revisa qué tipo de lesión necesitas detectar; puedes solicitar otra prueba." };
        }
      }
    } else if (action === "diagnosis") {
      attemptStation = 4;
      state.diagnosisAttempts += 1;
      const diagnosisCorrect = body.diagnosis === disease.name;
      const mechanismCorrect = body.mechanism === caseData.correctMechanism;
      correct = diagnosisCorrect && mechanismCorrect;
      if (correct) {
        state.diagnosisCorrect = true;
        unlock(state, 4);
        state.feedback = { type: "success", title: "Integración diagnóstica completa", message: "Diagnóstico y mecanismo son concordantes con las tres capas de evidencia. La consulta de riesgo está abierta." };
      } else {
        state.score = Math.max(0, state.score - 60);
        automaticHint(caseData, state, 4);
        state.feedback = { type: "error", title: diagnosisCorrect ? "El nombre es correcto, el mecanismo no" : mechanismCorrect ? "El mecanismo encaja, la entidad no" : "Integración incongruente", message: diagnosisCorrect ? "No basta con nombrar la enfermedad: selecciona la cascada molecular que explica sus signos y su pedigrí." : "Compara la opción con el hallazgo molecular y con al menos dos signos; evita diagnósticos que solo comparten un síntoma." };
      }
    } else if (action === "risk") {
      attemptStation = 5;
      state.riskAttempts += 1;
      const riskCorrect = Number(body.risk) === caseData.counseling.risk;
      const methodCorrect = body.method === caseData.counseling.basis;
      correct = riskCorrect && methodCorrect;
      if (correct) {
        state.riskCorrect = true;
        unlock(state, 5);
        state.currentStation = 5;
        state.completedAt = new Date().toISOString();
        state.feedback = { type: "success", title: "Consejo genético verificado", message: "Riesgo y método son correctos. Caso resuelto: revisa la infografía, el cálculo y el informe exportable." };
      } else {
        state.score = Math.max(0, state.score - 50);
        automaticHint(caseData, state, 5);
        state.feedback = { type: "error", title: riskCorrect ? "La cifra es correcta, el método no" : "Recalcula el evento de riesgo", message: riskCorrect ? "El número debe sostenerse con el modelo apropiado. Revisa si el evento es mendeliano, empírico, de transmisión o bayesiano." : "Verifica si preguntan transmisión de variante o enfermedad, riesgo global o condicionado al sexo, y si cada embarazo es independiente." };
      }
    } else {
      return NextResponse.json({ error: "Acción no reconocida." }, { status: 400 });
    }

    const completed = Boolean(state.completedAt);
    if (shouldRecord) {
      await recordAttempt({ caseId: id, station: attemptStation, kind: attemptKind, correct, payload: attemptPayload, feedback: state.feedback?.message ?? "Acción registrada" });
    }
    const updated = await saveCaseState(id, state, state.score, completed);
    return NextResponse.json({ case: updated.payload, state: updated.state });
  } catch (error) {
    console.error("Case action failed", error);
    return NextResponse.json({ error: "No se pudo registrar la acción. Tu último estado guardado sigue intacto." }, { status: 500 });
  }
}
