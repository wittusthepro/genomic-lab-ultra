import { boolean, index, integer, jsonb, pgTable, text, timestamp, uuid } from "drizzle-orm/pg-core";
import type { CaseState, CategoryId, ClinicalCase } from "@/lib/genetics/types";

export const labCases = pgTable("lab_cases", {
  id: uuid("id").primaryKey(),
  seed: text("seed").notNull().unique(),
  caseNumber: integer("case_number").notNull().default(1),
  diseaseId: text("disease_id").notNull(),
  category: text("category").$type<CategoryId>().notNull(),
  demo: boolean("demo").notNull().default(false),
  status: text("status").notNull().default("active"),
  score: integer("score").notNull().default(1000),
  payload: jsonb("payload").$type<ClinicalCase>().notNull(),
  state: jsonb("state").$type<CaseState>().notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  completedAt: timestamp("completed_at", { withTimezone: true }),
}, (table) => [
  index("lab_cases_created_at_idx").on(table.createdAt),
  index("lab_cases_category_idx").on(table.category),
]);

export const labAttempts = pgTable("lab_attempts", {
  id: uuid("id").primaryKey().defaultRandom(),
  caseId: uuid("case_id").notNull().references(() => labCases.id, { onDelete: "cascade" }),
  station: integer("station").notNull(),
  kind: text("kind").notNull(),
  correct: boolean("correct").notNull().default(false),
  payload: jsonb("payload").$type<unknown>(),
  feedback: text("feedback").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
}, (table) => [
  index("lab_attempts_case_idx").on(table.caseId),
  index("lab_attempts_created_at_idx").on(table.createdAt),
]);

export type LabCaseRow = typeof labCases.$inferSelect;
export type LabAttemptRow = typeof labAttempts.$inferSelect;
