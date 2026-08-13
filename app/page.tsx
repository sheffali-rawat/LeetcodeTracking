"use client";

import { useEffect, useState } from "react";
import { QuizQuestion } from "../lib/types";

function browserUserId() {
  const key = "recall-user-id";
  let id = window.localStorage.getItem(key);
  if (!id) { id = crypto.randomUUID(); window.localStorage.setItem(key, id); }
  return id;
}

export default function Home() {
  const [questions, setQuestions] = useState<QuizQuestion[]>([]);
  const [error, setError] = useState("");
  const [current, setCurrent] = useState(0);
  const [choice, setChoice] = useState<number | null>(null);
  const [interval, setInterval] = useState<number | null>(null);
  useEffect(() => {
    const user = browserUserId();
    fetch(`/api/quiz?user=${encodeURIComponent(user)}`).then(async (response) => {
      const data = await response.json(); if (!response.ok) throw new Error(data.error); setQuestions(data.questions);
    }).catch((reason: Error) => setError(reason.message));
  }, []);
  const question = questions[current];
  const answered = choice !== null;
  async function answer(index: number) {
    if (!question || answered) return;
    setChoice(index);
    const response = await fetch("/api/attempt", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ userId: browserUserId(), questionId: question.id, correct: index === question.correctIndex }) });
    const data = await response.json(); if (response.ok) setInterval(data.interval); else setError(data.error);
  }
  if (error) return <main><section className="setup"><p className="eyebrow">SETUP NEEDED</p><h1>Almost ready to review.</h1><p>{error}</p><p>Configure the environment variables in the README, then generate a question bank.</p></section></main>;
  if (!questions.length) return <main><section className="loading"><p className="eyebrow">RECALL</p><h1>Nothing due yet.</h1><p>Generate question banks for your solved problems, then this page will schedule your daily review.</p><a href="/generate">Generate questions →</a></section></main>;
  if (!question) return <main><section className="complete"><p className="eyebrow">REVIEW COMPLETE</p><h1>Great recall session.</h1><p>Your answers have been scheduled. Correct questions return later; missed questions return tomorrow.</p><a href="/generate">Generate another bank →</a></section></main>;
  return <main><nav><span className="brand">recall<span>•</span></span><span>{current + 1} of {questions.length} due</span></nav><section className="quiz"><p className="eyebrow">SPACED-REPETITION REVIEW</p><div className="progress"><i style={{ width: `${(current / questions.length) * 100}%` }} /></div><p className="meta">{question.problem.title}{question.problem.difficulty ? ` · ${question.problem.difficulty}` : ""}</p><h1>{question.prompt}</h1><div className="choices">{question.choices.map((item, index) => <button key={item} className={answered ? index === question.correctIndex ? "correct" : index === choice ? "incorrect" : "muted" : ""} onClick={() => answer(index)}><b>{String.fromCharCode(65 + index)}</b>{item}</button>)}</div>{answered && <div className={choice === question.correctIndex ? "feedback good" : "feedback retry"}><strong>{choice === question.correctIndex ? "Exactly right." : "Not quite — here’s the key idea."}</strong><p>{question.explanation}</p><div className="actions">{question.problem.url && <a href={question.problem.url} target="_blank">Open problem ↗</a>}<button onClick={() => { setCurrent((value) => value + 1); setChoice(null); setInterval(null); }}>{current + 1 === questions.length ? "Finish review" : "Next question"}</button></div>{interval && <small>Scheduled again in {interval} day{interval === 1 ? "" : "s"}.</small>}</div>}</section></main>;
}
