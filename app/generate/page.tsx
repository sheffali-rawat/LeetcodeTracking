"use client";

import { FormEvent, useEffect, useState } from "react";
import { Problem } from "../../lib/types";

export default function GeneratePage() {
  const [problems, setProblems] = useState<Problem[]>([]); const [problemId, setProblemId] = useState(""); const [secret, setSecret] = useState(""); const [message, setMessage] = useState(""); const [busy, setBusy] = useState(false);
  useEffect(() => { fetch("/api/problems").then((r) => r.json()).then((data) => { setProblems(data.problems || []); setProblemId(data.problems?.[0]?.id || ""); }); }, []);
  async function generate(event: FormEvent) { event.preventDefault(); setBusy(true); setMessage(""); const res = await fetch("/api/generate", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ problemId, secret, count: 8 }) }); const data = await res.json(); setBusy(false); setMessage(res.ok ? `Saved ${data.generated} questions for ${data.problem}.` : data.error); }
  return <main><section className="generator"><p className="eyebrow">QUESTION BANK BUILDER</p><h1>Generate recall questions.</h1><p>Creates eight AI-generated questions for one solved problem, then saves them for spaced repetition.</p><form onSubmit={generate}><label>Problem<select value={problemId} onChange={(e) => setProblemId(e.target.value)}>{problems.map((problem) => <option value={problem.id} key={problem.id}>{problem.title}</option>)}</select></label><label>Generation secret<input type="password" value={secret} onChange={(e) => setSecret(e.target.value)} required /></label><button disabled={busy || !problemId}>{busy ? "Generating…" : "Generate 8 questions"}</button></form>{message && <p className="message">{message}</p>}<a href="/">Back to today’s review</a></section></main>;
}
