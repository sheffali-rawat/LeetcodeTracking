# Recall — daily LeetCode concept review

A Next.js app that turns solved problems into AI-generated question banks, then schedules each question using spaced repetition.

## Connect the Google Sheet

The supplied sharing link returns an authorization error to a server that is not signed in. Give the deployed app a safe, read-only source instead:

1. In Google Sheets, select **File → Share → Publish to web**.
2. Choose the sheet tab containing your solved problems, select **Comma-separated values (.csv)**, then publish it.
3. Copy the generated URL and set it as `GOOGLE_SHEET_CSV_URL`.

The importer recognizes common headers, including `Title`/`Problem`, `Link`/`URL`, `Difficulty`, `Topics`/`Tags`, and `Notes`/`Approach`. It will also work with a smaller sheet containing only a `Title` column.

## Add AI generation and persistence

The question bank and review schedule need a hosted Postgres database. Create a free database at [Neon](https://neon.tech), then add its pooled connection string as `POSTGRES_URL` in Vercel.

Create an OpenAI API key and add it as `OPENAI_API_KEY`; also add a long random `GENERATION_SECRET`. These values remain server-only and are never committed to Git or sent to visitors. Optionally set `OPENAI_MODEL` (defaults to `gpt-4o-mini`).

After deployment, open `/generate`, select each problem, and enter the generation secret. The app creates and saves eight problem-specific questions on implementation, edge cases, complexity, trade-offs, invariants, and debugging. It does not call the AI service again when you review.

Correct answers return after 1 day, then 3 days, then progressively longer intervals. Missed answers return the next day.

## Deploy on Vercel

1. Push this repository to GitHub.
2. Import it at [Vercel](https://vercel.com/new) and accept the Next.js defaults.
3. Under **Environment Variables**, add `GOOGLE_SHEET_CSV_URL`, `POSTGRES_URL`, `OPENAI_API_KEY`, and `GENERATION_SECRET`.
4. Deploy. Vercel will refresh the sheet data at most once per hour.

## Develop locally

Install Node.js 20 or later, then:

```bash
npm install
copy .env.example .env.local
# fill in the environment variables in .env.local
npm run dev
```

## Design notes

- The API key is used only by the protected `/api/generate` server route.
- The browser receives only the questions selected for review and stores a random identifier used to retrieve its own review schedule.
