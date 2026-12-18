export default async function handler(req, res){
  if(req.method !== 'POST') return res.status(405).json({ error: 'POST only' });

  // ===== FIELD FIX - Har naam accept karega =====
  const body = req.body || {};
  const app = body.app || body.appName || body.app_name || body.name || body.appname;
  const sudo = body.sudo || body.SUDO || body.sudoNumber || body.sudo_number || body.owner || body.number;
  const session_id = body.session_id || body.sessionId || body.SESSION_ID || body.session || body.sessionID || body.stringSession;

  if(!app || !sudo || !session_id){
    return res.json({ success: false, error: 'App Name, SUDO aur Session ID zaroori hai' });
  }

  // Naam ko Heroku ke hisaab se saaf karo
  const appName = String(app).toLowerCase().trim().replace(/[^a-z0-9-]/g, '-');

  const HEROKU_KEY = process.env.HEROKU_API_KEY;
  const UPSTASH_URL = process.env.UPSTASH_REDIS_REST_URL;
  const UPSTASH_TOKEN = process.env.UPSTASH_REDIS_REST_TOKEN;

  if(!HEROKU_KEY) return res.json({ success: false, error: 'HEROKU_API_KEY missing in Vercel' });

  const hHeaders = {
    'Authorization': `Bearer ${HEROKU_KEY}`,
    'Accept': 'application/vnd.heroku+json; version=3',
    'Content-Type': 'application/json'
  };

  try{
    // ===== STEP 1: PEHLE APP NAME CHECK KARO =====
    const check = await fetch(`https://api.heroku.com/apps/${appName}`, {
      method: 'GET',
      headers: hHeaders
    });

    if(check.status === 200){
      return res.json({ success: false, error: 'App Name Already Taken! Koi Aur Naam Likho' });
    }

    // ===== STEP 2: AGAR NAAM KHALI HAI TO APP BANAO =====
    const create = await fetch(`https://api.heroku.com/apps`, {
      method: 'POST',
      headers: hHeaders,
      body: JSON.stringify({ name: appName })
    });

    const created = await create.json();
    if(!create.ok){
      return res.json({ success: false, error: 'Heroku Create Failed: ' + (created.message || JSON.stringify(created)) });
    }

    // ===== STEP 3: CONFIG VARS LAGAO (SUDO + SESSION) =====
    const cleanSudo = String(sudo).replace(/[^0-9]/g, '');
    await fetch(`https://api.heroku.com/apps/${appName}/config-vars`, {
      method: 'PATCH',
      headers: hHeaders,
      body: JSON.stringify({
        SUDO: cleanSudo,
        SESSION_ID: session_id,
        PREFIX: '.',
        MODE: 'public'
      })
    });

    // ===== STEP 4: BUILDPACK LAGAO =====
    await fetch(`https://api.heroku.com/apps/${appName}/buildpacks`, {
      method: 'PUT',
      headers: hHeaders,
      body: JSON.stringify({ updates: [{ buildpack: 'heroku/nodejs' }] })
    });

    // ===== STEP 5: BOT CODE DEPLOY KARO (GitHub se) =====
    const REPO_TARBALL = 'https://github.com/SaqlainX-Levanter/Levanter/tarball/main';

    await fetch(`https://api.heroku.com/apps/${appName}/builds`, {
      method: 'POST',
      headers: hHeaders,
      body: JSON.stringify({
        source_blob: { url: REPO_TARBALL, version: 'v1' }
      })
    });

    // ===== STEP 6: AB ADMIN PANEL ME SAVE KARO =====
    const log = {
      app: appName,
      sudo: cleanSudo,
      time: new Date().toLocaleString('en-PK', { timeZone: 'Asia/Karachi' }),
      status: 'Deployed'
    };

    if(UPSTASH_URL && UPSTASH_TOKEN){
      await fetch(UPSTASH_URL + '/lpush/bot_logs/' + encodeURIComponent(JSON.stringify(log)), {
        headers: { Authorization: 'Bearer ' + UPSTASH_TOKEN }
      });
    }

    return res.json({ success: true, message: 'Bot Deployed Successfully!', app: appName });

  }catch(e){
    return res.json({ success: false, error: e.message });
  }
}
