export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'POST only' });
  const { session_id, app_name } = req.body;
  if (!session_id) return res.status(400).json({ error: 'Session ID required' });
  if (!app_name) return res.status(400).json({ error: 'App Name required' });
  let cleanName = app_name.toLowerCase().replace(/[^a-z0-9-]/g, '').slice(0, 30);
  if (cleanName.length < 3) return res.json({ success: false, error: 'Invalid App Name' });
  const KEY = process.env.HEROKU_API_KEY;
  if (!KEY) return res.json({ success: false, error: 'HEROKU_API_KEY is NOT SET in Vercel! Go to Vercel -> Settings -> Environment Variables' });
  const headers = { 'Authorization': `Bearer ${KEY}`, 'Accept': 'application/vnd.heroku+json; version=3', 'Content-Type': 'application/json' };
  try {
    const appRes = await fetch('https://api.heroku.com/apps', { method: 'POST', headers, body: JSON.stringify({ name: cleanName }) });
    const app = await appRes.json();
    if (!app.id || app.id === 'unauthorized' || app.message) return res.json({ success: false, error: 'Heroku Error: ' + (app.message || JSON.stringify(app)) });
    let finalAppName = app.name || cleanName;
    await fetch(`https://api.heroku.com/apps/${app.id}/config-vars`, { method: 'PATCH', headers, body: JSON.stringify({
      SESSION_ID: session_id,
      PREFIX: '.',
      SUDO: '923310256226',
      STICKER_PACKNAME: 'ᬊ͜͡ 𝛭𝑅 𝑆𝛥𝑄𝐿𝛥𝛪𝛮ꫂ⃟🥂🖤',
      HEROKU_APP_NAME: finalAppName,
      HEROKU_API_KEY: KEY,
      WARN_LIMIT: '3',
      FORCE_LOGOUT: 'false',
      ANTILINK_MSG: '_Antilink Detected &mention kicked_',
      ANTISPAM_MSG: '_Antispam Detected &mention kicked_',
      ANTIWORDS_MSG: '_Antiword Detected &mention kicked_',
      ANTIWORDS: 'word1,word2,word3',
      BOT_LANG: 'en',
      REJECT_CALL: 'false',
      AUTO_STATUS_VIEW: 'false',
      SEND_READ: 'false',
      DISABLE_START_MESSAGE: 'false',
      ALWAYS_ONLINE: 'false'
    }) });
    const setupRes = await fetch('https://api.heroku.com/app-setups', { method: 'POST', headers, body: JSON.stringify({ app: { name: finalAppName }, source_blob: { url: 'https://github.com/MR-SAQLAIN/levanter-deploy1/tarball/main' } }) });
    const setup = await setupRes.json();
    if (setup.id) {
      for (let i = 0; i < 10; i++) {
        await new Promise(r => setTimeout(r, 3000));
        const check = await fetch(`https://api.heroku.com/app-setups/${setup.id}`, { headers });
        const status = await check.json();
        if (status.status === 'succeeded') break;
        if (status.status === 'failed') return res.json({ success: false, error: 'Heroku Deploy Failed: ' + (status.failure_message || 'Unknown') });
      }
    }
    return res.json({ success: true, app: finalAppName });
  } catch (e) { return res.json({ success: false, error: e.message }); }
}
