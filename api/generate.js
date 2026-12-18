// Vercel serverless function: checks the login, rate-limits, then calls the Anthropic API.
// Secrets come from environment variables, never from the page.
const { SUPABASE_URL, SUPABASE_ANON_KEY, SUPABASE_SERVICE_KEY, ANTHROPIC_API_KEY } = process.env;
const MODEL = process.env.CLAUDE_MODEL || 'claude-sonnet-5-5';
const DAILY_LIMIT = parseInt(process.env.DAILY_LIMIT || '15', 10);

const sbHeaders = key => ({ apikey: key, Authorization: 'Bearer ' + key, 'Content-Type': 'application/json' });

module.exports = async (req, res) => {
  if (req.method !== 'POST') return res.status(405).json({ error: 'POST only' });
  try {
    // 1. Who is asking? Ask Supabase to verify their login token.
    const token = (req.headers.authorization || '').replace('Bearer ', '');
    const u = await fetch(SUPABASE_URL + '/auth/v1/user', {
      headers: { apikey: SUPABASE_ANON_KEY, Authorization: 'Bearer ' + token },
    });
    if (!u.ok) return res.status(401).json({ error: 'Please sign in again.' });
    const user = await u.json();

    // 2. Basic checks on the request.
    const prompt = req.body && req.body.prompt;
    if (typeof prompt !== 'string' || prompt.length > 8000 || !prompt.includes('game-making app for kids'))
      return res.status(400).json({ error: 'Bad request.' });

    // 3. Daily limit per user, counted in the usage table.
    const since = new Date(Date.now() - 864e5).toISOString();
    const c = await fetch(`${SUPABASE_URL}/rest/v1/usage?user_id=eq.${user.id}&at=gte.${since}&select=id`, {
      headers: { ...sbHeaders(SUPABASE_SERVICE_KEY), Prefer: 'count=exact', Range: '0-0' },
    });
    const used = parseInt((c.headers.get('content-range') || '*/0').split('/')[1], 10) || 0;
    if (used >= DAILY_LIMIT) return res.status(429).json({ error: 'That’s all the builds for today. Come back tomorrow!' });
    await fetch(SUPABASE_URL + '/rest/v1/usage', {
      method: 'POST', headers: sbHeaders(SUPABASE_SERVICE_KEY), body: JSON.stringify({ user_id: user.id }),
    });

    // 4. Call the AI.
    const r = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: { 'x-api-key': ANTHROPIC_API_KEY, 'anthropic-version': '2023-06-01', 'content-type': 'application/json' },
      body: JSON.stringify({ model: MODEL, max_tokens: 4096, messages: [{ role: 'user', content: prompt }] }),
    });
    if (!r.ok) return res.status(502).json({ error: 'The AI is busy. Try again.' });
    const out = await r.json();
    let text = (out.content || []).filter(b => b.type === 'text').map(b => b.text).join('');
    text = text.replace(/```json|```/g, '').trim();
    const a = text.indexOf('{'), b = text.lastIndexOf('}');
    return res.status(200).json({ result: JSON.parse(text.slice(a, b + 1)) });
  } catch (e) {
    return res.status(500).json({ error: 'Something broke on our side.' });
  }
};
