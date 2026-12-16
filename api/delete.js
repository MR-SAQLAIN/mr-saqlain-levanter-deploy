// api/delete.js - DELETE BOT FROM HEROKU
// MR SAQLAIN - LEVANTER BOT DEPLOY

export default async function handler(req, res) {
  // CORS - Allow frontend to call
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  if (req.method !== 'POST') {
    return res.status(405).json({ success: false, error: 'Method not allowed' });
  }

  try {
    const { app_name } = req.body;

    if (!app_name) {
      return res.status(400).json({ success: false, error: 'App Name is required' });
    }

    const app = app_name.trim().toLowerCase();

    // Heroku API Key - Same as used in deploy.js
    const HEROKU_API_KEY = process.env.HEROKU_API_KEY;

    if (!HEROKU_API_KEY) {
      return res.status(500).json({ success: false, error: 'Heroku API Key not set in Vercel Env' });
    }

    // 1. Delete App from Heroku
    const deleteRes = await fetch(`https://api.heroku.com/apps/${app}`, {
      method: 'DELETE',
      headers: {
        'Authorization': `Bearer ${HEROKU_API_KEY}`,
        'Accept': 'application/vnd.heroku+json; version=3',
        'Content-Type': 'application/json'
      }
    });

    // Heroku returns 200 on success, 404 if app not found
    if (deleteRes.status === 404) {
      return res.status(404).json({ success: false, error: 'Bot Not Found! Please check your App Name.' });
    }

    if (!deleteRes.ok && deleteRes.status !== 200) {
      let errText = await deleteRes.text();
      return res.status(400).json({ success: false, error: 'Heroku Delete Failed: ' + errText });
    }

    return res.status(200).json({
      success: true,
      message: 'Bot Deleted Successfully',
      app: app
    });

  } catch (e) {
    return res.status(500).json({ success: false, error: e.message || 'Server Error' });
  }
}
