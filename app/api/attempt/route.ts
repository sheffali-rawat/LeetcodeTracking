import { saveAttempt } from "../../../lib/database";

export async function POST(request: Request) {
  const body = await request.json() as { userId?: string; questionId?: string; correct?: boolean };
  if (!body.userId || !body.questionId || typeof body.correct !== "boolean") return Response.json({ error: "Invalid attempt." }, { status: 400 });
  try { return Response.json(await saveAttempt(body.userId, body.questionId, body.correct)); }
  catch (error) { return Response.json({ error: error instanceof Error ? error.message : "Could not save attempt." }, { status: 502 }); }
}
