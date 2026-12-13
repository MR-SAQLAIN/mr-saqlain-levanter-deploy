export default async function handler(req, res) {
  const app = req.query.app;
  if (!app) return res.json({ success: false, error: 'App Name required' });
  const KEY = process.env.HEROKU_API_KEY;
  const headers = { 'Authorization': `Bearer ${KEY}`, 'Accept': 'application/vnd.heroku+json; version=3' };
  try {
    const r = await fetch(`https://api.heroku.com/apps/${app}/config-vars`, { headers });
    const data = await r.json();
    if (data.id && data.id.includes('not_found')) return res.json({ success: false, error: 'App not found on Heroku' });
    if (!data.SESSION_ID) return res.json({ success: false, error: 'SESSION_ID not found in this App' });
    return res.json({ success: true, session_preview: data.SESSION_ID.slice(0, 12) });
  } catch (e) {
    return res.json({ success: false, error: e.message });
  }
}
