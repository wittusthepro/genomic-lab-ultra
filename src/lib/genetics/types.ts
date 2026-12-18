export type CategoryId =
  | "ad"
  | "ar"
  | "xr"
  | "xd"
  | "y"
  | "mitochondrial"
  | "multifactorial"
  | "penetrance"
  | "anticipation"
  | "imprinting"
  | "pleiotropy";

export type PedigreePattern = "AD" | "AR" | "XR" | "XD" | "Y" | "MT" | "MULTI" | "IMPRINT";
export type TestId =
  | "karyotype"
  | "sanger"
  | "ngs"
  | "repeat-pcr"
  | "methylation"
  | "upd-microsatellites"
  | "mlpa"
  | "mtdna"
  | "biochemistry"
  | "prs";
export type SequenceKind = "snv" | "repeat" | "deletion" | "methylation" | "snp" | "mitochondrial" | "polygenic" | "structural";
export type RiskBasis = "punnett" | "bayesian" | "empiric" | "transmission";

export interface Category {
  id: CategoryId;
  index: string;
  name: string;
  shortName: string;
  description: string;
  signature: string;
  color: string;
}

export interface Disease {
  id: string;
  name: string;
  category: CategoryId;
  gene: string;
  chromosome: string;
  inheritance: string;
  mutation: string;
  trick: string;
  mechanism: string;
  phenotype: string[];
  history: string;
  keyTests: TestId[];
  labFinding: string;
  dnaChange: string;
  proteinChange: string;
  sequenceKind: SequenceKind;
  pedigree: PedigreePattern;
  recurrenceRisk: number;
  riskBasis: RiskBasis;
  riskQuestion: string;
  riskExplanation: string;
  counseling: string;
  pearl: string;
  prevalence: string;
  reference: string;
  penetrance?: number;
  repeatUnit?: "CAG" | "CTG" | "GAA" | "CGG";
  normalRepeats?: number;
  pathogenicRepeats?: number;
}

export interface Person {
  id: string;
  generation: number;
  sex: "male" | "female";
  affected: boolean;
  carrier?: boolean;
  deceased?: boolean;
  proband?: boolean;
  x: number;
  y: number;
  label: string;
  detail: string;
  parents?: [string, string];
  partner?: string;
  phenotypeNote?: string;
}

export interface Pedigree {
  people: Person[];
  generations: number;
  summary: string;
  consanguinity?: boolean;
}

export interface MolecularResult {
  test: TestId;
  informative: boolean;
  title: string;
  finding: string;
  interpretation: string;
  wildFasta: string;
  mutantFasta: string;
  wildSequence: string;
  mutantSequence: string;
  wildLabel: string;
  mutantLabel: string;
  variant: string;
  codonsWild: string[];
  codonsMutant: string[];
  metricLabel: string;
  metricValue: string;
  gelLanes: { label: string; bands: number[] }[];
}

export interface OrderedTest {
  test: TestId;
  result: MolecularResult;
  orderedAt: string;
}

export interface CounselingModel {
  question: string;
  risk: number;
  displayRisk: string;
  basis: RiskBasis;
  methodOptions: { id: RiskBasis; label: string }[];
  explanation: string;
  calculation: string[];
  punnett?: { headers: string[]; rows: { allele: string; cells: { label: string; affected: boolean }[] }[] };
  options: number[];
}

export interface ClinicalCase {
  id: string;
  seed: string;
  caseNumber: number;
  title: string;
  diseaseId: string;
  category: CategoryId;
  demo: boolean;
  createdAt: string;
  proband: {
    name: string;
    age: number;
    sex: "male" | "female";
    ageLabel: string;
    pronoun: string;
    origin: "inherited" | "de-novo";
    expressivity: "leve" | "moderada" | "grave";
    onset: number;
  };
  chiefComplaint: string;
  history: string;
  examination: string[];
  findingsOptions: { id: string; text: string; key: boolean }[];
  pedigree: Pedigree;
  patternOptions: { id: PedigreePattern; label: string }[];
  correctPattern: PedigreePattern;
  molecular: MolecularResult;
  requiredTests: TestId[];
  availableTests: TestId[];
  differentialOptions: string[];
  mechanismOptions: string[];
  correctMechanism: string;
  counseling: CounselingModel;
  hints: Record<string, string[]>;
  pathologySteps: { title: string; text: string }[];
  mermaid: string;
  image?: string;
}

export interface CaseState {
  currentStation: number;
  unlockedStation: number;
  completedStations: number[];
  findingsSelected: string[];
  patternAttempts: number;
  orderedTests: OrderedTest[];
  diagnosisAttempts: number;
  riskAttempts: number;
  hintsUsed: Record<string, number>;
  revealedHints: Record<string, string[]>;
  score: number;
  xp: number;
  diagnosisCorrect: boolean;
  riskCorrect: boolean;
  feedback?: { type: "success" | "error" | "info"; title: string; message: string };
  startedAt: string;
  completedAt?: string;
}

export interface AttemptRecord {
  id: string;
  caseId: string;
  station: number;
  kind: string;
  correct: boolean;
  payload: unknown;
  feedback: string;
  createdAt: string;
}

export const TESTS: { id: TestId; name: string; short: string; description: string; bestFor: string }[] = [
  { id: "karyotype", name: "Cariotipo G-banding", short: "Cariotipo", description: "Número y estructura cromosómica a resolución de 5–10 Mb.", bestFor: "Aneuploidías y reordenamientos grandes" },
  { id: "sanger", name: "Secuenciación Sanger", short: "Sanger", description: "Lectura dirigida bidireccional de una variante o exón.", bestFor: "Variantes puntuales conocidas y confirmación" },
  { id: "ngs", name: "Panel NGS / exoma", short: "NGS", description: "Análisis paralelo de genes con cobertura y profundidad.", bestFor: "Heterogeneidad genética y variantes SNV/indel" },
  { id: "repeat-pcr", name: "PCR de repeticiones + Southern", short: "PCR repeticiones", description: "Dimensiona expansiones y distingue premutación de mutación completa.", bestFor: "Trinucleótidos y alelos grandes" },
  { id: "methylation", name: "Análisis de metilación", short: "Metilación", description: "Estudia el estado epigenético parental de una región improntada.", bestFor: "Defectos de impronta" },
  { id: "upd-microsatellites", name: "Microsatélites para UPD", short: "UPD / STR", description: "Compara alelos STR del probando y ambos progenitores.", bestFor: "Disomía uniparental e iso/heterodisomía" },
  { id: "mlpa", name: "MLPA / dosificación", short: "MLPA", description: "Cuantifica dosis de exones o regiones críticas.", bestFor: "Deleciones y duplicaciones" },
  { id: "mtdna", name: "Secuenciación mtDNA + heteroplasmia", short: "mtDNA", description: "Detecta variantes mitocondriales y estima carga mutante.", bestFor: "ADNmt y heteroplasmia" },
  { id: "biochemistry", name: "Perfil bioquímico dirigido", short: "Bioquímica", description: "Metabolitos y enzimas como lectura funcional del genotipo.", bestFor: "Errores congénitos del metabolismo" },
  { id: "prs", name: "Panel poligénico + riesgo empírico", short: "Riesgo poligénico", description: "Integra múltiples alelos, exposición y recurrencia familiar.", bestFor: "Rasgos multifactoriales; no prueba diagnóstica aislada" },
];

export const PATTERN_LABELS: Record<PedigreePattern, string> = {
  AD: "Autosómico dominante",
  AR: "Autosómico recesivo",
  XR: "Recesivo ligado a X",
  XD: "Dominante ligado a X",
  Y: "Holándrico / ligado a Y",
  MT: "Mitocondrial materno",
  MULTI: "Poligénico / multifactorial",
  IMPRINT: "Impronta / disomía uniparental",
};
