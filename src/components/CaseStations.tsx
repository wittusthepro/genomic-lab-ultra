"use client";

import Image from "next/image";
import { useEffect, useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowRight,
  Award,
  BookOpenCheck,
  Check,
  CheckCircle2,
  ChevronRight,
  CircleAlert,
  ClipboardCheck,
  Copy,
  Dna,
  Download,
  FileJson,
  FlaskConical,
  GitBranch,
  HeartHandshake,
  Microscope,
  Printer,
  RotateCcw,
  ShieldCheck,
  Stethoscope,
  TestTube2,
} from "lucide-react";
import { CATEGORY_MAP, DISEASE_MAP } from "@/lib/genetics/diseases";
import { TESTS } from "@/lib/genetics/types";
import type { CaseState, ClinicalCase, RiskBasis, TestId } from "@/lib/genetics/types";
import { ClinicalPortrait } from "./ClinicalPortrait";
import { LabVisualization } from "./LabVisualization";
import { PedigreeChart } from "./PedigreeChart";

export type StationAction = (body: Record<string, unknown>) => Promise<void>;

interface StationProps {
  caseData: ClinicalCase;
  state: CaseState;
  act: StationAction;
  busy: boolean;
  navigate: (station: number) => void;
}

const ease = [0.22, 1, 0.36, 1] as const;
const enter = { initial: { opacity: 0, y: 18 }, animate: { opacity: 1, y: 0 }, transition: { duration: 0.45, ease } };

export function StationOne({ caseData, state, act, busy, navigate }: StationProps) {
  const [selected, setSelected] = useState<string[]>(state.findingsSelected);
  useEffect(() => setSelected(state.findingsSelected), [caseData.id, state.findingsSelected]);
  const complete = state.completedStations.includes(1);
  const toggle = (id: string) => setSelected((current) => current.includes(id) ? current.filter((item) => item !== id) : [...current, id]);
  return (
    <motion.section {...enter} className="station-layout">
      <div className="station-primary">
        <div className="station-intro">
          <div className="station-number">01</div>
          <div><span className="eyebrow">Consulta clínica · anamnesis y fenotipo</span><h2>Antes del gen, observa.</h2><p>Construye un síndrome a partir de datos coherentes. El nombre de la enfermedad todavía no es tu objetivo.</p></div>
        </div>
        <div className="patient-grid">
          <div className="patient-media">
            {caseData.image ? (
              <div className="patient-photo">
                <Image src={caseData.image} alt="Fotografía clínica ficticia del paciente del caso demostrativo" fill priority sizes="(max-width: 900px) 100vw, 45vw" />
                <div className="photo-scanline" />
                <div className="patient-photo-label"><span>PACIENTE FICTICIO</span><span>IMAGEN CLÍNICA SIMULADA</span></div>
              </div>
            ) : <ClinicalPortrait caseData={caseData} />}
            <div className="patient-id-card">
              <div><span>Probando</span><strong>{caseData.proband.name}</strong></div>
              <dl><div><dt>Edad</dt><dd>{caseData.proband.age} años</dd></div><div><dt>Sexo registral</dt><dd>{caseData.proband.sex === "male" ? "Masculino" : "Femenino"}</dd></div><div><dt>Inicio</dt><dd>{caseData.proband.onset} años</dd></div><div><dt>Curso</dt><dd>{caseData.proband.expressivity}</dd></div></dl>
            </div>
          </div>
          <article className="history-card">
            <div className="panel-heading"><div><span className="eyebrow">Historia clínica</span><h3>Motivo de consulta</h3></div><Stethoscope size={21} /></div>
            <blockquote>{caseData.chiefComplaint}</blockquote>
            <p className="history-copy">{caseData.history}</p>
            <div className="exam-list"><h4>Exploración dirigida</h4>{caseData.examination.map((finding, index) => <div key={finding}><span>{String(index + 1).padStart(2, "0")}</span><p>{finding}</p></div>)}</div>
            <div className="history-note"><ShieldCheck size={16} /><span>No se han omitido datos negativos relevantes para resolver esta simulación.</span></div>
          </article>
        </div>
      </div>
      <aside className="station-task">
        <div className="task-header"><ClipboardCheck size={20} /><div><span>Tu tarea</span><h3>Delimita el fenotipo</h3></div></div>
        <p>Selecciona <strong>todos los hallazgos presentes y coherentes</strong> con la historia. Hay dos distractores.</p>
        <div className="finding-options">
          {caseData.findingsOptions.map((finding) => {
            const checked = selected.includes(finding.id);
            const showKey = complete && finding.key;
            return <button key={finding.id} className={`${checked ? "selected" : ""} ${showKey ? "verified" : ""}`} onClick={() => !complete && toggle(finding.id)} disabled={complete || busy}>
              <span className="check-box">{checked && <Check size={14} />}</span><span>{finding.text}</span>
            </button>;
          })}
        </div>
        {!complete ? <button className="primary-button full" disabled={selected.length === 0 || busy} onClick={() => act({ action: "findings", selected })}>{busy ? <span className="button-loader" /> : <Microscope size={17} />}Validar fenotipo<span>{selected.length} seleccionados</span></button> : <button className="primary-button full" onClick={() => navigate(2)}>Entrar en genealogía<ArrowRight size={17} /></button>}
      </aside>
    </motion.section>
  );
}

export function StationTwo({ caseData, state, act, busy, navigate }: StationProps) {
  const [pattern, setPattern] = useState("");
  const complete = state.completedStations.includes(2);
  return (
    <motion.section {...enter} className="station-layout genealogy-layout">
      <div className="station-primary">
        <div className="station-intro"><div className="station-number">02</div><div><span className="eyebrow">Sala de genealogía · pedigrí interactivo</span><h2>La herencia deja una geometría.</h2><p>Pulsa cada individuo para conocer su historia. Analiza la ruta del alelo, no solo el número de símbolos rellenos.</p></div></div>
        <PedigreeChart pedigree={caseData.pedigree} reveal={state.completedStations.includes(3)} />
      </div>
      <aside className="station-task">
        <div className="task-header"><GitBranch size={20} /><div><span>Tu tarea</span><h3>Identifica el patrón</h3></div></div>
        <p>Elige el modelo que mejor explica la totalidad del árbol. Un salto generacional puede ser un dato, no un error.</p>
        <div className="pattern-options">
          {caseData.patternOptions.map((option) => <button key={option.id} onClick={() => !complete && setPattern(option.id)} className={`${pattern === option.id ? "selected" : ""} ${complete && option.id === caseData.correctPattern ? "verified" : ""}`} disabled={complete || busy}><span className="radio-dot" /><span>{option.label}</span>{complete && option.id === caseData.correctPattern && <CheckCircle2 size={16} />}</button>)}
        </div>
        <div className="pedigree-rule"><span>Regla de lectura</span><p>Penetrancia = proporción de portadores con fenotipo. Expresividad = intensidad entre quienes sí lo presentan.</p></div>
        {!complete ? <button className="primary-button full" disabled={!pattern || busy} onClick={() => act({ action: "pattern", pattern })}>{busy ? <span className="button-loader" /> : <GitBranch size={17} />}Validar segregación<ArrowRight size={16} /></button> : <button className="primary-button full" onClick={() => navigate(3)}>Diseñar prueba molecular<ArrowRight size={17} /></button>}
      </aside>
    </motion.section>
  );
}

export function StationThree({ caseData, state, act, busy, navigate }: StationProps) {
  const [selectedTest, setSelectedTest] = useState<TestId | null>(state.orderedTests.at(-1)?.test ?? null);
  useEffect(() => setSelectedTest(state.orderedTests.at(-1)?.test ?? null), [state.orderedTests.length, caseData.id]);
  const ordered = state.orderedTests.find((item) => item.test === selectedTest) ?? state.orderedTests.at(-1);
  const complete = state.completedStations.includes(3);
  return (
    <motion.section {...enter} className="molecular-station">
      <div className="station-intro"><div className="station-number">03</div><div><span className="eyebrow">Laboratorio molecular · secuenciación y citogenética</span><h2>Pide la prueba que puede responder.</h2><p>Una tecnología avanzada no sirve si no resuelve la lesión. Puedes pedir varias pruebas; cada resultado negativo tendrá una interpretación real.</p></div></div>
      <div className="molecular-workspace">
        <aside className="test-catalog">
          <div className="panel-heading"><div><span className="eyebrow">Catálogo</span><h3>Plataformas disponibles</h3></div><FlaskConical size={20} /></div>
          {caseData.requiredTests?.length > 0 && <div className="required-assays"><span>ALGORITMO UPD OBLIGATORIO</span><strong>{caseData.requiredTests.filter((required) => state.orderedTests.some((ordered) => ordered.test === required && ordered.result.informative)).length}/{caseData.requiredTests.length} pruebas integradas</strong><p>La metilación detecta; los STR determinan el mecanismo parental.</p></div>}
          <div className="test-list">{TESTS.map((test) => {
            const already = state.orderedTests.find((item) => item.test === test.id);
            return <button key={test.id} className={`${selectedTest === test.id ? "selected" : ""} ${already?.result.informative ? "informative" : ""}`} onClick={() => already ? setSelectedTest(test.id) : act({ action: "order-test", test: test.id })} disabled={busy}>
              <span className="test-icon">{already ? already.result.informative ? <CheckCircle2 size={17} /> : <RotateCcw size={16} /> : <TestTube2 size={16} />}</span>
              <span><strong>{test.short}</strong><small>{already ? already.result.informative ? "Abrir informe informativo" : "Abrir resultado no resolutivo" : test.bestFor}</small></span><ChevronRight size={15} />
            </button>;
          })}</div>
          <div className="test-cost"><span>Coste por prueba no resolutiva</span><strong>−30 puntos</strong></div>
        </aside>
        <div className="lab-bench">
          {ordered ? <LabVisualization result={ordered.result} /> : <div className="empty-bench"><div className="empty-orbit"><Dna size={44} /></div><span className="eyebrow">Banco de análisis listo</span><h3>Selecciona la primera plataforma</h3><p>El informe incluirá controles, lectura crítica y, cuando proceda, secuencias wild type y mutadas en formato FASTA.</p><div className="bench-metrics"><span><strong>10</strong> plataformas</span><span><strong>2</strong> alelos</span><span><strong>1</strong> decisión</span></div></div>}
          {complete && <div className="station-complete-bar"><div><CheckCircle2 size={19} /><span><strong>Evidencia molecular archivada</strong><small>{state.orderedTests.filter((item) => item.result.informative).length} prueba(s) informativa(s)</small></span></div><button className="primary-button" onClick={() => navigate(4)}>Integrar diagnóstico<ArrowRight size={17} /></button></div>}
        </div>
      </div>
    </motion.section>
  );
}

export function StationFour({ caseData, state, act, busy, navigate }: StationProps) {
  const [diagnosis, setDiagnosis] = useState("");
  const [mechanism, setMechanism] = useState("");
  const complete = state.completedStations.includes(4);
  const disease = DISEASE_MAP[caseData.diseaseId];
  const informative = state.orderedTests.find((item) => item.result.informative);
  return (
    <motion.section {...enter} className="integration-station">
      <div className="station-intro"><div className="station-number">04</div><div><span className="eyebrow">Diagnóstico diferencial e integración</span><h2>Tres evidencias. Una explicación.</h2><p>El diagnóstico definitivo debe resistir la concordancia entre clínica, genealogía y mecanismo molecular.</p></div></div>
      <div className="evidence-strip">
        <button onClick={() => navigate(1)}><Stethoscope size={20} /><span>Fenotipo<small>{caseData.examination[0]}</small></span><ChevronRight size={16} /></button>
        <button onClick={() => navigate(2)}><GitBranch size={20} /><span>Pedigrí<small>{complete ? caseData.patternOptions.find((item) => item.id === caseData.correctPattern)?.label : "Patrón validado"}</small></span><ChevronRight size={16} /></button>
        <button onClick={() => navigate(3)}><Dna size={20} /><span>Molecular<small>{informative?.result.variant ?? "Variante documentada"}</small></span><ChevronRight size={16} /></button>
      </div>
      <div className="integration-grid">
        <section className="differential-panel">
          <div className="panel-heading"><div><span className="eyebrow">Paso A</span><h3>Diagnóstico definitivo</h3></div><BookOpenCheck size={20} /></div>
          <div className="diagnosis-options">{caseData.differentialOptions.map((option, index) => <button key={option} disabled={complete || busy} onClick={() => setDiagnosis(option)} className={`${diagnosis === option ? "selected" : ""} ${complete && option === disease.name ? "verified" : ""}`}><span>{String.fromCharCode(65 + index)}</span><p>{option}</p>{complete && option === disease.name ? <CheckCircle2 size={18} /> : <span className="radio-dot" />}</button>)}</div>
        </section>
        <section className="mechanism-panel">
          <div className="panel-heading"><div><span className="eyebrow">Paso B</span><h3>Mecanismo subyacente</h3></div><Microscope size={20} /></div>
          <div className="mechanism-options">{caseData.mechanismOptions.map((option, index) => <button key={option} disabled={complete || busy} onClick={() => setMechanism(option)} className={`${mechanism === option ? "selected" : ""} ${complete && option === caseData.correctMechanism ? "verified" : ""}`}><span className="mechanism-index">M{index + 1}</span><p>{option}</p><span className="radio-dot" /></button>)}</div>
        </section>
      </div>
      <div className="integration-submit"><div><CircleAlert size={18} /><p>Ambas respuestas son obligatorias. “Dominante”, “recesivo” o “mitocondrial” describe transmisión, no explica por sí solo la fisiopatología.</p></div>{!complete ? <button className="primary-button" disabled={!diagnosis || !mechanism || busy} onClick={() => act({ action: "diagnosis", diagnosis, mechanism })}>{busy ? <span className="button-loader" /> : <ClipboardCheck size={17} />}Firmar integración</button> : <button className="primary-button" onClick={() => navigate(5)}>Calcular riesgo<ArrowRight size={17} /></button>}</div>
    </motion.section>
  );
}

export function StationFive({ caseData, state, act, busy, onNewCase }: StationProps & { onNewCase: () => void }) {
  const [risk, setRisk] = useState<number | null>(null);
  const [method, setMethod] = useState<RiskBasis | null>(null);
  const [copied, setCopied] = useState(false);
  const disease = DISEASE_MAP[caseData.diseaseId];
  const category = CATEGORY_MAP[caseData.category];
  const complete = state.riskCorrect;
  const report = useMemo(() => JSON.stringify({
    laboratorio: "GEN-OMIC LAB ULTRA",
    finalidad: "Simulación educativa; no válida para asistencia clínica",
    caso: caseData.seed,
    paciente: caseData.proband,
    diagnostico: complete ? disease.name : "Pendiente",
    gen: complete ? disease.gene : "Pendiente",
    riesgo: complete ? caseData.counseling.displayRisk : "Pendiente",
    puntuacion: state.score,
    pruebas: state.orderedTests.map((item) => ({ prueba: item.test, informativa: item.result.informative, hallazgo: item.result.finding })),
  }, null, 2), [caseData, complete, disease, state]);
  const exportReport = () => {
    const blob = new Blob([report], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a"); anchor.href = url; anchor.download = `${caseData.seed}-informe.json`; anchor.click(); URL.revokeObjectURL(url);
  };
  const copyMermaid = async () => { await navigator.clipboard.writeText(caseData.mermaid); setCopied(true); window.setTimeout(() => setCopied(false), 1600); };
  return (
    <motion.section {...enter} className="counseling-station">
      <div className="station-intro"><div className="station-number">05</div><div><span className="eyebrow">Consejo genético · cálculo de riesgo</span><h2>{complete ? "Caso resuelto. Explica el porqué." : "Una cifra solo es útil si sabes qué significa."}</h2><p>{complete ? "Revisa el razonamiento completo y llévate un informe reproducible." : "Selecciona la probabilidad y el método que la sustenta. El riesgo de transmisión no siempre es el riesgo de enfermedad."}</p></div></div>
      {!complete ? (
        <div className="risk-workspace">
          <section className="risk-question-panel">
            <div className="task-header"><HeartHandshake size={21} /><div><span>Consulta familiar</span><h3>Pregunta de recurrencia</h3></div></div>
            <blockquote>{caseData.counseling.question}</blockquote>
            <div className="risk-choice-label"><span>01</span><p>Elige el porcentaje solicitado</p></div>
            <div className="risk-options">{caseData.counseling.options.map((option) => <button key={option} className={risk === option ? "selected" : ""} onClick={() => setRisk(option)}><strong>{option}%</strong><span>{option === 0 ? "Riesgo nulo" : option === 100 ? "Transmisión segura" : "Estimación del escenario"}</span><span className="radio-dot" /></button>)}</div>
            <div className="risk-choice-label"><span>02</span><p>Elige el modelo matemático</p></div>
            <div className="method-options">{caseData.counseling.methodOptions.map((option) => <button key={option.id} className={method === option.id ? "selected" : ""} onClick={() => setMethod(option.id)}><span className="radio-dot" />{option.label}</button>)}</div>
            <button className="primary-button full" disabled={risk === null || !method || busy} onClick={() => act({ action: "risk", risk, method })}>{busy ? <span className="button-loader" /> : <HeartHandshake size={17} />}Validar consejo genético</button>
          </section>
          <aside className="counseling-worksheet">
            <span className="eyebrow">Hoja de cálculo</span><h3>Antes de responder</h3>
            <div className="worksheet-steps"><div><span>1</span><p>Define el evento: <strong>heredar, transmitir, ser afectado o recurrencia.</strong></p></div><div><span>2</span><p>Establece la condición: <strong>por embarazo, entre varones o riesgo vitalicio.</strong></p></div><div><span>3</span><p>Usa el mecanismo demostrado. No heredes automáticamente el riesgo de otra clase molecular.</p></div></div>
            <div className="risk-warning"><CircleAlert size={18} /><p>Los riesgos empíricos son aproximaciones poblacionales. En la práctica real se estratifican con genealogía, variante y guías específicas.</p></div>
          </aside>
        </div>
      ) : (
        <div className="case-resolution">
          <div className="resolution-hero">
            <div className="resolution-seal"><Award size={34} /><span>CASO<br />RESUELTO</span></div>
            <div><span className="eyebrow">Diagnóstico integrado · {category.name}</span><h3>{disease.name}</h3><p>{disease.gene} · {disease.chromosome} · {disease.dnaChange}</p></div>
            <div className="resolution-score"><span>Puntuación</span><strong>{state.score}</strong><small>+{state.xp} XP</small></div>
          </div>
          <div className="resolution-actions"><button onClick={exportReport}><FileJson size={16} />Exportar JSON</button><button onClick={() => window.print()}><Printer size={16} />Imprimir informe</button><button className="primary-button" onClick={onNewCase}><RotateCcw size={16} />Nuevo caso infinito</button></div>
          <section className="pathophysiology-panel">
            <div className="panel-heading"><div><span className="eyebrow">Infografía fisiopatológica</span><h3>Del evento molecular al consejo</h3></div><Dna size={22} /></div>
            <div className="pathway-flow">{caseData.pathologySteps.map((step, index) => <motion.div key={step.title} initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: index * 0.09 }} className="pathway-step"><span>{step.title}</span><p>{step.text}</p>{index < caseData.pathologySteps.length - 1 && <ArrowRight size={18} />}</motion.div>)}</div>
            <details className="mermaid-source"><summary><span><GitBranch size={16} />Ver código Mermaid.js de la infografía</span><ChevronRight size={16} /></summary><div><button className="icon-text-button" onClick={copyMermaid}>{copied ? <Check size={15} /> : <Copy size={15} />}{copied ? "Copiado" : "Copiar código"}</button><pre>{caseData.mermaid}</pre></div></details>
          </section>
          <div className="resolution-grid">
            <section className="risk-solution"><span className="eyebrow">Cálculo verificado</span><div className="risk-big-number">{caseData.counseling.displayRisk}</div><h4>{caseData.counseling.methodOptions.find((item) => item.id === caseData.counseling.basis)?.label}</h4>{caseData.counseling.punnett && <PunnettTable model={caseData.counseling.punnett} />}<ol>{caseData.counseling.calculation.map((line) => <li key={line}>{line}</li>)}</ol><p className="risk-explanation">{caseData.counseling.explanation}</p></section>
            <section className="counseling-solution"><span className="eyebrow">Consejo genético completo</span><h3>Comunicar sin determinismo</h3><p>{disease.counseling}</p><div className="clinical-pearl"><BookOpenCheck size={19} /><div><strong>Perla de posgrado</strong><p>{disease.pearl}</p></div></div><div className="reference-line"><span>Referencia docente</span><p>{disease.reference}</p></div><div className="prevalence"><span>Prevalencia / contexto</span><strong>{disease.prevalence}</strong></div></section>
          </div>
          <div className="educational-disclaimer"><ShieldCheck size={19} /><p><strong>Simulación educativa.</strong> Las personas son ficticias y los fragmentos de ADN son didácticos. Los riesgos simplificados no sustituyen consejo genético individual ni validación en un laboratorio clínico acreditado.</p></div>
        </div>
      )}
    </motion.section>
  );
}

function PunnettTable({ model }: { model: NonNullable<ClinicalCase["counseling"]["punnett"]> }) {
  return <div className="punnett-wrap"><span>Cuadro de Punnett</span><table><thead><tr><th>Gametos</th>{model.headers.map((header) => <th key={header}>{header}</th>)}</tr></thead><tbody>{model.rows.map((row) => <tr key={row.allele}><th>{row.allele}</th>{row.cells.map((cell, index) => <td key={index} className={cell.affected ? "affected-cell" : ""}>{cell.label.split("\n").map((line) => <span key={line}>{line}</span>)}</td>)}</tr>)}</tbody></table></div>;
}
