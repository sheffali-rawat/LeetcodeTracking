import { loadProblems } from "../../../lib/google-sheets";
import { GeneratedQuestion, storeQuestions } from "../../../lib/database";

const schema = {
  type: "object", additionalProperties: false,
  properties: {
    questions: { type: "array", minItems: 5, maxItems: 10, items: {
      type: "object", additionalProperties: false,
      properties: {
        prompt: { type: "string" }, choices: { type: "array", minItems: 4, maxItems: 4, items: { type: "string" } },
        correctIndex: { type: "integer", minimum: 0, maximum: 3 }, explanation: { type: "string" },
        focus: { type: "string", enum: ["implementation", "edge case", "complexity", "trade-off", "invariant", "debugging"] },
      }, required: ["prompt", "choices", "correctIndex", "explanation", "focus"],
    } },
  }, required: ["questions"],
};

export async function POST(request: Request) {
  if (!process.env.OPENAI_API_KEY || !process.env.GENERATION_SECRET) return Response.json({ error: "OPENAI_API_KEY and GENERATION_SECRET must be configured." }, { status: 503 });
  const body = await request.json() as { secret?: string; problemId?: string; count?: number };
  if (body.secret !== process.env.GENERATION_SECRET) return Response.json({ error: "Invalid generation secret." }, { status: 401 });
  const problem = (await loadProblems()).find((item) => item.id === body.problemId);
  if (!problem) return Response.json({ error: "Problem not found in the sheet." }, { status: 404 });
  const count = Math.min(10, Math.max(5, Math.round(body.count ?? 8)));
  const input = `Create exactly ${count} rigorous multiple-choice recall questions for a LeetCode problem the user already solved. Test implementation logic, edge cases, complexity, trade-offs, invariants, and debugging. Do not invent problem requirements beyond the supplied information. Each must have exactly four plausible choices, one clear correct answer, and a concise explanation. Avoid asking for a full solution.\n\nProblem title: ${problem.title}\nDifficulty: ${problem.difficulty || "unknown"}\nTags: ${problem.topics.join(", ") || "unknown"}\nUser notes: ${problem.notes || "none"}\nProblem URL: ${problem.url || "not provided"}`;
  const response = await fetch("https://api.openai.com/v1/responses", {
    method: "POST", headers: { Authorization: `Bearer ${process.env.OPENAI_API_KEY}`, "Content-Type": "application/json" },
    body: JSON.stringify({ model: process.env.OPENAI_MODEL || "gpt-4o-mini", input, text: { format: { type: "json_schema", name: "leetcode_question_bank", strict: true, schema } } }),
  });
  if (!response.ok) return Response.json({ error: `OpenAI request failed: ${await response.text()}` }, { status: 502 });
  const data = await response.json() as { output_text?: string };
  if (!data.output_text) return Response.json({ error: "The model did not return a question bank." }, { status: 502 });
  const generated = JSON.parse(data.output_text) as { questions: GeneratedQuestion[] };
  await storeQuestions(problem, generated.questions);
  return Response.json({ generated: generated.questions.length, problem: problem.title });
}
