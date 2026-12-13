export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'POST only' });
  const { app_name, session_id } = req.body;
  if (!app_name || !session_id) return res.json({ success: false, error: 'App Name and Session required' });
  const KEY = process.env.HEROKU_API_KEY;
  const headers = {
    'Authorization': `Bearer ${KEY}`,
    'Accept': 'application/vnd.heroku+json; version=3',
    'Content-Type': 'application/json'
  };
  try {
    await fetch(`https://api.heroku.com/apps/${app_name}/config-vars`, {
      method: 'PATCH', headers,
      body: JSON.stringify({ SESSION_ID: session_id })
    });
    await fetch(`https://api.heroku.com/apps/${app_name}/dynos`, {
      method: 'DELETE', headers
    });
    return res.json({ success: true });
  } catch (e) {
    return res.json({ success: false, error: e.message });
  }
}
