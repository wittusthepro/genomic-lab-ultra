import { ScanFace } from "lucide-react";
import type { ClinicalCase } from "@/lib/genetics/types";

export function ClinicalPortrait({ caseData }: { caseData: ClinicalCase }) {
  const male = caseData.proband.sex === "male";
  const seedTone = [...caseData.seed].reduce((total, char) => total + char.charCodeAt(0), 0);
  const skin = ["#d6a77d", "#b97955", "#e3bd96", "#8c583f", "#c9936a"][seedTone % 5];
  const hair = ["#172027", "#3c2b24", "#6c5138", "#111418"][seedTone % 4];
  return (
    <div className="clinical-portrait" aria-label="Reconstrucción clínica digital del paciente ficticio">
      <svg viewBox="0 0 680 500" role="img" aria-label={`Reconstrucción de ${caseData.proband.name}, paciente ficticio de ${caseData.proband.age} años`}>
        <defs>
          <radialGradient id="portrait-bg" cx="60%" cy="40%" r="70%"><stop offset="0" stopColor="#173841" /><stop offset="1" stopColor="#091218" /></radialGradient>
          <linearGradient id="coat" x1="0" y1="0" x2="1" y2="1"><stop stopColor="#d9e5e4" /><stop offset="1" stopColor="#789096" /></linearGradient>
          <filter id="soft-shadow"><feDropShadow dx="0" dy="12" stdDeviation="16" floodColor="#000" floodOpacity=".35" /></filter>
        </defs>
        <rect width="680" height="500" fill="url(#portrait-bg)" />
        <g opacity=".12" stroke="#7ee7d5" strokeWidth="1">
          {Array.from({ length: 12 }, (_, index) => <line key={`v${index}`} x1={index * 62} x2={index * 62} y1="0" y2="500" />)}
          {Array.from({ length: 9 }, (_, index) => <line key={`h${index}`} x1="0" x2="680" y1={index * 62} y2={index * 62} />)}
        </g>
        <circle cx="475" cy="212" r="175" fill="none" stroke="#5eead4" strokeOpacity=".15" />
        <circle cx="475" cy="212" r="150" fill="none" stroke="#5eead4" strokeOpacity=".12" strokeDasharray="3 8" />
        <g filter="url(#soft-shadow)">
          <path d="M295 500 Q300 360 405 346 L534 346 Q638 370 654 500" fill="url(#coat)" />
          <path d="M423 330 L423 375 Q473 408 521 373 L521 325" fill={skin} />
          <ellipse cx="474" cy="236" rx="92" ry="120" fill={skin} />
          <ellipse cx="381" cy="248" rx="13" ry="25" fill={skin} />
          <ellipse cx="566" cy="248" rx="13" ry="25" fill={skin} />
          <path d={male ? "M382 225 Q373 104 474 100 Q577 108 567 227 L548 174 Q482 148 398 184 Z" : "M376 261 Q349 101 474 88 Q598 103 575 277 L550 225 L546 166 Q472 137 397 180 L393 275 Z"} fill={hair} />
          <path d="M420 226 Q438 215 454 225" stroke="#392e29" strokeWidth="5" strokeLinecap="round" fill="none" />
          <path d="M494 225 Q513 214 530 225" stroke="#392e29" strokeWidth="5" strokeLinecap="round" fill="none" />
          <ellipse cx="438" cy="237" rx="5" ry="7" fill="#14232b" /><ellipse cx="511" cy="237" rx="5" ry="7" fill="#14232b" />
          <path d="M477 235 L468 278 L484 279" stroke="#805e49" strokeWidth="3" fill="none" strokeLinecap="round" />
          <path d="M441 307 Q476 318 510 304" stroke="#825b52" strokeWidth="4" fill="none" strokeLinecap="round" />
          {male && <path d="M420 292 Q474 356 529 290 Q515 356 474 360 Q431 351 420 292" fill={hair} opacity=".18" />}
          <path d="M411 356 L474 415 L536 355 L561 500 L386 500 Z" fill="#18313a" />
          <path d="M411 356 L474 415 L436 441 L390 370 M536 355 L474 415 L511 441 L555 370" fill="#e4efed" opacity=".85" />
        </g>
        <g fill="#a9fff0">
          <circle cx="438" cy="237" r="17" fill="none" stroke="#a9fff0" strokeOpacity=".35" strokeDasharray="2 4" />
          <path d="M414 237 H349 L324 210" stroke="#a9fff0" strokeOpacity=".5" fill="none" />
          <circle cx="324" cy="210" r="3" />
        </g>
        <g fontFamily="monospace" fontSize="10" fill="#9bc5c2" letterSpacing="1.2">
          <text x="28" y="42">RECONSTRUCCIÓN CLÍNICA PARAMÉTRICA</text>
          <text x="28" y="61">PACIENTE FICTICIO · SIN IDENTIDAD REAL</text>
          <text x="28" y="450">EDAD {caseData.proband.age}</text>
          <text x="28" y="468">INICIO {caseData.proband.onset}</text>
          <text x="534" y="42">SCAN 01</text>
        </g>
      </svg>
      <div className="portrait-caption"><ScanFace size={15} /><span>Reconstrucción digital; los hallazgos válidos constan en anamnesis y exploración.</span></div>
    </div>
  );
}
