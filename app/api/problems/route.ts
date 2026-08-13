import { loadProblems } from "../../../lib/google-sheets";

export async function GET() {
  try {
    const problems = await loadProblems();
    return Response.json({ problems, updatedAt: new Date().toISOString() });
  } catch (error) {
    return Response.json({ error: error instanceof Error ? error.message : "Could not load problems." }, { status: 502 });
  }
}
