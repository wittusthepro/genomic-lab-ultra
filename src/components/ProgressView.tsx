"use client";

import { useEffect, useMemo, useState } from "react";
import { Award, CheckCircle2, Clock3, Download, FlaskConical, LockKeyhole, Play, TrendingUp } from "lucide-react";
import { CATEGORIES, DISEASE_MAP } from "@/lib/genetics/diseases";
import type { CategoryId } from "@/lib/genetics/types";

type Summary = { id: string; seed: string; caseNumber: number; diseaseId: string; category: CategoryId; demo: boolean; status: string; score: number; createdAt: string; completedAt: string | null };

export function ProgressView({ onOpenCase, onNewCase }: { onOpenCase: (id: string) => void; onNewCase: () => void }) {
  const [cases, setCases] = useState<Summary[]>([]);
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    fetch("/api/cases?summaries=1").then((response) => response.json()).then((data: { cases?: Summary[] }) => setCases(data.cases ?? [])).finally(() => setLoading(false));
  }, []);
  const completed = cases.filter((item) => item.status === "completed");
  const average = completed.length ? Math.round(completed.reduce((sum, item) => sum + item.score, 0) / completed.length) : 0;
  const explored = new Set(cases.map((item) => item.category)).size;
  const categoryData = CATEGORIES.map((category) => {
    const own = cases.filter((item) => item.category === category.id);
    const done = own.filter((item) => item.status === "completed");
    return { ...category, total: own.length, done: done.length, average: done.length ? Math.round(done.reduce((sum, item) => sum + item.score, 0) / done.length) : 0 };
  });
  const achievements = useMemo(() => [
    { title: "Primera integración", text: "Resuelve las cinco estaciones de un caso.", unlocked: completed.length >= 1 },
    { title: "Razonamiento limpio", text: "Finaliza un caso con 850 puntos o más.", unlocked: completed.some((item) => item.score >= 850) },
    { title: "Explorador de la matriz", text: "Practica seis conceptos genéticos distintos.", unlocked: explored >= 6 },
    { title: "Residente genómico", text: "Completa cinco casos procedurales.", unlocked: completed.length >= 5 },
  ], [completed, explored]);
  const exportCsv = () => {
    const rows = [["caso", "semilla", "entidad", "categoria", "estado", "puntuacion", "fecha"], ...cases.map((item) => [String(item.caseNumber), item.seed, DISEASE_MAP[item.diseaseId]?.name ?? item.diseaseId, item.category, item.status, String(item.score), item.createdAt])];
    const csv = rows.map((row) => row.map((cell) => `"${cell.replaceAll('"', '""')}"`).join(",")).join("\n");
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv" })); const anchor = document.createElement("a"); anchor.href = url; anchor.download = "gen-omic-progreso.csv"; anchor.click(); URL.revokeObjectURL(url);
  };
  return (
    <div className="progress-view">
      <header className="view-hero progress-hero"><div><span className="eyebrow">Expediente del residente</span><h1>Tu razonamiento,<br /><em>medido por estaciones.</em></h1><p>El progreso procede de casos e intentos guardados, no de una demostración prefijada.</p></div><button className="secondary-button" onClick={exportCsv} disabled={!cases.length}><Download size={16} />Exportar historial CSV</button></header>
      <div className="progress-stat-grid"><div><span><CheckCircle2 size={18} />Casos resueltos</span><strong>{completed.length}</strong><small>de {cases.length} iniciados</small></div><div><span><TrendingUp size={18} />Puntuación media</span><strong>{average || "—"}</strong><small>sobre 1000 puntos</small></div><div><span><FlaskConical size={18} />Matriz explorada</span><strong>{explored}<i>/11</i></strong><small>conceptos practicados</small></div><div><span><Clock3 size={18} />En curso</span><strong>{cases.filter((item) => item.status === "active").length}</strong><small>estado guardado</small></div></div>
      <div className="progress-main-grid">
        <section className="mastery-panel"><div className="panel-heading"><div><span className="eyebrow">Dominio por módulo</span><h3>Mapa de competencias</h3></div><span className="tiny-label">CASOS COMPLETOS</span></div><div className="mastery-list">{categoryData.map((category) => <div key={category.id} className="mastery-row"><span className="mastery-index" style={{ color: category.color }}>{category.index}</span><div><strong>{category.shortName}</strong><div className="mastery-track"><i style={{ width: `${Math.min(100, category.done * 25)}%`, background: category.color }} /></div></div><span>{category.done ? `${category.average} pts` : category.total ? "En curso" : "Sin iniciar"}</span><b>{category.done}</b></div>)}</div></section>
        <section className="achievements-panel"><div className="panel-heading"><div><span className="eyebrow">Hitos</span><h3>Insignias clínicas</h3></div><Award size={21} /></div><div className="achievement-list">{achievements.map((achievement, index) => <div key={achievement.title} className={achievement.unlocked ? "unlocked" : "locked"}><span>{achievement.unlocked ? <Award size={20} /> : <LockKeyhole size={18} />}</span><div><strong>{achievement.title}</strong><p>{achievement.text}</p></div><small>0{index + 1}</small></div>)}</div></section>
      </div>
      <section className="case-history"><div className="panel-heading"><div><span className="eyebrow">Archivo persistente</span><h3>Casos recientes</h3></div><button className="text-button" onClick={onNewCase}>Nueva práctica</button></div>{loading ? <div className="history-loading">Consultando archivo PostgreSQL…</div> : cases.length ? <div className="history-list">{cases.slice(0, 12).map((item) => <button key={item.id} onClick={() => onOpenCase(item.id)}><span className="history-case-number">#{String(item.caseNumber).padStart(3, "0")}</span><span className="history-disease"><strong>{item.demo ? "Demostración clínica" : DISEASE_MAP[item.diseaseId]?.name ?? "Caso archivado"}</strong><small>{item.seed}</small></span><span className={`history-status ${item.status}`}>{item.status === "completed" ? "Resuelto" : "En curso"}</span><strong className="history-score">{item.score}<small>PTS</small></strong><Play size={16} /></button>)}</div> : <div className="empty-history"><FlaskConical size={28} /><h3>Tu archivo está listo</h3><p>Genera una práctica para empezar a construir tu mapa de competencias.</p><button className="primary-button" onClick={onNewCase}>Generar primer caso</button></div>}</section>
    </div>
  );
}
