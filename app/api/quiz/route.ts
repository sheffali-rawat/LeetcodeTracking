import { dueQuestions } from "../../../lib/database";

export async function GET(request: Request) {
  const userId = new URL(request.url).searchParams.get("user");
  if (!userId || userId.length > 100) return Response.json({ error: "A browser user identifier is required." }, { status: 400 });
  try { return Response.json({ questions: await dueQuestions(userId) }); }
  catch (error) { return Response.json({ error: error instanceof Error ? error.message : "Could not load quiz." }, { status: 502 }); }
}
