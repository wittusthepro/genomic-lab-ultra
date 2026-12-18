import "server-only";
import { and, desc, eq, sql } from "drizzle-orm";
import { db } from "@/db";
import { labAttempts, labCases } from "@/db/schema";
import { generateCase, initialCaseState } from "@/lib/genetics/engine";
import type { CaseState, CategoryId } from "@/lib/genetics/types";

export async function createStoredCase(options: { demo?: boolean; diseaseId?: string; category?: CategoryId; seed?: string }) {
  if (options.seed) {
    const [existing] = await db.select().from(labCases).where(eq(labCases.seed, options.seed)).limit(1);
    if (existing) return existing;
  }
  const [{ count }] = await db.select({ count: sql<number>`count(*)::int` }).from(labCases);
  const caseData = generateCase({ id: crypto.randomUUID(), ...options, caseNumber: options.demo ? 1 : Number(count) + 1 });
  const state = initialCaseState();
  const [row] = await db.insert(labCases).values({
    id: caseData.id,
    seed: caseData.seed,
    caseNumber: caseData.caseNumber,
    diseaseId: caseData.diseaseId,
    category: caseData.category,
    demo: caseData.demo,
    payload: caseData,
    state,
    score: state.score,
  }).returning();
  return row;
}

export async function ensureDemoCase() {
  const [existing] = await db.select().from(labCases).where(eq(labCases.demo, true)).orderBy(desc(labCases.createdAt)).limit(1);
  return existing ?? createStoredCase({ demo: true });
}

export async function getStoredCase(id: string) {
  const [row] = await db.select().from(labCases).where(eq(labCases.id, id)).limit(1);
  return row ?? null;
}

export async function getLatestCase() {
  const [row] = await db.select().from(labCases).where(eq(labCases.demo, false)).orderBy(desc(labCases.updatedAt)).limit(1);
  return row ?? null;
}

export async function listCaseSummaries() {
  return db.select({
    id: labCases.id,
    seed: labCases.seed,
    caseNumber: labCases.caseNumber,
    diseaseId: labCases.diseaseId,
    category: labCases.category,
    demo: labCases.demo,
    status: labCases.status,
    score: labCases.score,
    createdAt: labCases.createdAt,
    completedAt: labCases.completedAt,
  }).from(labCases).orderBy(desc(labCases.updatedAt)).limit(100);
}

export async function saveCaseState(id: string, state: CaseState, score: number, completed: boolean) {
  const [row] = await db.update(labCases).set({
    state,
    score,
    status: completed ? "completed" : "active",
    completedAt: completed ? new Date() : null,
    updatedAt: new Date(),
  }).where(eq(labCases.id, id)).returning();
  return row;
}

export async function recordAttempt(input: { caseId: string; station: number; kind: string; correct: boolean; payload?: unknown; feedback: string }) {
  await db.insert(labAttempts).values(input);
}

export async function getCaseAttempts(caseId: string) {
  return db.select().from(labAttempts).where(eq(labAttempts.caseId, caseId)).orderBy(desc(labAttempts.createdAt)).limit(100);
}

export async function deleteDemoDuplicates() {
  const demos = await db.select({ id: labCases.id }).from(labCases).where(and(eq(labCases.demo, true), eq(labCases.status, "archived")));
  return demos.length;
}
