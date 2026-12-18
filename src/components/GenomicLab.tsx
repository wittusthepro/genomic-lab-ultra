"use client";

import { useCallback, useEffect, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import {
  Activity,
  ArrowRight,
  Award,
  BookOpen,
  BrainCircuit,
  Check,
  CheckCircle2,
  ChevronDown,
  CircleAlert,
  Dna,
  FlaskConical,
  GitBranch,
  HeartHandshake,
  Infinity as InfinityIcon,
  LayoutDashboard,
  LockKeyhole,
  Menu,
  Microscope,
  Plus,
  Save,
  Settings2,
  Share2,
  ShieldCheck,
  Sparkles,
  Stethoscope,
  TableProperties,
  X,
} from "lucide-react";
import { CATEGORIES, DISEASES } from "@/lib/genetics/diseases";
import type { CaseState, CategoryId, ClinicalCase } from "@/lib/genetics/types";
import { MatrixView } from "./MatrixView";
import { MethodView } from "./MethodView";
import { ProgressView } from "./ProgressView";
import { StationFive, StationFour, StationOne, StationThree, StationTwo } from "./CaseStations";

type View = "lab" | "matrix" | "progress" | "method";
type CaseResponse = { case: ClinicalCase; state: CaseState; error?: string };

const stationMeta = [
  { number: 1, name: "Consulta", subtitle: "Fenotipo", icon: Stethoscope },
  { number: 2, name: "Genealogía", subtitle: "Segregación", icon: GitBranch },
  { number: 3, name: "Molecular", subtitle: "Evidencia", icon: Microscope },
  { number: 4, name: "Integración", subtitle: "Diagnóstico", icon: FlaskConical },
  { number: 5, name: "Consejo", subtitle: "Riesgo", icon: HeartHandshake },
];

export function GenomicLab() {
  const [view, setView] = useState<View>("lab");
  const [caseData, setCaseData] = useState<ClinicalCase | null>(null);
  const [caseState, setCaseState] = useState<CaseState | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [caseModal, setCaseModal] = useState(false);
  const [mobileMenu, setMobileMenu] = useState(false);
  const [hintOpen, setHintOpen] = useState(true);
  const [shared, setShared] = useState(false);
  const reduceMotion = useReducedMotion();

  const applyResponse = useCallback((data: CaseResponse) => {
    if (data.error || !data.case || !data.state) throw new Error(data.error ?? "Respuesta incompleta del laboratorio");
    setCaseData(data.case);
    setCaseState(data.state);
    setError("");
  }, []);

  const loadCase = useCallback(async (id?: string, demo = false) => {
    setLoading(true);
    try {
      const response = await fetch(id ? `/api/cases/${id}` : `/api/cases${demo ? "" : "?latest=1"}`, { cache: "no-store" });
      const data = await response.json() as CaseResponse;
      if (!id && !demo && !data.case) {
        const demoResponse = await fetch("/api/cases", { cache: "no-store" });
        applyResponse(await demoResponse.json() as CaseResponse);
      } else applyResponse(data);
      setView("lab");
      const loadedId = id ?? data.case?.id;
      if (loadedId) window.history.replaceState(null, "", `?case=${loadedId}`);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "No se pudo abrir el expediente.");
    } finally { setLoading(false); }
  }, [applyResponse]);

  useEffect(() => {
    const id = new URLSearchParams(window.location.search).get("case");
    void loadCase(id ?? undefined, !id);
  }, [loadCase]);

  const act = useCallback(async (body: Record<string, unknown>) => {
    if (!caseData) return;
    setBusy(true);
    try {
      const response = await fetch(`/api/cases/${caseData.id}/action`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
      const data = await response.json() as CaseResponse;
      if (!response.ok) throw new Error(data.error ?? "La acción no fue aceptada");
      applyResponse(data);
    } catch (caught) { setError(caught instanceof Error ? caught.message : "Error de conexión"); }
    finally { setBusy(false); }
  }, [caseData, applyResponse]);

  const navigate = useCallback((station: number) => { void act({ action: "navigate", station }); }, [act]);

  const generateCase = async (settings: { mode: string; category?: CategoryId; diseaseId?: string; seed?: string }) => {
    setBusy(true);
    try {
      const payload = settings.mode === "directed" ? { diseaseId: settings.diseaseId, seed: settings.seed || undefined } : settings.mode === "category" ? { category: settings.category, seed: settings.seed || undefined } : { seed: settings.seed || undefined };
      const response = await fetch("/api/cases", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) });
      const data = await response.json() as CaseResponse;
      if (!response.ok) throw new Error(data.error ?? "No se pudo generar");
      applyResponse(data);
      window.history.replaceState(null, "", `?case=${data.case.id}`);
      setCaseModal(false);
      setView("lab");
    } catch (caught) { setError(caught instanceof Error ? caught.message : "No se pudo generar"); }
    finally { setBusy(false); }
  };

  const practiceDisease = (diseaseId: string) => { void generateCase({ mode: "directed", diseaseId }); };
  const share = async () => {
    if (!caseData) return;
    await navigator.clipboard.writeText(`${window.location.origin}?case=${caseData.id}`);
    setShared(true); window.setTimeout(() => setShared(false), 1600);
  };
  const switchView = (next: View) => { setView(next); setMobileMenu(false); };
  const currentStation = caseState?.currentStation ?? 1;
  const hints = caseState?.revealedHints[String(currentStation)] ?? [];
  const feedbackKey = `${caseState?.feedback?.title}-${caseState?.feedback?.message}-${caseState?.score}`;

  return (
    <div className="app-shell">
      <aside className={`sidebar ${mobileMenu ? "mobile-open" : ""}`}>
        <div className="brand"><div className="brand-mark"><Dna size={26} /></div><div><strong>GEN-OMIC</strong><span>LAB <b>ULTRA</b></span></div><button className="mobile-close" onClick={() => setMobileMenu(false)} aria-label="Cerrar menú"><X size={20} /></button></div>
        <button className="new-case-button" onClick={() => setCaseModal(true)}><Plus size={18} /><span>Nueva práctica</span><kbd>N</kbd></button>
        <nav className="main-nav" aria-label="Navegación principal">
          <span className="nav-label">ESPACIO DE TRABAJO</span>
          <NavButton active={view === "lab"} onClick={() => switchView("lab")} icon={<LayoutDashboard size={18} />} label="Laboratorio" detail={caseData ? `Caso #${String(caseData.caseNumber).padStart(3, "0")}` : "Cargando"} />
          <NavButton active={view === "matrix"} onClick={() => switchView("matrix")} icon={<TableProperties size={18} />} label="Matriz genética" detail={`${DISEASES.length} entidades`} />
          <NavButton active={view === "progress"} onClick={() => switchView("progress")} icon={<Activity size={18} />} label="Mi progreso" detail="Expediente" />
          <span className="nav-label secondary">SISTEMA</span>
          <NavButton active={view === "method"} onClick={() => switchView("method")} icon={<BookOpen size={18} />} label="Metodología" detail="Motor y rigor" />
        </nav>
        <div className="sidebar-matrix"><div><span>MATRIZ CLÍNICA</span><strong>11 / 11</strong></div><div className="mini-track"><span /></div><p>Módulos activos · mínimo cuatro entidades por concepto</p></div>
        <div className="sidebar-footer"><ShieldCheck size={17} /><p><strong>Entorno educativo</strong><br />No apto para decisiones clínicas reales.</p></div>
      </aside>
      {mobileMenu && <div className="mobile-sidebar-backdrop" onClick={() => setMobileMenu(false)} />}
      <main className="main-shell">
        <header className="topbar">
          <button className="mobile-menu-button" onClick={() => setMobileMenu(true)} aria-label="Abrir menú"><Menu size={20} /></button>
          <div className="topbar-context"><span className="status-pulse" /><div><strong>{view === "lab" ? "Laboratorio activo" : view === "matrix" ? "Matriz de conocimiento" : view === "progress" ? "Expediente de aprendizaje" : "Arquitectura del sistema"}</strong><span>{view === "lab" && caseData ? `${caseData.demo ? "DEMOSTRACIÓN" : "MODO INFINITO"} · ${caseData.seed.slice(0, 28)}` : "GEN-OMIC LAB ULTRA / v1.0"}</span></div></div>
          <div className="topbar-actions">
            {view === "lab" && caseState && <><div className="top-stat"><span>PTS</span><strong>{caseState.score}</strong></div><div className="top-stat xp"><span>XP</span><strong>+{caseState.xp}</strong></div><button className="top-icon-button" onClick={share} aria-label="Copiar enlace del caso">{shared ? <Check size={17} /> : <Share2 size={17} />}<span>{shared ? "Copiado" : "Compartir"}</span></button></>}
            <div className="save-state"><Save size={14} /><span>{busy ? "Guardando" : "Guardado"}</span></div>
          </div>
        </header>
        <div className={`view-container ${view !== "lab" ? "wide-view" : ""}`}>
          {error && <div className="global-error"><CircleAlert size={18} /><span>{error}</span><button onClick={() => setError("")}><X size={16} /></button></div>}
          {view === "matrix" && <MatrixView onPractice={practiceDisease} />}
          {view === "progress" && <ProgressView onOpenCase={(id) => void loadCase(id)} onNewCase={() => setCaseModal(true)} />}
          {view === "method" && <MethodView />}
          {view === "lab" && (loading || !caseData || !caseState ? <LabSkeleton /> : <>
            <section className="case-command-header">
              <div><div className="case-kicker"><span>CASO CLÍNICO #{String(caseData.caseNumber).padStart(3, "0")}</span><i />{caseData.demo ? "DEMOSTRACIÓN GUIADA" : "SIMULACIÓN PROCEDURAL"}</div><h1>{caseData.title}</h1><p>{caseData.chiefComplaint}</p></div>
              <div className="case-command-actions"><div className="case-progress-ring" style={{ "--progress": `${caseState.completedStations.length * 20}%` } as React.CSSProperties}><span><strong>{caseState.completedStations.length}</strong>/5</span></div><button className="secondary-button" onClick={() => setCaseModal(true)}><InfinityIcon size={17} />Modo infinito<ChevronDown size={15} /></button></div>
            </section>
            <nav className="station-nav" aria-label="Estaciones del caso">{stationMeta.map((station) => {
              const Icon = station.icon; const locked = station.number > caseState.unlockedStation; const done = caseState.completedStations.includes(station.number); const active = currentStation === station.number;
              return <button key={station.number} className={`${active ? "active" : ""} ${done ? "done" : ""} ${locked ? "locked" : ""}`} disabled={locked || busy} onClick={() => navigate(station.number)}><span className="station-nav-icon">{locked ? <LockKeyhole size={17} /> : done ? <CheckCircle2 size={18} /> : <Icon size={18} />}</span><span><small>0{station.number} · {station.subtitle}</small><strong>{station.name}</strong></span>{active && <motion.i layoutId="station-active" />}</button>;
            })}</nav>
            <div className="mentor-dock">
              <button className="mentor-toggle" onClick={() => setHintOpen(!hintOpen)}><span className="mentor-avatar"><BrainCircuit size={19} /></span><span><strong>Mentor socrático</strong><small>Sistema experto local · pistas sin revelar el diagnóstico</small></span><span className="hint-count">{hints.length}/3</span><ChevronDown size={16} className={hintOpen ? "rotated" : ""} /></button>
              <button className="hint-button" disabled={busy || hints.length >= 3 || Boolean(caseState.completedAt)} onClick={() => { setHintOpen(true); void act({ action: "hint", station: currentStation }); }}><Sparkles size={15} />{caseState.completedAt ? "Caso resuelto" : hints.length >= 3 ? "Pistas agotadas" : "Solicitar pista"}<span>{caseState.completedAt ? "" : "−25"}</span></button>
              <AnimatePresence>{hintOpen && hints.length > 0 && <motion.div className="hint-list" initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }}>{hints.map((hint, index) => <div key={hint}><span>0{index + 1}</span><p>{hint}</p></div>)}</motion.div>}</AnimatePresence>
            </div>
            <AnimatePresence mode="wait"><motion.div key={feedbackKey}>{caseState.feedback && <Feedback feedback={caseState.feedback} />}</motion.div></AnimatePresence>
            <div className="station-content" key={`${caseData.id}-${currentStation}`}>
              {currentStation === 1 && <StationOne caseData={caseData} state={caseState} act={act} busy={busy} navigate={navigate} />}
              {currentStation === 2 && <StationTwo caseData={caseData} state={caseState} act={act} busy={busy} navigate={navigate} />}
              {currentStation === 3 && <StationThree caseData={caseData} state={caseState} act={act} busy={busy} navigate={navigate} />}
              {currentStation === 4 && <StationFour caseData={caseData} state={caseState} act={act} busy={busy} navigate={navigate} />}
              {currentStation === 5 && <StationFive caseData={caseData} state={caseState} act={act} busy={busy} navigate={navigate} onNewCase={() => setCaseModal(true)} />}
            </div>
            <footer className="case-footer"><span><ShieldCheck size={14} />Paciente y secuencias ficticias · Simulación educativa</span><span>Semilla reproducible: {caseData.seed}</span></footer>
          </>)}
        </div>
      </main>
      <NewCaseModal open={caseModal} onClose={() => setCaseModal(false)} onGenerate={generateCase} busy={busy} reduceMotion={Boolean(reduceMotion)} />
      <nav className="mobile-bottom-nav"><button className={view === "lab" ? "active" : ""} onClick={() => switchView("lab")}><LayoutDashboard size={19} /><span>Laboratorio</span></button><button className={view === "matrix" ? "active" : ""} onClick={() => switchView("matrix")}><TableProperties size={19} /><span>Matriz</span></button><button onClick={() => setCaseModal(true)} className="mobile-new"><Plus size={21} /></button><button className={view === "progress" ? "active" : ""} onClick={() => switchView("progress")}><Activity size={19} /><span>Progreso</span></button><button className={view === "method" ? "active" : ""} onClick={() => switchView("method")}><BookOpen size={19} /><span>Método</span></button></nav>
    </div>
  );
}

function NavButton({ active, onClick, icon, label, detail }: { active: boolean; onClick: () => void; icon: React.ReactNode; label: string; detail: string }) {
  return <button className={active ? "active" : ""} onClick={onClick}>{icon}<span>{label}<small>{detail}</small></span>{active && <motion.i layoutId="nav-active" />}</button>;
}

function Feedback({ feedback }: { feedback: NonNullable<CaseState["feedback"]> }) {
  return <motion.div className={`case-feedback ${feedback.type}`} initial={{ opacity: 0, y: -8, scale: 0.99 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: -8 }}><span>{feedback.type === "success" ? <CheckCircle2 size={20} /> : feedback.type === "error" ? <CircleAlert size={20} /> : <BrainCircuit size={20} />}</span><div><strong>{feedback.title}</strong><p>{feedback.message}</p></div></motion.div>;
}

function NewCaseModal({ open, onClose, onGenerate, busy, reduceMotion }: { open: boolean; onClose: () => void; onGenerate: (settings: { mode: string; category?: CategoryId; diseaseId?: string; seed?: string }) => Promise<void>; busy: boolean; reduceMotion: boolean }) {
  const [mode, setMode] = useState("random");
  const [category, setCategory] = useState<CategoryId>("ad");
  const [diseaseId, setDiseaseId] = useState(DISEASES[0]?.id ?? "");
  const [seed, setSeed] = useState("");
  return <AnimatePresence>{open && <motion.div className="modal-backdrop" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onMouseDown={(event) => { if (event.target === event.currentTarget && !busy) onClose(); }}><motion.div className="new-case-modal" initial={reduceMotion ? { opacity: 0 } : { opacity: 0, y: 30, scale: 0.97 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: 20, scale: 0.98 }} transition={{ duration: 0.3 }}>
    <div className="modal-header"><div><span className="eyebrow">Motor de generación procedural</span><h2>Configura tu próxima práctica</h2><p>La misma entidad nunca se juega dos veces con el mismo contexto.</p></div><button className="icon-button" onClick={onClose} disabled={busy}><X size={20} /></button></div>
    <div className="case-modes"><button className={mode === "random" ? "active" : ""} onClick={() => setMode("random")}><InfinityIcon size={21} /><span><strong>Infinito total</strong><small>Las 11 categorías</small></span></button><button className={mode === "category" ? "active" : ""} onClick={() => setMode("category")}><Settings2 size={21} /><span><strong>Por concepto</strong><small>Entidad aleatoria</small></span></button><button className={mode === "directed" ? "active" : ""} onClick={() => setMode("directed")}><Dna size={21} /><span><strong>Entidad dirigida</strong><small>Contexto variable</small></span></button></div>
    <AnimatePresence mode="wait"><motion.div className="case-config" key={mode} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
      {mode === "random" && <div className="random-mode-visual"><div className="dna-orbit"><Dna size={40} /></div><div><strong>Muestreo de {DISEASES.length} entidades</strong><p>El motor elegirá patología, paciente, pedigrí y variante. No verás la categoría hasta integrar el caso.</p></div></div>}
      {mode === "category" && <label className="form-field"><span>Concepto genético</span><select value={category} onChange={(event) => setCategory(event.target.value as CategoryId)}>{CATEGORIES.map((item) => <option key={item.id} value={item.id}>{item.index} · {item.name} ({DISEASES.filter((disease) => disease.category === item.id).length})</option>)}</select><small>{CATEGORIES.find((item) => item.id === category)?.signature}</small></label>}
      {mode === "directed" && <label className="form-field"><span>Enfermedad o fenómeno</span><select value={diseaseId} onChange={(event) => setDiseaseId(event.target.value)}>{CATEGORIES.map((item) => <optgroup key={item.id} label={`${item.index} · ${item.name}`}>{DISEASES.filter((disease) => disease.category === item.id).map((disease) => <option key={disease.id} value={disease.id}>{disease.name} · {disease.gene}</option>)}</optgroup>)}</select><small>Se mantendrá la entidad; cambiarán paciente, expresividad, pedigrí, origen y secuencia.</small></label>}
    </motion.div></AnimatePresence>
    <label className="form-field seed-field"><span>Semilla opcional <i>REPRODUCIBILIDAD</i></span><input value={seed} onChange={(event) => setSeed(event.target.value.toUpperCase())} placeholder="GENERAR AUTOMÁTICAMENTE" maxLength={70} /><small>Introduce una semilla nueva o una ya archivada para reanudar su expediente.</small></label>
    <div className="modal-summary"><span><BrainCircuit size={17} />Mentor con 3 pistas por estación</span><span><Save size={17} />Guardado automático</span><span><Award size={17} />1000 puntos iniciales</span></div>
    <button className="primary-button full modal-generate" disabled={busy} onClick={() => void onGenerate({ mode, category, diseaseId, seed: seed.trim() || undefined })}>{busy ? <span className="button-loader" /> : <Sparkles size={18} />}{busy ? "Construyendo expediente…" : "Generar caso y entrar en consulta"}<ArrowRight size={18} /></button>
  </motion.div></motion.div>}</AnimatePresence>;
}

function LabSkeleton() {
  return <div className="lab-skeleton"><div className="skeleton-heading"><span /><span /><span /></div><div className="skeleton-stations">{Array.from({ length: 5 }, (_, index) => <span key={index} />)}</div><div className="skeleton-body"><span /><span /></div><p><Dna size={18} />Recuperando expediente y verificando matriz clínica…</p></div>;
}
