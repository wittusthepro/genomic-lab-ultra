import { CATEGORIES, DISEASES, DISEASE_MAP, RISK_METHOD_LABELS } from "./diseases";
import { PATTERN_LABELS, TESTS } from "./types";
import type {
  CaseState,
  CategoryId,
  ClinicalCase,
  CounselingModel,
  Disease,
  MolecularResult,
  Pedigree,
  PedigreePattern,
  Person,
  RiskBasis,
  TestId,
} from "./types";

function hashSeed(input: string) {
  let hash = 2166136261;
  for (let i = 0; i < input.length; i += 1) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

export function createRng(seed: string) {
  let value = hashSeed(seed) || 1;
  return () => {
    value += 0x6d2b79f5;
    let t = value;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function pick<T>(items: T[], rng: () => number): T {
  return items[Math.floor(rng() * items.length)] as T;
}

function shuffle<T>(items: T[], rng: () => number) {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1));
    [copy[i], copy[j]] = [copy[j] as T, copy[i] as T];
  }
  return copy;
}

function int(min: number, max: number, rng: () => number) {
  return Math.floor(rng() * (max - min + 1)) + min;
}

function ageFor(disease: Disease, rng: () => number, demo: boolean) {
  if (demo) return 30;
  if (["rett", "incontinentia-pigmenti", "ame", "tay-sachs"].includes(disease.id)) return int(1, 7, rng);
  if (["duchenne", "lesch-nyhan", "daltonismo", "polidactilia", "waardenburg", "albinismo-oca1"].includes(disease.id)) return int(5, 16, rng);
  if (["prader-willi", "angelman", "beckwith-wiedemann", "silver-russell", "labio-paladar-hendido", "tubo-neural"].includes(disease.id)) return int(1, 12, rng);
  if (["diabetes-tipo-2", "hipertension-esencial", "azfa", "azfc", "hipertricosis-auricular"].includes(disease.id)) return int(28, 58, rng);
  if (disease.category === "anticipation") return int(20, 43, rng);
  return int(12, 45, rng);
}

function sexFor(disease: Disease, rng: () => number, demo: boolean): "male" | "female" {
  if (demo) return "male";
  if (disease.category === "y" || ["rett", "incontinentia-pigmenti"].includes(disease.id)) return disease.id === "disgenesia-sry" ? "female" : disease.category === "y" ? "male" : "female";
  if (disease.category === "xr") return disease.id === "fabry" && rng() < 0.25 ? "female" : "male";
  return rng() < 0.5 ? "male" : "female";
}

function originFor(disease: Disease, rng: () => number, demo: boolean): "inherited" | "de-novo" {
  if (demo) return "inherited";
  if (["rett", "kearns-sayre", "disgenesia-sry"].includes(disease.id)) return "de-novo";
  if (disease.category === "imprinting" || disease.category === "multifactorial") return "de-novo";
  if (["acondroplasia", "nf1"].includes(disease.id) && rng() < 0.55) return "de-novo";
  if (["ad", "xd", "y", "penetrance"].includes(disease.category) && rng() < 0.18) return "de-novo";
  return "inherited";
}

const distractorFindings = [
  "Fiebre diaria documentada desde el nacimiento",
  "Pérdida completa de la audición tras ruido intenso",
  "Plaquetas persistentemente por debajo de 20 000/µL",
  "Ceguera nocturna progresiva desde la infancia",
  "Ictericia obstructiva con colestasis grave",
  "Ausencia congénita de ambos riñones",
  "Dolor torácico únicamente con esfuerzo y ECG normal",
  "Erupción generalizada después de cada comida",
];

function person(
  id: string,
  generation: number,
  sex: "male" | "female",
  affected: boolean,
  x: number,
  label: string,
  detail: string,
  extra: Partial<Person> = {},
): Person {
  return { id, generation, sex, affected, x, y: 68 + (generation - 1) * 142, label, detail, ...extra };
}

function pedigreeFor(disease: Disease, caseSeed: string, sex: "male" | "female", origin: "inherited" | "de-novo", demo: boolean): Pedigree {
  const rng = createRng(`${caseSeed}:pedigree`);
  const people: Person[] = [];
  const pattern = disease.pedigree;
  const probandSex = sex;
  const inheritedAffected = origin === "inherited";

  if (pattern === "AD") {
    const transmissionSex: "male" | "female" = disease.category === "anticipation" ? "male" : rng() < 0.5 ? "male" : "female";
    const nonPenetrant = disease.category === "penetrance" && inheritedAffected;
    people.push(
      person("I-1", 1, transmissionSex, inheritedAffected, 275, "Abuelo/a", inheritedAffected ? (demo ? "Corea y deterioro cognitivo de inicio a los 58 años" : disease.phenotype[0]) : "Sin fenotipo relacionado", { partner: "I-2", deceased: true, phenotypeNote: demo ? "42 CAG · inicio 58" : undefined }),
      person("I-2", 1, transmissionSex === "male" ? "female" : "male", false, 425, "Abuelo/a", "Sin antecedentes ni variantes conocidas", { partner: "I-1", deceased: rng() < 0.35 }),
      person("II-1", 2, transmissionSex, inheritedAffected && !nonPenetrant, 275, transmissionSex === "male" ? "Padre" : "Madre", nonPenetrant ? "Portador/a obligado/a sin fenotipo: penetrancia incompleta" : inheritedAffected ? (demo ? "Corea e irritabilidad desde los 43 años" : disease.phenotype[0]) : "Sin variante detectable en sangre", { parents: ["I-1", "I-2"], partner: "II-2", carrier: nonPenetrant, phenotypeNote: demo ? "49 CAG · inicio 43" : nonPenetrant ? "Portador no penetrante" : undefined }),
      person("II-2", 2, transmissionSex === "male" ? "female" : "male", false, 425, transmissionSex === "male" ? "Madre" : "Padre", "Sin antecedentes familiares de la enfermedad", { partner: "II-1" }),
      person("III-1", 3, probandSex, true, 200, "Probando", demo ? "Torpeza, corea distal y deterioro ejecutivo desde los 28 años" : disease.phenotype.slice(0, 2).join("; "), { parents: ["II-1", "II-2"], proband: true, phenotypeNote: demo ? "61 CAG · inicio 28" : "Caso índice" }),
      person("III-2", 3, probandSex === "male" ? "female" : "male", inheritedAffected && rng() < 0.5, 400, "Hermano/a", inheritedAffected && rng() < 0.5 ? "Evaluación clínica en curso" : "Asintomático/a; no se ha realizado prueba predictiva", { parents: ["II-1", "II-2"] }),
      person("III-3", 3, probandSex, false, 600, "Hermano/a", "Sin manifestaciones; estado molecular no disponible", { parents: ["II-1", "II-2"] }),
    );
    return { people, generations: 3, summary: demo ? "Tres generaciones con inicio descendente: 58 → 43 → 28 años. La transmisión paterna acompaña el aumento CAG." : nonPenetrant ? "Un progenitor clínicamente sano conecta dos generaciones afectadas: podría ser portador no penetrante." : origin === "de-novo" ? "Solo el probando presenta el fenotipo; ambas generaciones previas están sanas." : "Afectación vertical en tres generaciones, con ambos sexos potencialmente implicados." };
  }

  if (pattern === "AR") {
    people.push(
      person("I-1", 1, "female", false, 275, "Abuela", "Portadora presunta; sin enfermedad", { partner: "I-2", carrier: true }),
      person("I-2", 1, "male", false, 425, "Abuelo", "Sin enfermedad; estudio no disponible", { partner: "I-1" }),
      person("II-1", 2, "female", false, 275, "Madre", "Portadora confirmada en el escenario", { parents: ["I-1", "I-2"], partner: "II-2", carrier: true }),
      person("II-2", 2, "male", false, 425, "Padre", "Portador confirmado en el escenario", { partner: "II-1", carrier: true }),
      person("III-1", 3, probandSex, true, 200, "Probando", disease.phenotype.slice(0, 2).join("; "), { parents: ["II-1", "II-2"], proband: true }),
      person("III-2", 3, "male", false, 400, "Hermano", "Sano; portador en el modelo", { parents: ["II-1", "II-2"], carrier: true }),
      person("III-3", 3, "female", rng() < 0.25, 600, "Hermana", "Evaluación bioquímica y molecular completada", { parents: ["II-1", "II-2"] }),
    );
    return { people, generations: 3, summary: "Padres sanos con un hijo afectado y agrupación de casos en la misma sibship; ambos sexos pueden afectarse.", consanguinity: rng() < 0.18 };
  }

  if (pattern === "XR") {
    people.push(
      person("I-1", 1, "female", false, 275, "Abuela materna", "Portadora; posible fenotipo leve según inactivación X", { partner: "I-2", carrier: true }),
      person("I-2", 1, "male", false, 425, "Abuelo materno", "No afectado", { partner: "I-1" }),
      person("II-1", 2, "female", false, 275, "Madre", "Portadora heterocigota", { parents: ["I-1", "I-2"], partner: "II-2", carrier: true }),
      person("II-2", 2, "male", false, 425, "Padre", "No afectado; no transmite X a hijos varones", { partner: "II-1" }),
      person("II-3", 2, "male", true, 650, "Tío materno", disease.phenotype.slice(0, 2).join("; "), { parents: ["I-1", "I-2"] }),
      person("III-1", 3, probandSex, true, 200, "Probando", disease.phenotype.slice(0, 2).join("; "), { parents: ["II-1", "II-2"], proband: true }),
      person("III-2", 3, "female", false, 400, "Hermana", "Portadora en el escenario; requiere valoración individual", { parents: ["II-1", "II-2"], carrier: true }),
      person("III-3", 3, "male", false, 600, "Hermano", "No afectado", { parents: ["II-1", "II-2"] }),
    );
    return { people, generations: 3, summary: "Varones afectados conectados por mujeres portadoras en la línea materna. No existe transmisión padre–hijo." };
  }

  if (pattern === "XD") {
    const inherited = origin === "inherited";
    people.push(
      person("I-1", 1, "female", inherited, 275, "Abuela materna", inherited ? (disease.id.includes("fragil") ? "Premutación o fenotipo variable" : disease.phenotype[0]) : "Sin fenotipo", { partner: "I-2", carrier: disease.id.includes("fragil") }),
      person("I-2", 1, "male", disease.id.includes("fragil") && inherited, 425, "Abuelo materno", disease.id.includes("fragil") && inherited ? "Temblor y ataxia tardía compatible con FXTAS" : "No afectado", { partner: "I-1" }),
      person("II-1", 2, "female", inherited && disease.id !== "x-fragil-xd", 275, "Madre", inherited ? (disease.id.includes("fragil") ? "Portadora de expansión FMR1; evaluar FXPOI" : "Fenotipo leve o completo según inactivación X") : "Variante no detectada en sangre", { parents: ["I-1", "I-2"], partner: "II-2", carrier: inherited }),
      person("II-2", 2, "male", false, 425, "Padre", "No afectado", { partner: "II-1" }),
      person("III-1", 3, probandSex, true, 200, "Probando", disease.phenotype.slice(0, 2).join("; "), { parents: ["II-1", "II-2"], proband: true }),
      person("III-2", 3, "female", inherited && rng() < 0.5, 400, "Hermana", inherited ? "Expresividad distinta a la del probando" : "No afectada", { parents: ["II-1", "II-2"] }),
      person("III-3", 3, "male", inherited && !["rett", "incontinentia-pigmenti"].includes(disease.id) && rng() < 0.4, 600, "Hermano", inherited ? "La gravedad depende de hemizigosidad y mecanismo" : "No afectado", { parents: ["II-1", "II-2"], deceased: inherited && disease.id === "incontinentia-pigmenti" }),
    );
    return { people, generations: 3, summary: origin === "de-novo" ? "Caso aislado compatible con variante dominante de novo; la ausencia de antecedentes no excluye X dominante." : "Transmisión materna a hijos de ambos sexos; la gravedad varía por sexo e inactivación de X." };
  }

  if (pattern === "Y") {
    people.push(
      person("I-1", 1, "male", inheritedAffected, 275, "Abuelo paterno", inheritedAffected ? "Rasgo presente en línea paterna" : "Sin el rasgo", { partner: "I-2" }),
      person("I-2", 1, "female", false, 425, "Abuela paterna", "No aplica transmisión de Y", { partner: "I-1" }),
      person("II-1", 2, "male", inheritedAffected, 275, "Padre", inheritedAffected ? "Comparte el hallazgo; fertilidad documentada" : "Cariotipo y marcadores sin el evento del probando", { parents: ["I-1", "I-2"], partner: "II-2" }),
      person("II-2", 2, "female", false, 425, "Madre", "Sin afectación", { partner: "II-1" }),
      person("III-1", 3, disease.id === "disgenesia-sry" ? "female" : "male", true, 200, "Probando", disease.phenotype.slice(0, 2).join("; "), { parents: ["II-1", "II-2"], proband: true, phenotypeNote: disease.id === "disgenesia-sry" ? "46,XY · fenotipo femenino" : undefined }),
      person("III-2", 3, "male", inheritedAffected, 400, "Hermano", inheritedAffected ? "Mismo linaje Y" : "No afectado", { parents: ["II-1", "II-2"] }),
      person("III-3", 3, "female", false, 600, "Hermana", "No hereda cromosoma Y", { parents: ["II-1", "II-2"] }),
    );
    return { people, generations: 3, summary: origin === "de-novo" ? "Evento confinado al probando; no se observa línea paterna afectada." : "Solo varones de la línea paterna presentan el hallazgo; las mujeres no lo transmiten." };
  }

  if (pattern === "MT") {
    const sporadic = disease.id === "kearns-sayre";
    people.push(
      person("I-1", 1, "female", !sporadic && rng() < 0.6, 275, "Abuela materna", sporadic ? "Sin antecedentes" : "Hipoacusia, diabetes o fenotipo subclínico según umbral", { partner: "I-2", carrier: !sporadic }),
      person("I-2", 1, "male", false, 425, "Abuelo materno", "No transmite ADNmt", { partner: "I-1" }),
      person("II-1", 2, "female", !sporadic && rng() < 0.55, 275, "Madre", sporadic ? "Sin deleción detectable" : "Portadora de ADNmt; manifestaciones variables", { parents: ["I-1", "I-2"], partner: "II-2", carrier: !sporadic }),
      person("II-2", 2, "male", false, 425, "Padre", "Sin afectación ni transmisión mitocondrial", { partner: "II-1" }),
      person("II-3", 2, "male", !sporadic && rng() < 0.5, 650, "Tío materno", sporadic ? "No afectado" : "Fenotipo distinto por heteroplasmia/penetrancia", { parents: ["I-1", "I-2"], carrier: !sporadic }),
      person("III-1", 3, probandSex, true, 200, "Probando", disease.phenotype.slice(0, 2).join("; "), { parents: ["II-1", "II-2"], proband: true }),
      person("III-2", 3, "female", !sporadic && rng() < 0.4, 400, "Hermana", sporadic ? "No afectada" : "Carga mutante distinta; actualmente asintomática", { parents: ["II-1", "II-2"], carrier: !sporadic }),
      person("III-3", 3, "male", !sporadic && rng() < 0.5, 600, "Hermano", sporadic ? "No afectado" : "Evaluación clínica en curso", { parents: ["II-1", "II-2"], carrier: !sporadic }),
    );
    return { people, generations: 3, summary: sporadic ? "Caso aislado: las deleciones únicas grandes suelen ser esporádicas, pese a localizar en ADNmt." : "Variantes y síntomas se concentran en línea materna, con ambos sexos y expresividad desigual por heteroplasmia." };
  }

  if (pattern === "MULTI") {
    people.push(
      person("I-1", 1, "female", rng() < 0.5, 275, "Abuela", "Antecedente del mismo rasgo o enfermedad relacionada", { partner: "I-2" }),
      person("I-2", 1, "male", false, 425, "Abuelo", "Sin antecedente conocido", { partner: "I-1" }),
      person("II-1", 2, "female", rng() < 0.55, 275, "Madre", "Presenta susceptibilidad o enfermedad de inicio variable", { parents: ["I-1", "I-2"], partner: "II-2" }),
      person("II-2", 2, "male", false, 425, "Padre", "Sin enfermedad; exposiciones compartidas posibles", { partner: "II-1" }),
      person("II-3", 2, "male", rng() < 0.5, 650, "Tío materno", "Fenotipo relacionado; no hay proporción mendeliana", { parents: ["I-1", "I-2"] }),
      person("III-1", 3, probandSex, true, 200, "Probando", disease.phenotype.slice(0, 2).join("; "), { parents: ["II-1", "II-2"], proband: true }),
      person("III-2", 3, "female", rng() < 0.2, 400, "Hermana", "Riesgo mayor que poblacional, no destino fijo", { parents: ["II-1", "II-2"] }),
      person("III-3", 3, "male", false, 600, "Hermano", "No afectado a la edad actual", { parents: ["II-1", "II-2"] }),
    );
    return { people, generations: 3, summary: "Agregación familiar sin proporción mendeliana ni transmisión obligada; influyen parentesco, ambiente y edad." };
  }

  people.push(
    person("I-1", 1, "female", false, 275, "Abuela materna", "Sin fenotipo; aporte parental relevante para la impronta", { partner: "I-2" }),
    person("I-2", 1, "male", false, 425, "Abuelo materno", "Sin fenotipo", { partner: "I-1" }),
    person("II-1", 2, "female", false, 275, "Madre", "Fenotipo sano; estudio de origen parental requerido", { parents: ["I-1", "I-2"], partner: "II-2" }),
    person("II-2", 2, "male", false, 425, "Padre", "Fenotipo sano; estudio de origen parental requerido", { partner: "II-1" }),
    person("III-1", 3, probandSex, true, 200, "Probando", `${disease.phenotype[0]}; cariotipo y dosis cromosómica sin deleción`, { parents: ["II-1", "II-2"], proband: true }),
    person("III-2", 3, "female", false, 400, "Hermana", "Metilación en rango de control", { parents: ["II-1", "II-2"] }),
    person("III-3", 3, "male", false, 600, "Hermano", "No afectado", { parents: ["II-1", "II-2"] }),
  );
  return { people, generations: 3, summary: "Caso aislado con dos copias cromosómicas en dosis normal; el dato decisivo es el origen parental y la metilación, no la cantidad." };
}

function randomCodingSequence(rng: () => number, length = 72) {
  const bases = ["A", "C", "G", "T"];
  let sequence = "ATG";
  while (sequence.length < length) sequence += pick(bases, rng);
  return sequence.slice(0, length);
}

function chunkBases(sequence: string) {
  return sequence.match(/.{1,3}/g) ?? [];
}

function fasta(sequence: string, header: string) {
  return `>${header}\n${sequence.match(/.{1,60}/g)?.join("\n") ?? sequence}`;
}

function molecularFor(disease: Disease, caseSeed: string, demo: boolean): MolecularResult {
  const rng = createRng(`${caseSeed}:molecule`);
  let wildSequence = randomCodingSequence(rng);
  let mutantSequence = wildSequence;
  let repeatsNormal = disease.normalRepeats ?? 18;
  let repeatsMutant = disease.pathogenicRepeats ?? 46;

  if (disease.sequenceKind === "repeat" && disease.repeatUnit) {
    repeatsNormal = disease.normalRepeats ?? 18;
    repeatsMutant = demo ? 61 : Math.max(disease.pathogenicRepeats ?? 46, int(Math.max(40, Math.floor((disease.pathogenicRepeats ?? 46) * 0.82)), Math.floor((disease.pathogenicRepeats ?? 46) * 1.18), rng));
    const leftFlank = disease.gene === "HTT" ? "ATGGCGACCCTGGAAAAGCTGATGAAGGCCTTCGAGTCCCTCAAGTCCTTCCAG" : "ATGGCTGACCTGGAGGCTGCTGACGAGTTCGGC";
    const rightFlank = disease.gene === "HTT" ? "CAGCAGCAGCAACAGCCGCCACCGCCGCCGCCGCCGCCGCCTCCTCAGCTTCCTCAGCCGCCGCCG" : "GCTGAGTTCGAGGCTTCCGAGGACCTGATGTAA";
    wildSequence = `${leftFlank}${disease.repeatUnit.repeat(repeatsNormal)}${rightFlank}`;
    mutantSequence = `${leftFlank}${disease.repeatUnit.repeat(repeatsMutant)}${rightFlank}`;
  } else if (["snv", "snp", "mitochondrial"].includes(disease.sequenceKind)) {
    const position = int(18, wildSequence.length - 12, rng);
    const alternatives = ["A", "C", "G", "T"].filter((base) => base !== wildSequence[position]);
    mutantSequence = `${wildSequence.slice(0, position)}${pick(alternatives, rng)}${wildSequence.slice(position + 1)}`;
  } else if (disease.sequenceKind === "deletion") {
    const start = 24;
    const length = disease.id === "fibrosis-quistica" ? 3 : 9;
    mutantSequence = `${wildSequence.slice(0, start)}${wildSequence.slice(start + length)}`;
  } else if (disease.sequenceKind === "structural") {
    const start = 21;
    const segment = wildSequence.slice(start, start + 15);
    const complement = segment.split("").reverse().map((base) => ({ A: "T", T: "A", C: "G", G: "C" })[base] ?? base).join("");
    mutantSequence = `${wildSequence.slice(0, start)}${complement}${wildSequence.slice(start + 15)}`;
  } else if (disease.sequenceKind === "polygenic") {
    const chars = wildSequence.split("");
    [15, 27, 42, 54].forEach((position) => {
      const alternatives = ["A", "C", "G", "T"].filter((base) => base !== chars[position]);
      chars[position] = pick(alternatives, rng) as string;
    });
    mutantSequence = chars.join("");
  }

  const heteroplasmy = int(38, 91, rng);
  const prs = int(72, 96, rng);
  const wildLabel = disease.sequenceKind === "repeat" ? `${disease.gene} · control ${repeatsNormal} ${disease.repeatUnit}` : `${disease.gene} · alelo de referencia didáctico`;
  const mutantLabel = disease.sequenceKind === "repeat" ? `${disease.gene} · probando ${repeatsMutant} ${disease.repeatUnit}` : `${disease.gene} · alelo del probando`;
  const wildFasta = fasta(wildSequence, `${wildLabel.replaceAll(" ", "_")}|SIMULACION_EDUCATIVA`);
  const mutantFasta = fasta(mutantSequence, `${mutantLabel.replaceAll(" ", "_")}|${disease.dnaChange.replaceAll(" ", "_")}|SIMULACION_EDUCATIVA`);
  const test = disease.keyTests[0];
  const metricLabel = disease.sequenceKind === "repeat" ? `Repeticiones ${disease.repeatUnit}` : disease.sequenceKind === "mitochondrial" ? "Carga mutante (tejido del caso)" : disease.sequenceKind === "methylation" ? "Dosis / origen parental" : disease.sequenceKind === "polygenic" ? "Percentil poligénico contextual" : "Cigocidad";
  const metricValue = disease.sequenceKind === "repeat" ? `${repeatsNormal} → ${repeatsMutant}` : disease.sequenceKind === "mitochondrial" ? `${heteroplasmy}%` : disease.sequenceKind === "methylation" ? "2 copias · patrón parental anormal" : disease.sequenceKind === "polygenic" ? `P${prs} · no diagnóstico` : disease.inheritance.includes("recesiva") || disease.inheritance.includes("Recesiva") ? "Dos alelos en trans" : "Heterocigota / hemizigota según caso";

  return {
    test,
    informative: true,
    title: `${TESTS.find((item) => item.id === test)?.name ?? test} · informe molecular`,
    finding: disease.labFinding,
    interpretation: `${disease.dnaChange}; ${disease.proteinChange}. La secuencia mostrada es un fragmento didáctico simulado, no una secuencia de referencia clínica.`,
    wildFasta,
    mutantFasta,
    wildSequence,
    mutantSequence,
    wildLabel,
    mutantLabel,
    variant: disease.dnaChange,
    codonsWild: chunkBases(wildSequence),
    codonsMutant: chunkBases(mutantSequence),
    metricLabel,
    metricValue,
    gelLanes: disease.sequenceKind === "repeat"
      ? [{ label: "Control", bands: [Math.max(12, 82 - repeatsNormal * 0.7)] }, { label: "Probando", bands: [Math.max(7, 82 - repeatsMutant * 0.7)] }, { label: "Marcador", bands: [12, 26, 40, 55, 72] }]
      : disease.sequenceKind === "methylation"
        ? [{ label: "Control normal", bands: [25, 55] }, { label: "Probando", bands: [25] }, { label: "Control PWS/AS", bands: [55] }]
        : [{ label: "Control", bands: [32] }, { label: "Probando", bands: disease.sequenceKind === "deletion" ? [43] : [32, 48] }, { label: "Negativo", bands: [] }],
  };
}

function counselingFor(disease: Disease, origin: "inherited" | "de-novo", rng: () => number): CounselingModel {
  let risk = disease.recurrenceRisk;
  let basis: RiskBasis = disease.riskBasis;
  let question = disease.riskQuestion;
  let explanation = disease.riskExplanation;
  if (origin === "de-novo" && ["ad", "xd", "penetrance"].includes(disease.category) && !["rett"].includes(disease.id)) {
    risk = 1;
    basis = "bayesian";
    question = "Los progenitores no portan la variante en sangre tras un evento de novo. ¿Qué estimación docente conservadora usamos para recurrencia por mosaicismo germinal?";
    explanation = "Se adopta ≈1% como estimación educativa, no 0%, porque el mosaicismo germinal puede no detectarse en sangre. Si un progenitor porta la variante constitutiva, el riesgo dominante sería 50%.";
  }
  const candidates = [risk, risk === 50 ? 25 : 50, risk === 25 ? 50 : 25, risk === 100 ? 0 : 100, risk === 1 ? 0 : 1, risk === 4 ? 25 : 4, risk === 10 ? 50 : 10, risk === 40 ? 25 : 40, risk === 30 ? 50 : 30, 75];
  const options = shuffle([...new Set(candidates)].slice(0, 5), rng).slice(0, 4);
  if (!options.includes(risk)) options[0] = risk;
  let calculation = basis === "punnett"
    ? risk === 25
      ? ["Cada progenitor produce 50% de gametos con el alelo alterado.", "P(dos alelos alterados) = 1/2 × 1/2 = 1/4.", "Riesgo por embarazo = 25%; cada embarazo es independiente."]
      : ["El progenitor heterocigoto segrega el alelo alterado en 1/2 de gametos.", disease.pedigree === "XR" ? "P(varón afectado global) = 1/2 sexo × 1/2 X alterado = 1/4." : "El otro progenitor aporta un alelo no alterado.", `Riesgo solicitado = ${risk}%. No multiplicar por penetrancia salvo que la pregunta pida fenotipo.`]
    : basis === "transmission"
      ? ["Se modela la transmisión del cromosoma o ADN indicado, no el fenotipo.", disease.pedigree === "Y" ? "Todo hijo varón recibe el Y paterno; toda hija recibe su X." : "El ADNmt se transmite por ovocito; heteroplasmia modifica carga, no origen materno.", `Respuesta del modelo: ${risk}%. Leer la pregunta para no confundir transmisión con enfermedad.`]
      : basis === "empiric"
        ? ["No se aplica Punnett porque intervienen múltiples loci y ambiente.", `Se selecciona la estimación empírica de referencia del escenario: ${risk}%.`, "La cifra es una aproximación poblacional y debe estratificarse por parentesco, número de afectados y población."]
        : ["Partir del mecanismo molecular y del estado parental, no del patrón nominal.", `Para este escenario se adopta una estimación docente de ${risk}%.`, "Una variante constitutiva parental, translocación o mosaicismo confirmado obligaría a recalcular."];
  let punnett: CounselingModel["punnett"];
  if (basis === "punnett" && disease.pedigree === "AR") {
    punnett = { headers: ["A", "a"], rows: [{ allele: "A", cells: [{ label: "AA\nno afectado", affected: false }, { label: "Aa\nportador", affected: false }] }, { allele: "a", cells: [{ label: "Aa\nportador", affected: false }, { label: "aa\nafectado", affected: true }] }] };
  } else if (basis === "punnett" && disease.pedigree === "XR") {
    punnett = { headers: ["X", "Y"], rows: [{ allele: "X", cells: [{ label: "XX\nhija sana", affected: false }, { label: "XY\nvarón sano", affected: false }] }, { allele: "X*", cells: [{ label: "X*X\nportadora", affected: false }, { label: "X*Y\nvarón afectado", affected: true }] }] };
  } else if (basis === "punnett") {
    punnett = { headers: ["A*", "a"], rows: [{ allele: "a", cells: [{ label: "A*a\nporta variante", affected: true }, { label: "aa\nsin variante", affected: false }] }] };
  }
  if (["melas", "merrf"].includes(disease.id)) {
    calculation = [
      "Definir X ~ Binomial(n=10, p=0,60): X es el número de copias mutantes en el ovocito del modelo.",
      "P(X≥8) = C(10,8)·0,6⁸·0,4² + C(10,9)·0,6⁹·0,4 + C(10,10)·0,6¹⁰.",
      "= 0,120932 + 0,040311 + 0,006047 = 0,167290; redondeado = 17%.",
      "Es una demostración matemática de umbral y heteroplasmia, no un estimador reproductivo clínico validado.",
    ];
  }
  return {
    question,
    risk,
    displayRisk: basis === "empiric" || basis === "transmission" ? `≈${risk}%` : risk === 1 && disease.category === "imprinting" ? "<1% (registrar 1)" : `${risk}%`,
    basis,
    methodOptions: (Object.keys(RISK_METHOD_LABELS) as RiskBasis[]).map((id) => ({ id, label: RISK_METHOD_LABELS[id] })),
    explanation,
    calculation,
    punnett,
    options: shuffle(options, rng),
  };
}

function hintsFor(disease: Disease): Record<string, string[]> {
  return {
    "1": [
      "Antes de nombrar una enfermedad, agrupa los hallazgos por aparato: ¿qué combinación no debería descartarse como dato aislado?",
      `Fíjate en el hallazgo “${disease.phenotype[0]}” y busca otro que comparta una misma base tisular o metabólica.`,
      `La anamnesis contiene una pista de curso temporal: ${disease.history.split(";")[0]}. Selecciona datos coherentes con ese curso, no hallazgos llamativos pero inconexos.`,
    ],
    "2": [
      "No cuentes solo afectados: observa quién transmite, qué sexos aparecen y si cada generación está implicada.",
      disease.pedigree === "MT" ? "Compara descendencia de una madre con la de un padre. Pregúntate si transmisión y manifestación son sinónimos." : disease.pedigree === "AR" ? "¿Los padres sanos pueden transmitir el genotipo? Distingue portador de afectado." : disease.pedigree === "IMPRINT" ? "La dosis cromosómica normal no informa del origen parental de cada copia." : "Traza la ruta obligada del alelo entre el familiar más antiguo y el probando; busca saltos o individuos no penetrantes.",
      `El resumen del árbol contiene la firma decisiva: ${disease.pearl}`,
    ],
    "3": [
      "Elige la prueba por el tipo de lesión que debes detectar, no por la más sofisticada ni por la que más genes incluye.",
      disease.sequenceKind === "repeat" ? "Una lectura SNV convencional no dimensiona bien una repetición. ¿Qué técnica informa tamaño de alelos?" : disease.sequenceKind === "methylation" ? "La secuencia de bases puede ser idéntica mientras cambia el estado parental funcional. ¿Qué capa molecular falta?" : disease.sequenceKind === "deletion" ? "Pregunta por dosis de exones o regiones, no únicamente por cambios de una base." : disease.sequenceKind === "polygenic" ? "Ninguna secuencia única confirma un rasgo multifactorial; selecciona la herramienta cuya interpretación declare sus límites." : "Necesitas una lectura dirigida de la variante y correlación con el fenotipo; el cariotipo no resuelve cambios submicroscópicos.",
      `El informe útil debería poder demostrar este hallazgo: ${disease.dnaChange}. ¿Tu prueba elegida tiene esa resolución?`,
    ],
    "4": [
      "Usa tres columnas mentales: fenotipo esperado, patrón del pedigrí y lesión molecular. Descarta la opción que contradiga cualquiera de ellas.",
      `El mecanismo debe explicar conjuntamente “${disease.phenotype[0]}” y “${disease.phenotype[1]}”. Una etiqueta de herencia por sí sola no es mecanismo.`,
      `Pista de integración: ${disease.trick}`,
    ],
    "5": [
      "Lee exactamente el evento preguntado: heredar una variante, ser varón afectado, transmitir ADNmt o desarrollar enfermedad no son equivalentes.",
      disease.riskBasis === "empiric" ? "No fuerces un cuadro de Punnett: busca una cifra de recurrencia observada y declara que es aproximada." : disease.riskBasis === "transmission" ? "Dibuja qué material genético aporta cada progenitor y separa esa transmisión de la penetrancia." : "Escribe los gametos posibles y multiplica solo probabilidades de eventos realmente independientes.",
      `La operación decisiva aparece en el modelo: ${disease.riskExplanation}`,
    ],
  };
}

function mermaidFor(disease: Disease) {
  const safe = (text: string) => text.replace(/["[\]{}]/g, "").replaceAll("\n", " ");
  return `flowchart LR\n  A["Variante o evento<br/>${safe(disease.dnaChange)}"] --> B["Gen o región<br/>${safe(disease.gene)} · ${safe(disease.chromosome)}"]\n  B --> C["Consecuencia molecular<br/>${safe(disease.proteinChange)}"]\n  C --> D["Mecanismo fisiopatológico<br/>${safe(disease.mechanism)}"]\n  D --> E1["${safe(disease.phenotype[0])}"]\n  D --> E2["${safe(disease.phenotype[1])}"]\n  D --> E3["${safe(disease.phenotype[2])}"]\n  B --> F["Transmisión<br/>${safe(disease.inheritance)}"]\n  F --> G["Consejo genético<br/>${safe(disease.riskExplanation)}"]\n  classDef variant fill:#172c35,stroke:#5eead4,color:#e8f5f2;\n  classDef clinical fill:#241f2f,stroke:#c4b5fd,color:#f3efff;\n  class A,B,C variant;\n  class E1,E2,E3 clinical;`;
}

export interface GenerateCaseOptions {
  id: string;
  seed?: string;
  diseaseId?: string;
  category?: CategoryId;
  demo?: boolean;
  caseNumber?: number;
}

export function generateCase(options: GenerateCaseOptions): ClinicalCase {
  const demo = options.demo ?? false;
  const seed = options.seed ?? (demo ? "GEN-OMIC-DEMO-HTT-CAG61" : `GOL-${Date.now().toString(36).toUpperCase()}-${crypto.randomUUID().slice(0, 8).toUpperCase()}`);
  const rng = createRng(seed);
  const disease = demo
    ? DISEASE_MAP["huntington"]
    : options.diseaseId
      ? DISEASE_MAP[options.diseaseId] ?? pick(DISEASES, rng)
      : options.category
        ? pick(DISEASES.filter((item) => item.category === options.category), rng)
        : pick(DISEASES, rng);
  if (!disease) throw new Error("No hay enfermedades disponibles para ese filtro");
  const sex = sexFor(disease, rng, demo);
  const age = ageFor(disease, rng, demo);
  const origin = originFor(disease, rng, demo);
  const expressivity = demo ? "moderada" : pick(["leve", "moderada", "grave"] as const, rng);
  const onset = demo ? 28 : Math.max(0, age - int(0, Math.min(8, age), rng));
  const names = sex === "male" ? ["Mateo", "Diego", "Nicolás", "Julián", "Emilio", "Tomás"] : ["Lucía", "Elena", "Sofía", "Valeria", "Clara", "Renata"];
  const name = demo ? "Mateo" : pick(names, rng);
  const findings = shuffle([
    ...disease.phenotype.map((text, index) => ({ id: `key-${index}`, text, key: true })),
    ...shuffle(distractorFindings.filter((text) => !disease.phenotype.includes(text)), rng).slice(0, 2).map((text, index) => ({ id: `noise-${index}`, text, key: false })),
  ], rng);
  const sameCategory = DISEASES.filter((item) => item.category === disease.category && item.id !== disease.id);
  const other = DISEASES.filter((item) => item.category !== disease.category && item.pedigree === disease.pedigree);
  const differentialOptions = shuffle([disease.name, ...shuffle(sameCategory, rng).slice(0, 2).map((item) => item.name), ...(other.length ? [pick(other, rng).name] : [pick(DISEASES.filter((item) => item.id !== disease.id), rng).name])], rng);
  const wrongMechanisms = shuffle([
    "Una aneuploidía numérica visible en cariotipo elimina por completo un gen autosómico en todas las células.",
    "Dos alelos mitocondriales paternos producen haploinsuficiencia y explican la transmisión exclusivamente padre–hijo.",
    "La variante aumenta la dosis génica por trisomía completa, sin alterar proteína, ARN ni regulación celular.",
    "Un defecto adquirido exclusivamente ambiental, sin contribución germinal ni somática, explica toda la segregación familiar.",
    "La pérdida de ambos cromosomas homólogos deja dosis génica normal y silencia únicamente el alelo paterno.",
  ], rng).slice(0, 3);
  const correctMechanism = `${disease.mutation}. ${disease.mechanism}`;
  const history = demo
    ? "Mateo consulta por 18 meses de torpeza progresiva, movimientos breves e impredecibles en dedos y hombros, irritabilidad y errores recientes en su trabajo de arquitecto. No consume fármacos dopaminérgicos. Niega fiebre, tóxicos y traumatismos. Su hermana nota que las sacudidas desaparecen durante el sueño."
    : `${disease.history} ${name} tiene ${age} años y el inicio se sitúa alrededor de los ${onset} años. El curso se califica como ${expressivity}; el antecedente se considera ${origin === "de-novo" ? "aparentemente de novo, pendiente de estudio parental" : "familiar/heredado en el escenario"}.`;
  const examination = demo
    ? ["Corea distal que aumenta al realizar movimientos voluntarios", "Movimientos oculares de iniciación lenta y apraxia sacádica", "Reflejos vivos sin signos sensitivos focales", "Dificultad para mantener la lengua protruida (signo de la ordeñadora)", "Función ejecutiva enlentecida; memoria autobiográfica relativamente conservada"]
    : disease.phenotype.map((sign, index) => `${sign}${index === 0 ? `, de intensidad ${expressivity}` : ""}`).concat(["Constantes vitales estables durante la evaluación simulada"]);
  const molecular = molecularFor(disease, seed, demo);
  const pedigree = pedigreeFor(disease, seed, sex, origin, demo);
  const correctPattern = disease.pedigree;
  const patterns = Object.keys(PATTERN_LABELS) as PedigreePattern[];
  const counseling = counselingFor(disease, origin, rng);
  return {
    id: options.id,
    seed,
    caseNumber: options.caseNumber ?? 1,
    title: demo ? "Movimientos que escriben una familia" : pick(["El dato que falta", "Una herencia en clave", "Señales en tres capas", "El alelo imprevisible", "Fenotipo bajo sospecha"], rng),
    diseaseId: disease.id,
    category: disease.category,
    demo,
    createdAt: new Date().toISOString(),
    proband: { name, age, sex, ageLabel: `${age} años`, pronoun: sex === "male" ? "él" : "ella", origin, expressivity, onset },
    chiefComplaint: demo ? "“Mi cuerpo hace movimientos que yo no decido… y mi padre empezó mucho después.”" : disease.phenotype[0],
    history,
    examination,
    findingsOptions: findings,
    pedigree,
    patternOptions: shuffle(patterns, rng).map((id) => ({ id, label: PATTERN_LABELS[id] })),
    correctPattern,
    molecular,
    requiredTests: disease.category === "imprinting" ? ["methylation", "upd-microsatellites"] : [],
    availableTests: TESTS.map((test) => test.id),
    differentialOptions,
    mechanismOptions: shuffle([correctMechanism, ...wrongMechanisms], rng),
    correctMechanism,
    counseling,
    hints: hintsFor(disease),
    pathologySteps: [
      { title: "01 · Evento heredable", text: `${disease.gene} (${disease.chromosome}): ${disease.dnaChange}.` },
      { title: "02 · Efecto molecular", text: `${disease.mutation}; consecuencia: ${disease.proteinChange}.` },
      { title: "03 · Cascada celular", text: disease.mechanism },
      { title: "04 · Fenotipo clínico", text: disease.phenotype.join(" · ") },
      { title: "05 · Consejo y recurrencia", text: `${counseling.displayRisk}: ${counseling.explanation}` },
    ],
    mermaid: mermaidFor(disease),
    image: demo ? "/images/huntington-proband.jpg" : undefined,
  };
}

export function initialCaseState(): CaseState {
  return {
    currentStation: 1,
    unlockedStation: 1,
    completedStations: [],
    findingsSelected: [],
    patternAttempts: 0,
    orderedTests: [],
    diagnosisAttempts: 0,
    riskAttempts: 0,
    hintsUsed: {},
    revealedHints: {},
    score: 1000,
    xp: 0,
    diagnosisCorrect: false,
    riskCorrect: false,
    startedAt: new Date().toISOString(),
  };
}

export function uninformativeResult(test: TestId, disease: Disease): MolecularResult {
  const testName = TESTS.find((item) => item.id === test)?.name ?? test;
  const explanations: Partial<Record<TestId, string>> = {
    karyotype: "No hay una aneuploidía ni un reordenamiento grande que explique el caso. La resolución no descarta SNV, expansiones, metilación ni microdeleciones.",
    sanger: "La lectura dirigida no resuelve por sí sola la arquitectura completa del evento buscado o no incluye la región informativa en este escenario.",
    ngs: "La secuenciación no dimensiona adecuadamente repeticiones, no determina impronta y puede omitir CNV si no se incluye dosificación.",
    "repeat-pcr": "No se detecta una expansión en el locus analizado; el evento causal requiere otra resolución molecular.",
    methylation: "El ensayo elegido no responde la pregunta sin especificar la región improntada y sin correlacionar dosis/origen parental.",
    "upd-microsatellites": "Los STR aislados requieren muestras parentales y una sospecha de región concreta; por sí solos no completan el estudio.",
    mlpa: "La dosis no identifica por sí sola variantes puntuales, repeticiones o el estado de metilación.",
    mtdna: "El ADNmt analizado no explica este evento nuclear; un resultado negativo no excluye enfermedad mitocondrial en otros tejidos.",
    biochemistry: "El perfil puede apoyar daño funcional, pero en este escenario no identifica de forma suficiente el evento heredable.",
    prs: "Una puntuación poligénica no confirma ni excluye una variante monogénica, una expansión o un defecto de impronta.",
  };
  return {
    test,
    informative: false,
    title: `${testName} · resultado no resolutivo`,
    finding: `Estudio no óptimo para demostrar ${disease.dnaChange}.`,
    interpretation: explanations[test] ?? "Resultado no concluyente para la hipótesis molecular actual.",
    wildFasta: "",
    mutantFasta: "",
    wildSequence: "",
    mutantSequence: "",
    wildLabel: "No aplica",
    mutantLabel: "No aplica",
    variant: "No concluyente",
    codonsWild: [],
    codonsMutant: [],
    metricLabel: "Rendimiento diagnóstico",
    metricValue: "No resolutivo",
    gelLanes: [{ label: "Control", bands: [32] }, { label: "Probando", bands: [32] }, { label: "Marcador", bands: [12, 26, 40, 55, 72] }],
  };
}

export function caseAlgorithmMermaid() {
  return `flowchart TD\n  A([Solicitud de práctica]) --> B{¿Caso demo o infinito?}\n  B -->|Demo| C[Fijar semilla HTT-CAG61]\n  B -->|Infinito| D[Crear semilla criptográfica y PRNG]\n  C --> E[Seleccionar entidad de la matriz]\n  D --> F{¿Filtro del estudiante?}\n  F -->|Categoría| G[Muestrear dentro de 11 módulos]\n  F -->|Enfermedad| H[Fijar entidad y variar contexto]\n  F -->|Aleatorio| I[Muestreo uniforme de ${DISEASES.length} entidades]\n  G --> E\n  H --> E\n  I --> E\n  E --> J[Generar sexo edad inicio y expresividad]\n  J --> K{Origen compatible con mecanismo}\n  K -->|Heredado| L[Construir linaje transmisor]\n  K -->|De novo| M[Padres sanos y mosaicismo en consejo]\n  L --> N[Pedigrí SVG de 3 generaciones]\n  M --> N\n  N --> O[Insertar penetrancia anticipación o heteroplasmia]\n  O --> P[Redactar anamnesis y hallazgos con distractores]\n  P --> Q[Seleccionar pruebas resolutivas y negativos coherentes]\n  Q --> R[Generar FASTA WT y mutante con variante real simulada]\n  R --> S[Construir geles y métricas moleculares]\n  S --> T[Crear diferenciales de la misma categoría]\n  T --> U[Calcular riesgo por Punnett Bayes empírico o transmisión]\n  U --> V[Persistir caso e intentos en PostgreSQL]\n  V --> W[Estación 1 a 5 con pistas escalonadas]\n  W --> X{¿Respuesta correcta?}\n  X -->|No| Y[Retroalimentación socrática y penalización]\n  Y --> W\n  X -->|Sí| Z[Desbloquear siguiente estación y XP]\n  Z --> AA{¿Cinco estaciones completas?}\n  AA -->|No| W\n  AA -->|Sí| AB[Infografía Mermaid informe FASTA y nuevo caso]`;
}

export function validateCategoryMatrix() {
  return CATEGORIES.map((category) => ({ ...category, count: DISEASES.filter((disease) => disease.category === category.id).length }));
}
