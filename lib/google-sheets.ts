import { Problem } from "./types";

function parseCsv(source: string) {
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = "";
  let quoted = false;
  for (let i = 0; i < source.length; i += 1) {
    const char = source[i];
    if (char === '"' && quoted && source[i + 1] === '"') {
      cell += '"';
      i += 1;
    } else if (char === '"') quoted = !quoted;
    else if (char === "," && !quoted) { row.push(cell.trim()); cell = ""; }
    else if ((char === "\n" || char === "\r") && !quoted) {
      if (char === "\r" && source[i + 1] === "\n") i += 1;
      row.push(cell.trim());
      if (row.some(Boolean)) rows.push(row);
      row = []; cell = "";
    } else cell += char;
  }
  row.push(cell.trim());
  if (row.some(Boolean)) rows.push(row);
  return rows;
}

const value = (record: Record<string, string>, aliases: string[]) =>
  aliases.map((alias) => record[alias]).find(Boolean)?.trim() ?? "";

export async function loadProblems(): Promise<Problem[]> {
  const sheetUrl = process.env.GOOGLE_SHEET_CSV_URL;
  if (!sheetUrl) throw new Error("GOOGLE_SHEET_CSV_URL is not configured.");
  const response = await fetch(sheetUrl, {
    next: { revalidate: 3600 },
  });
  if (!response.ok) throw new Error("The sheet could not be read. Publish it to the web as a CSV, then add its URL to GOOGLE_SHEET_CSV_URL.");
  const rows = parseCsv(await response.text());
  if (rows.length < 2) return [];
  const headers = rows[0].map((header) => header.toLowerCase().replace(/[^a-z0-9]/g, ""));
  return rows.slice(1).map((cells, index) => {
    const record = Object.fromEntries(headers.map((header, i) => [header, cells[i] ?? ""]));
    const title = value(record, ["title", "problem", "question", "problemname", "name"]);
    const topics = value(record, ["topics", "topic", "tags", "tag", "pattern", "category"])
      .split(/[,/|]/).map((topic) => topic.trim()).filter(Boolean);
    return {
      id: value(record, ["id", "number", "sno"]) || `${title}-${index}`,
      title,
      url: value(record, ["url", "link", "leetcodeurl"]),
      difficulty: value(record, ["difficulty", "level"]),
      topics,
      notes: value(record, ["notes", "note", "approach", "solution"]),
    };
  }).filter((problem) => problem.title);
}
