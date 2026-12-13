export default async function handler(req, res) {
  const app = req.query.app;
  if (!app) return res.json({ success: false, error: 'App Name required' });
  const KEY = process.env.HEROKU_API_KEY;
  if (!KEY) return res.json({ success: false, error: 'HEROKU_API_KEY NOT SET' });
  const headers = { 'Authorization': `Bearer ${KEY}`, 'Accept': 'application/vnd.heroku+json; version=3' };
  try {
    const r = await fetch(`https://api.heroku.com/apps/${app}/config-vars`, { headers });
    const data = await r.json();
    if (!data.SESSION_ID) return res.json({ success: false, error: 'SESSION_ID not found - Bot Not Found' });
    return res.json({ success: true, vars: { SESSION_ID: data.SESSION_ID, PREFIX: data.PREFIX || '.' } });
  } catch (e) { return res.json({ success: false, error: e.message }); }
}
