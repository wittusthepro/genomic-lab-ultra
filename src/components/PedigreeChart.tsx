"use client";

import { useMemo, useState } from "react";
import { ArrowDownLeft, CircleDot, Info } from "lucide-react";
import type { Pedigree, Person } from "@/lib/genetics/types";

export function PedigreeChart({ pedigree, reveal = false }: { pedigree: Pedigree; reveal?: boolean }) {
  const [selectedId, setSelectedId] = useState(pedigree.people.find((person) => person.proband)?.id ?? pedigree.people[0]?.id);
  const selected = pedigree.people.find((person) => person.id === selectedId);
  const links = useMemo(() => {
    const byId = new Map(pedigree.people.map((person) => [person.id, person]));
    const partnerLinks: { a: Person; b: Person }[] = [];
    const seen = new Set<string>();
    pedigree.people.forEach((person) => {
      if (!person.partner) return;
      const key = [person.id, person.partner].sort().join("-");
      const partner = byId.get(person.partner);
      if (partner && !seen.has(key)) {
        partnerLinks.push({ a: person, b: partner });
        seen.add(key);
      }
    });
    const groups = new Map<string, Person[]>();
    pedigree.people.forEach((person) => {
      if (!person.parents) return;
      const key = [...person.parents].sort().join("|");
      groups.set(key, [...(groups.get(key) ?? []), person]);
    });
    const sibships = [...groups.entries()].map(([key, children]) => {
      const parentIds = key.split("|");
      const a = byId.get(parentIds[0] as string);
      const b = byId.get(parentIds[1] as string);
      return { a, b, children };
    }).filter((group) => group.a && group.b);
    return { partnerLinks, sibships };
  }, [pedigree]);

  return (
    <div className="pedigree-shell">
      <div className="panel-heading pedigree-heading">
        <div>
          <span className="eyebrow">Archivo familiar · 3 generaciones</span>
          <h3>Mapa de segregación</h3>
        </div>
        <span className="live-badge"><span /> Interactivo</span>
      </div>
      <div className="pedigree-canvas" aria-label="Pedigrí interactivo de tres generaciones">
        <svg viewBox="0 0 800 450" role="img" aria-label={pedigree.summary}>
          <defs>
            <filter id="node-glow" x="-100%" y="-100%" width="300%" height="300%">
              <feGaussianBlur stdDeviation="5" result="blur" />
              <feMerge><feMergeNode in="blur" /><feMergeNode in="SourceGraphic" /></feMerge>
            </filter>
          </defs>
          {[1, 2, 3].map((generation) => (
            <g key={generation}>
              <text x="18" y={76 + (generation - 1) * 142} className="generation-label">{["I", "II", "III"][generation - 1]}</text>
              <line x1="50" x2="770" y1={68 + (generation - 1) * 142} y2={68 + (generation - 1) * 142} className="generation-guide" />
            </g>
          ))}
          {links.partnerLinks.map(({ a, b }) => (
            <g key={`partner-${a.id}-${b.id}`}>
              <line x1={a.x + 20} x2={b.x - 20} y1={a.y} y2={b.y} className="family-line" />
              {pedigree.consanguinity && <line x1={a.x + 20} x2={b.x - 20} y1={a.y + 5} y2={b.y + 5} className="family-line" />}
            </g>
          ))}
          {links.sibships.map(({ a, b, children }, index) => {
            if (!a || !b) return null;
            const midX = (a.x + b.x) / 2;
            const parentY = a.y;
            const branchY = parentY + 52;
            const childY = Math.min(...children.map((child) => child.y)) - 23;
            return (
              <g key={`sibship-${index}`}>
                <line x1={midX} x2={midX} y1={parentY} y2={branchY} className="family-line" />
                <line x1={Math.min(...children.map((child) => child.x))} x2={Math.max(...children.map((child) => child.x))} y1={branchY} y2={branchY} className="family-line" />
                {children.map((child) => <line key={child.id} x1={child.x} x2={child.x} y1={branchY} y2={childY} className="family-line" />)}
              </g>
            );
          })}
          {pedigree.people.map((person) => {
            const isSelected = selectedId === person.id;
            return (
              <g
                key={person.id}
                className={`pedigree-node ${isSelected ? "selected" : ""}`}
                transform={`translate(${person.x},${person.y})`}
                role="button"
                tabIndex={0}
                aria-label={`${person.id}, ${person.label}, ${person.affected ? "afectado" : person.carrier ? "portador" : "no afectado"}`}
                onClick={() => setSelectedId(person.id)}
                onKeyDown={(event) => { if (event.key === "Enter" || event.key === " ") setSelectedId(person.id); }}
              >
                {isSelected && <circle r="31" className="selection-ring" />}
                {person.sex === "male" ? (
                  <rect x="-19" y="-19" width="38" height="38" className={`person-shape ${person.affected ? "affected" : ""}`} />
                ) : (
                  <circle r="20" className={`person-shape ${person.affected ? "affected" : ""}`} />
                )}
                {person.carrier && <circle r="4.5" className="carrier-dot" />}
                {person.deceased && <line x1="-25" x2="25" y1="25" y2="-25" className="deceased-line" />}
                {person.proband && <path d="M-45 32 L-27 17 M-45 32 L-34 31 M-45 32 L-44 21" className="proband-arrow" />}
                <text y="42" textAnchor="middle" className="person-id">{person.id}</text>
                {reveal && person.phenotypeNote && <text y="57" textAnchor="middle" className="person-note">{person.phenotypeNote}</text>}
              </g>
            );
          })}
        </svg>
      </div>
      <div className="pedigree-bottom">
        <div className="pedigree-legend" aria-label="Leyenda del pedigrí">
          <span><i className="legend-square affected" /> Afectado</span>
          <span><i className="legend-square" /> No afectado</span>
          <span><i className="legend-circle"><b /></i> Portador</span>
          <span><ArrowDownLeft size={14} /> Probando</span>
        </div>
        {selected && (
          <div className="person-inspector" key={selected.id}>
            <div className="inspector-icon"><CircleDot size={17} /></div>
            <div><span>{selected.id} · {selected.label}</span><p>{selected.detail}</p></div>
          </div>
        )}
      </div>
      <div className="pedigree-summary"><Info size={16} /><p>{pedigree.summary}</p></div>
    </div>
  );
}
