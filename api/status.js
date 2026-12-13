export default async function handler(req, res) {
  const { app, setup_id } = req.query;
  if (!app || !setup_id) return res.json({ success: false, error: 'Missing app or setup_id' });
  const KEY = process.env.HEROKU_API_KEY;
  const headers = { 'Authorization': `Bearer ${KEY}`, 'Accept': 'application/vnd.heroku+json; version=3', 'Content-Type': 'application/json' };
  try {
    const r = await fetch(`https://api.heroku.com/app-setups/${setup_id}`, { headers });
    const d = await r.json();
    if (d.status === 'succeeded') {
      try {
        await fetch(`https://api.heroku.com/apps/${app}/formation/worker`, { method: 'PATCH', headers, body: JSON.stringify({ quantity: 1, size: 'Basic' }) });
        await fetch(`https://api.heroku.com/apps/${app}/dynos`, { method: 'DELETE', headers });
      } catch(e) {}
      return res.json({ success: true, status: 'succeeded', progress: 100 });
    }
    if (d.status === 'failed') {
      return res.json({ success: true, status: 'failed', error: d.failure_message || 'Build Failed', progress: 0 });
    }
    let progress = 30;
    if (d.status === 'pending') progress = 40;
    return res.json({ success: true, status: d.status || 'pending', progress });
  } catch (e) { return res.json({ success: false, error: e.message }); }
}
