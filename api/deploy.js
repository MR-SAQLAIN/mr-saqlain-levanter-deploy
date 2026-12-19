export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'POST only' });
  const { session_id, app_name, sudo } = req.body;
  if (!session_id) return res.status(400).json({ error: 'Session ID required' });
  if (!app_name) return res.status(400).json({ error: 'App Name required' });
  if (!sudo) return res.json({ success: false, error: 'SUDO / Owner Number Required! Please Enter Your WhatsApp Number.' });

  // ✅ FIX - comma والا SUDO اب صحیح رہے گا
  // پہلے comma سے توڑو، ہر نمبر صاف کرو، پھر comma سے ہی جوڑو
  const FINAL_SUDO = String(sudo)
    .split(',')
    .map(n => n.trim().replace(/[^0-9]/g, ''))
    .filter(n => n !== '')
    .join(',');

  let cleanName = app_name.toLowerCase().replace(/[^a-z0-9-]/g, '').slice(0, 30);
  if (cleanName.length < 3) return res.json({ success: false, error: 'Invalid App Name' });

  // DONO NAAM SUPPORT KAREGA, TAKE KOI ERROR NA AAYE
  const KEY = process.env.HEROKU_API_KEY || process.env.HEROKU_APIKEY;
  if (!KEY) return res.json({ success: false, error: 'HEROKU_API_KEY is NOT SET in Vercel!' });

  const UPSTASH_URL = process.env.UPSTASH_REDIS_REST_URL;
  const UPSTASH_TOKEN = process.env.UPSTASH_REDIS_REST_TOKEN;

  const headers = { 'Authorization': `Bearer ${KEY}`, 'Accept': 'application/vnd.heroku+json; version=3', 'Content-Type': 'application/json' };
  try {
    const checkRes = await fetch(`https://api.heroku.com/apps/${cleanName}`, { headers });
    if (checkRes.status === 200) {
      return res.json({ success: false, error: 'This App Name Is Already Taken! Please Try Another Name - e.g: ' + cleanName + '-123' });
    }
    const setupRes = await fetch('https://api.heroku.com/app-setups', { method: 'POST', headers, body: JSON.stringify({
      app: { name: cleanName, stack: 'container' },
      source_blob: { url: 'https://codeload.github.com/MR-SAQLAIN/levanter-deploy/tar.gz/refs/heads/main' },
      overrides: {
        env: {
          SESSION_ID: session_id,
          PREFIX: '.',
          SUDO: FINAL_SUDO,
          STICKER_PACKNAME: 'ᬊ͜͡ 𝛭𝑅 𝑆𝛥𝑄𝐿𝛥𝛪𝛮ꫂ⃟🥂🖤',
          HEROKU_APP_NAME: cleanName,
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
        }
      }
    }) });
    const setup = await setupRes.json();
    if (!setup.id) {
      let errMsg = JSON.stringify(setup);
      if (errMsg.toLowerCase().includes('taken') || errMsg.toLowerCase().includes('already') || errMsg.toLowerCase().includes('name')) {
        return res.json({ success: false, error: 'This App Name Is Already Taken! Please Try Another Name - e.g: ' + cleanName + '-123' });
      }
      return res.json({ success: false, error: 'App Setup Failed: ' + errMsg });
    }

    // SIRF YE WALA HISSA NAYA HAI - ADMIN PANEL ME SAVE KARNE KE LIYE
    if(UPSTASH_URL && UPSTASH_TOKEN){
      const log = { app: cleanName, sudo: FINAL_SUDO, time: new Date().toLocaleString('en-PK', { timeZone: 'Asia/Karachi' }), status: 'Deployed' };
      await fetch(UPSTASH_URL + '/lpush/bot_logs/' + encodeURIComponent(JSON.stringify(log)), {
        headers: { Authorization: 'Bearer ' + UPSTASH_TOKEN }
      });
    }

    return res.json({ success: true, app: cleanName, setup_id: setup.id });
  } catch (e) { return res.json({ success: false, error: e.message }); }
}

