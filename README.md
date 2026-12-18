# Tinkerpad: hosted version

Files: `index.html` (the site), `api/generate.js` (AI server function), `supabase/schema.sql` (database), `vercel.json`, `package.json`.

## Setup (about an hour)
1. **Parent-owned accounts:** GitHub, Vercel, Supabase, and the Anthropic API console. Set a monthly spend limit in the Anthropic console first.
2. **Supabase:** create a project. SQL Editor > paste `supabase/schema.sql` > Run. Then Project Settings > API: copy the Project URL, the `anon` key, and the `service_role` key.
3. **Edit `index.html`:** replace `YOUR-PROJECT` and `YOUR-ANON-KEY` near the top of the first script. The anon key is meant to be public. The service_role key is NOT: never put it in the page.
4. **GitHub:** create a repo, upload this whole folder.
5. **Vercel:** New Project > import the repo > Environment Variables:
   - `ANTHROPIC_API_KEY`
   - `SUPABASE_URL`, `SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_KEY`
   - optional: `DAILY_LIMIT` (default 15 builds per user per day), `CLAUDE_MODEL`
   Deploy. You get a live link.
6. **Supabase > Authentication:** add your Vercel link as the Site URL. Optional: turn off email confirmation while testing.
7. **Test:** create an account, build something, check Parent view. Published games appear in the gallery only after you set `approved = true` on that row (Table Editor > games). That's your moderation step.

## Known gaps (fix before real kids)
- The AI instructions live in the page, so a clever user could send their own prompt. The server only checks a marker phrase and rate-limits. Next step: move the instructions into `api/generate.js`.
- Parent view has no PIN, and there are no separate kid profiles yet.
- Likes can be repeated. Published games run in a sandboxed frame, but serve them from a separate domain before launch.
- No under-13 consent flow. Get advice on COPPA before opening it to the public.
