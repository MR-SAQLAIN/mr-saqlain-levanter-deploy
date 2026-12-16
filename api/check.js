// api/check.js - CHECK IF BOT EXISTS ON HEROKU
// MR SAQLAIN

export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, OPTIONS');
  if (req.method === 'OPTIONS') return res.status(200).end();

  try {
    const app = (req.query.app || '').trim().toLowerCase();
    if (!app) return res.status(400).json({ success: false, exists: false, error: 'App Name required' });

    const HEROKU_API_KEY = process.env.HEROKU_API_KEY;
    if (!HEROKU_API_KEY) return res.status(500).json({ success: false, exists: false, error: 'Heroku API Key not set' });

    const checkRes = await fetch(`https://api.heroku.com/apps/${app}`, {
      method: 'GET',
      headers: {
        'Authorization': `Bearer ${HEROKU_API_KEY}`,
        'Accept': 'application/vnd.heroku+json; version=3'
      }
    });

    if (checkRes.status === 404) {
      return res.status(200).json({ success: true, exists: false, error: 'Bot Not Found' });
    }

    if (!checkRes.ok) {
      return res.status(200).json({ success: true, exists: false, error: 'Bot Not Found' });
    }

    return res.status(200).json({ success: true, exists: true, app: app });

  } catch (e) {
    return res.status(500).json({ success: false, exists: false, error: e.message });
  }
}
