"use client";

import { useState } from "react";
import { Check, Clipboard, Download, FileCode2 } from "lucide-react";
import type { MolecularResult } from "@/lib/genetics/types";

function downloadText(name: string, content: string) {
  const blob = new Blob([content], { type: "text/plain;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = name;
  anchor.click();
  URL.revokeObjectURL(url);
}

export function LabVisualization({ result }: { result: MolecularResult }) {
  const [tab, setTab] = useState<"gel" | "fasta" | "report">("gel");
  const [copied, setCopied] = useState(false);
  const [expandedCodons, setExpandedCodons] = useState(false);
  const fasta = `${result.wildFasta}\n\n${result.mutantFasta}`;
  const copyFasta = async () => {
    await navigator.clipboard.writeText(fasta);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1800);
  };
  return (
    <div className="molecular-result">
      <div className="result-status-row">
        <div><span className={`result-dot ${result.informative ? "positive" : "negative"}`} /><span>{result.informative ? "Resultado informativo" : "Resultado no resolutivo"}</span></div>
        <span>{result.metricLabel}: <strong>{result.metricValue}</strong></span>
      </div>
      <div className="lab-tabs" role="tablist" aria-label="Vistas del resultado molecular">
        <button className={tab === "gel" ? "active" : ""} onClick={() => setTab("gel")} role="tab" aria-selected={tab === "gel"}>Visualización</button>
        <button className={tab === "fasta" ? "active" : ""} onClick={() => setTab("fasta")} role="tab" aria-selected={tab === "fasta"} disabled={!result.wildFasta}>FASTA + codones</button>
        <button className={tab === "report" ? "active" : ""} onClick={() => setTab("report")} role="tab" aria-selected={tab === "report"}>Interpretación</button>
      </div>
      {tab === "gel" && (
        <div className="gel-wrap">
          <div className="gel-meta"><span>LECTURA DIGITAL / {result.test.toUpperCase()}</span><span>Control incluido · Simulación educativa</span></div>
          {result.test === "karyotype" ? <Karyotype /> : (
            <svg className="gel-svg" viewBox="0 0 760 310" role="img" aria-label="Electroforesis simulada con carriles de control, probando y marcador">
              <defs><linearGradient id="gel-bg" x1="0" y1="0" x2="0" y2="1"><stop stopColor="#091820" /><stop offset="1" stopColor="#04090d" /></linearGradient><filter id="band-glow"><feGaussianBlur stdDeviation="3" result="g" /><feMerge><feMergeNode in="g" /><feMergeNode in="SourceGraphic" /></feMerge></filter></defs>
              <rect x="0" y="0" width="760" height="310" rx="12" fill="url(#gel-bg)" />
              {result.gelLanes.map((lane, index) => {
                const x = 145 + index * 205;
                return <g key={lane.label}>
                  <text x={x} y="30" textAnchor="middle" className="gel-lane-label">{lane.label}</text>
                  <rect x={x - 70} y="47" width="140" height="225" rx="5" fill="#102630" opacity=".42" />
                  <rect x={x - 10} y="51" width="20" height="8" rx="2" fill="#020609" />
                  {lane.bands.map((band, bandIndex) => <rect key={bandIndex} x={x - 55} y={47 + band * 2.35} width="110" height={bandIndex === 0 ? 5 : 3} rx="2" fill={result.informative ? "#82ffe4" : "#a8bbc2"} opacity={0.82 - bandIndex * 0.07} filter="url(#band-glow)" />)}
                </g>;
              })}
              <text x="25" y="285" className="gel-foot">La posición es una representación relativa; interpretar con el informe, no como medición comercial.</text>
            </svg>
          )}
          <div className="gel-callout"><span>Hallazgo</span><p>{result.finding}</p></div>
        </div>
      )}
      {tab === "fasta" && result.wildFasta && (
        <div className="fasta-view">
          <div className="fasta-toolbar">
            <div><FileCode2 size={16} /><span>Fragmentos didácticos simulados · lectura 5′→3′</span></div>
            <div><button className="icon-text-button" onClick={copyFasta}>{copied ? <Check size={15} /> : <Clipboard size={15} />}{copied ? "Copiado" : "Copiar"}</button><button className="icon-text-button" onClick={() => downloadText("gen-omic-case.fasta", fasta)}><Download size={15} />FASTA</button></div>
          </div>
          <div className="sequence-grid">
            <div><span className="sequence-label wild">WILD TYPE / REFERENCIA</span><pre>{result.wildFasta}</pre></div>
            <div><span className="sequence-label mutant">PROBANDO / VARIANTE</span><pre>{result.mutantFasta}</pre></div>
          </div>
          <div className="codon-header"><span>Lectura en tripletes</span><button onClick={() => setExpandedCodons(!expandedCodons)}>{expandedCodons ? "Contraer" : "Expandir codones"}</button></div>
          <div className="codon-comparison">
            <div><span>WT</span><div>{result.codonsWild.slice(0, expandedCodons ? undefined : 36).map((codon, index) => <code key={`${codon}-${index}`} className={["CAG", "CTG", "GAA", "CGG"].includes(codon) ? "repeat-codon" : ""}>{codon}</code>)}</div></div>
            <div><span>MUT</span><div>{result.codonsMutant.slice(0, expandedCodons ? undefined : 36).map((codon, index) => <code key={`${codon}-${index}`} className={["CAG", "CTG", "GAA", "CGG"].includes(codon) ? "repeat-codon" : ""}>{codon}</code>)}</div></div>
          </div>
          <p className="sequence-disclaimer">Las coordenadas y consecuencias proceden de la entidad clínica; el tramo nucleotídico se genera con fines docentes y no debe usarse para diseño de cebadores, clasificación de variantes ni decisiones asistenciales.</p>
        </div>
      )}
      {tab === "report" && (
        <div className="lab-report">
          <span className="eyebrow">Informe estructurado</span><h4>{result.title}</h4>
          <dl><div><dt>Variante / evento</dt><dd>{result.variant}</dd></div><div><dt>Hallazgo</dt><dd>{result.finding}</dd></div><div><dt>Lectura crítica</dt><dd>{result.interpretation}</dd></div></dl>
        </div>
      )}
    </div>
  );
}

function Karyotype() {
  return (
    <svg className="karyotype-svg" viewBox="0 0 760 310" role="img" aria-label="Cariotipo humano esquemático simulado">
      <rect width="760" height="310" rx="12" fill="#071117" />
      {Array.from({ length: 23 }, (_, index) => {
        const row = index < 12 ? 0 : 1;
        const column = row === 0 ? index : index - 12;
        const x = 48 + column * 59;
        const y = row === 0 ? 52 : 180;
        const size = index < 5 ? 29 : index < 12 ? 23 : 17;
        return <g key={index} transform={`translate(${x},${y})`}>
          <path d={`M-7 -${size} Q0 -8 7 -${size} M-7 -${size} Q-3 0 -7 ${size} M7 -${size} Q3 0 7 ${size} M-7 ${size} Q0 8 7 ${size}`} stroke={index === 14 ? "#5eead4" : "#a6c5cc"} strokeWidth="5" strokeLinecap="round" fill="none" />
          <text y={size + 20} textAnchor="middle" className="karyotype-label">{index === 22 ? "X/Y" : index + 1}</text>
        </g>;
      })}
      <text x="18" y="292" className="gel-foot">Representación esquemática; la resolución del cariotipo no descarta variantes submicroscópicas.</text>
    </svg>
  );
}
