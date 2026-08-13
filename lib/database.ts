import { Pool } from "pg";
import { Problem, QuizQuestion } from "./types";

let pool: Pool | undefined;
function db() {
  if (!process.env.POSTGRES_URL) throw new Error("POSTGRES_URL is not configured.");
  pool ??= new Pool({ connectionString: process.env.POSTGRES_URL });
  return pool;
}

export async function ensureSchema() {
  await db().query(`CREATE TABLE IF NOT EXISTS question_bank (
    id UUID PRIMARY KEY, problem_id TEXT NOT NULL, title TEXT NOT NULL, url TEXT, difficulty TEXT,
    topics TEXT[] NOT NULL DEFAULT '{}', prompt TEXT NOT NULL, choices TEXT[] NOT NULL,
    correct_index INTEGER NOT NULL, explanation TEXT NOT NULL, focus TEXT NOT NULL, created_at TIMESTAMPTZ NOT NULL DEFAULT now()
  ); CREATE INDEX IF NOT EXISTS question_bank_problem_idx ON question_bank(problem_id);
  CREATE TABLE IF NOT EXISTS review_attempts (
    user_id TEXT NOT NULL, question_id UUID NOT NULL REFERENCES question_bank(id) ON DELETE CASCADE,
    repetitions INTEGER NOT NULL DEFAULT 0, interval_days INTEGER NOT NULL DEFAULT 0, ease NUMERIC NOT NULL DEFAULT 2.5,
    due_at TIMESTAMPTZ NOT NULL DEFAULT now(), last_correct BOOLEAN, PRIMARY KEY(user_id, question_id)
  ); CREATE INDEX IF NOT EXISTS review_due_idx ON review_attempts(user_id, due_at);`);
}

export type GeneratedQuestion = Omit<QuizQuestion, "id" | "problem"> & { focus: string };

export async function storeQuestions(problem: Problem, questions: GeneratedQuestion[]) {
  await ensureSchema();
  const client = db();
  for (const question of questions) {
    const id = crypto.randomUUID();
    await client.query(`INSERT INTO question_bank (id, problem_id, title, url, difficulty, topics, prompt, choices, correct_index, explanation, focus)
      VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11)`, [id, problem.id, problem.title, problem.url || null, problem.difficulty || null, problem.topics, question.prompt, question.choices, question.correctIndex, question.explanation, question.focus]);
  }
}

export async function dueQuestions(userId: string, limit = 8): Promise<QuizQuestion[]> {
  await ensureSchema();
  const { rows } = await db().query(`SELECT q.* FROM question_bank q
    LEFT JOIN review_attempts a ON a.question_id=q.id AND a.user_id=$1
    ORDER BY CASE WHEN a.due_at IS NULL THEN 0 WHEN a.due_at <= now() THEN 1 ELSE 2 END, a.due_at NULLS FIRST, q.created_at
    LIMIT $2`, [userId, limit]);
  return rows.map((row) => ({ id: row.id, prompt: row.prompt, choices: row.choices, correctIndex: row.correct_index, explanation: row.explanation, problem: { id: row.problem_id, title: row.title, url: row.url || undefined, difficulty: row.difficulty || undefined, topics: row.topics } }));
}

export async function saveAttempt(userId: string, questionId: string, correct: boolean) {
  await ensureSchema();
  const previous = await db().query(`SELECT repetitions, interval_days, ease FROM review_attempts WHERE user_id=$1 AND question_id=$2`, [userId, questionId]);
  const old = previous.rows[0] as { repetitions: number; interval_days: number; ease: string } | undefined;
  const ease = Math.max(1.3, Number(old?.ease ?? 2.5) + (correct ? 0.1 : -0.2));
  const repetitions = correct ? (old?.repetitions ?? 0) + 1 : 0;
  const interval = correct ? repetitions === 1 ? 1 : repetitions === 2 ? 3 : Math.max(4, Math.round((old?.interval_days ?? 3) * ease)) : 1;
  await db().query(`INSERT INTO review_attempts (user_id,question_id,repetitions,interval_days,ease,due_at,last_correct)
    VALUES ($1,$2,$3,$4,$5,now() + ($4 * interval '1 day'),$6)
    ON CONFLICT (user_id,question_id) DO UPDATE SET repetitions=$3, interval_days=$4, ease=$5, due_at=now() + ($4 * interval '1 day'), last_correct=$6`, [userId, questionId, repetitions, interval, ease, correct]);
  return { interval };
}
