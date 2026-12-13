export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'POST only' });
  const { session_id, app_name } = req.body;
  if (!session_id) return res.status(400).json({ error: 'Session ID required' });
  if (!app_name) return res.status(400).json({ error: 'App Name required' });
  let cleanName = app_name.toLowerCase().replace(/[^a-z0-9-]/g, '').slice(0, 30);
  if (cleanName.length < 3) return res.json({ success: false, error: 'Invalid App Name' });
  const KEY = process.env.HEROKU_API_KEY;
  const headers = {
    'Authorization': `Bearer ${KEY}`,
    'Accept': 'application/vnd.heroku+json; version=3',
    'Content-Type': 'application/json'
  };
  try {
    const appRes = await fetch('https://api.heroku.com/apps', {
      method: 'POST', headers,
      body: JSON.stringify({ name: cleanName })
    });
    const app = await appRes.json();
    if (!app.id) {
      if (JSON.stringify(app).includes('taken')) {
        return res.json({ success: false, error: 'This App Name is already taken, try another name!' });
      }
      return res.json({ success: false, error: 'Heroku App not created: ' + JSON.stringify(app) });
    }
    await fetch(`https://api.heroku.com/apps/${app.id}/config-vars`, {
      method: 'PATCH', headers,
      body: JSON.stringify({ SESSION_ID: session_id })
    });
    await fetch('https://api.heroku.com/app-setups', {
      method: 'POST', headers,
      body: JSON.stringify({
        app: { name: app.name },
        source_blob: { url: 'https://github.com/MR-SAQLAIN/levanter-deploy/tarball/main' }
      })
    });
    return res.json({ success: true, app: app.name });
  } catch (e) {
    return res.json({ success: false, error: e.message });
  }
}
