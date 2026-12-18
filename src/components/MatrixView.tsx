"use client";

import { useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowUpRight, BookOpen, Dna, Download, FlaskConical, Search, SlidersHorizontal, X } from "lucide-react";
import { CATEGORIES, DISEASES } from "@/lib/genetics/diseases";
import type { CategoryId, Disease } from "@/lib/genetics/types";

export function MatrixView({ onPractice }: { onPractice: (diseaseId: string) => void }) {
  const [category, setCategory] = useState<CategoryId | "all">("all");
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState<Disease | null>(null);
  const filtered = useMemo(() => DISEASES.filter((disease) => {
    const categoryMatch = category === "all" || disease.category === category;
    const haystack = `${disease.name} ${disease.gene} ${disease.chromosome} ${disease.mutation} ${disease.trick}`.toLowerCase();
    return categoryMatch && haystack.includes(query.toLowerCase());
  }), [category, query]);
  const exportMarkdown = () => {
    const escape = (text: string) => text.replaceAll("|", "\\|").replaceAll("\n", " ");
    const lines = [
      "# GEN-OMIC LAB ULTRA · Matriz maestra procedural",
      "",
      `${DISEASES.length} entidades clínicas · ${CATEGORIES.length} conceptos · Uso exclusivamente educativo`,
      "",
      "| Concepto genético | Enfermedad | Gen afectado | Cromosoma / locus | Tipo de mutación molecular | Truco didáctico del simulador |",
      "|---|---|---|---|---|---|",
      ...DISEASES.map((disease) => {
        const itemCategory = CATEGORIES.find((item) => item.id === disease.category);
        return `| ${itemCategory?.index} ${escape(itemCategory?.name ?? disease.category)} | ${escape(disease.name)} | ${escape(disease.gene)} | ${escape(disease.chromosome)} | ${escape(disease.mutation)} | ${escape(disease.trick)} |`;
      }),
      "",
      "> Los fragmentos de ADN del simulador son didácticos. Esta matriz no sustituye clasificación de variantes ni consejo genético profesional.",
    ];
    const url = URL.createObjectURL(new Blob([lines.join("\n")], { type: "text/markdown;charset=utf-8" }));
    const anchor = document.createElement("a"); anchor.href = url; anchor.download = "gen-omic-matriz-maestra.md"; anchor.click(); URL.revokeObjectURL(url);
  };
  return (
    <motion.div className="matrix-view" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}>
      <header className="view-hero matrix-hero">
        <div><span className="eyebrow">Matriz genética · fuente única del motor</span><h1>Once conceptos.<br /><em>Ninguna respuesta memorizada.</em></h1><p>{DISEASES.length} entidades clínicas redactadas con gen, locus, lesión molecular, truco didáctico y modelo de recurrencia. Cada fila es jugable.</p></div>
        <div className="matrix-stats"><div><strong>11</strong><span>módulos</span></div><div><strong>{DISEASES.length}</strong><span>entidades</span></div><div><strong>≥4</strong><span>por concepto</span></div></div>
      </header>
      <div className="matrix-toolbar">
        <label className="search-field"><Search size={18} /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Buscar enfermedad, gen, locus o mecanismo…" /><kbd>{filtered.length}</kbd></label>
        <div className="matrix-toolbar-actions"><span className="filter-label"><SlidersHorizontal size={16} />Filtrar matriz</span><button className="secondary-button" onClick={exportMarkdown}><Download size={15} />Exportar Markdown</button></div>
      </div>
      <div className="category-filters"><button className={category === "all" ? "active" : ""} onClick={() => setCategory("all")}><span>00</span>Todos <b>{DISEASES.length}</b></button>{CATEGORIES.map((item) => <button key={item.id} className={category === item.id ? "active" : ""} onClick={() => setCategory(item.id)} style={{ "--category-color": item.color } as React.CSSProperties}><span>{item.index}</span>{item.shortName}<b>{DISEASES.filter((disease) => disease.category === item.id).length}</b></button>)}</div>
      <div className="matrix-table-shell">
        <div className="matrix-table-header"><span>Concepto / entidad</span><span>Gen y cromosoma</span><span>Tipo de mutación molecular</span><span>Truco didáctico del simulador</span><span /></div>
        <AnimatePresence mode="popLayout">
          {filtered.map((disease, index) => {
            const itemCategory = CATEGORIES.find((item) => item.id === disease.category);
            return <motion.button layout key={disease.id} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, scale: 0.98 }} transition={{ delay: Math.min(index * 0.018, 0.2) }} className="matrix-row" onClick={() => setSelected(disease)}>
              <span className="matrix-disease"><i style={{ background: itemCategory?.color }} /> <span><small>{itemCategory?.index} · {itemCategory?.shortName}</small><strong>{disease.name}</strong><em>{disease.inheritance}</em></span></span>
              <span className="matrix-gene"><strong>{disease.gene}</strong><small>{disease.chromosome}</small></span>
              <span className="matrix-mutation">{disease.mutation}</span>
              <span className="matrix-trick">{disease.trick}</span>
              <span className="row-open"><ArrowUpRight size={17} /></span>
            </motion.button>;
          })}
        </AnimatePresence>
        {filtered.length === 0 && <div className="empty-search"><Search size={28} /><h3>Ninguna entidad coincide</h3><p>Prueba con un gen como FMR1, una región como 15q o elimina el filtro de categoría.</p><button onClick={() => { setQuery(""); setCategory("all"); }}>Restablecer matriz</button></div>}
      </div>
      <AnimatePresence>
        {selected && <><motion.div className="drawer-backdrop" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setSelected(null)} /><motion.aside className="disease-drawer" initial={{ x: "100%" }} animate={{ x: 0 }} exit={{ x: "100%" }} transition={{ type: "spring", damping: 30, stiffness: 260 }}>
          <div className="drawer-top"><span>{CATEGORIES.find((item) => item.id === selected.category)?.index} / FICHA CLÍNICA</span><button className="icon-button" onClick={() => setSelected(null)} aria-label="Cerrar ficha"><X size={20} /></button></div>
          <div className="drawer-title"><span className="eyebrow">{CATEGORIES.find((item) => item.id === selected.category)?.name}</span><h2>{selected.name}</h2><p>{selected.inheritance}</p></div>
          <div className="drawer-gene-grid"><div><span>Gen / región</span><strong>{selected.gene}</strong></div><div><span>Locus</span><strong>{selected.chromosome}</strong></div><div><span>Prevalencia</span><strong>{selected.prevalence}</strong></div><div><span>Riesgo base</span><strong>{selected.recurrenceRisk}%</strong></div></div>
          <section><h3><Dna size={17} />Lesión molecular</h3><p>{selected.mutation}</p><div className="variant-chip">{selected.dnaChange}</div><div className="variant-chip secondary">{selected.proteinChange}</div></section>
          <section><h3><BookOpen size={17} />Fenotipo guía</h3><ul className="drawer-phenotype">{selected.phenotype.map((item) => <li key={item}>{item}</li>)}</ul></section>
          <section><h3><FlaskConical size={17} />Trampa que deberás resolver</h3><p>{selected.trick}</p></section>
          <section className="drawer-pearl"><span>PERLA DE POSGRADO</span><p>{selected.pearl}</p></section>
          <div className="drawer-reference">{selected.reference}</div>
          <button className="primary-button full" onClick={() => onPractice(selected.id)}>Practicar esta entidad<ArrowUpRight size={17} /></button>
          <p className="drawer-footnote">El motor mantendrá la enfermedad seleccionada, pero variará paciente, origen, expresividad, pedigrí, secuencia y contexto de riesgo.</p>
        </motion.aside></>}
      </AnimatePresence>
    </motion.div>
  );
}
