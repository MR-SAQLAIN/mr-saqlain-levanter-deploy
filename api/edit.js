export default async function handler(req, res){
  if(req.method !== 'POST') return res.status(405).json({ error: 'POST only' });
  const { password, app, sudo, session_id } = req.body;
  if(password !== process.env.ADMIN_PASSWORD) return res.status(401).json({ error: 'Wrong Password' });
  if(!app) return res.json({ success: false, error: 'App name missing' });

  const KEY = process.env.HEROKU_API_KEY;
  const UPSTASH_URL = process.env.UPSTASH_REDIS_REST_URL;
  const UPSTASH_TOKEN = process.env.UPSTASH_REDIS_REST_TOKEN;

  if(!KEY) return res.json({ success: false, error: 'HEROKU_API_KEY missing in Vercel!' });

  try{
    let update = {};
    if(sudo) update.SUDO = String(sudo).replace(/[^0-9]/g, '');
    if(session_id) update.SESSION_ID = session_id;

    // ===== STEP 1: Heroku me Update =====
    const r = await fetch(`https://api.heroku.com/apps/${app.trim()}/config-vars`, {
      method: 'PATCH',
      headers: { 'Authorization': `Bearer ${KEY}`, 'Accept': 'application/vnd.heroku+json; version=3', 'Content-Type': 'application/json' },
      body: JSON.stringify(update)
    });
    const d = await r.json();
    if(!r.ok){
      return res.json({ success: false, error: 'Heroku Error: ' + (d.message || 'Bot Not Found') });
    }

    // Heroku Restart taake naya SUDO lag jaye
    await fetch(`https://api.heroku.com/apps/${app.trim()}/dynos`, {
      method: 'DELETE',
      headers: { 'Authorization': `Bearer ${KEY}`, 'Accept': 'application/vnd.heroku+json; version=3' }
    });

    // ===== STEP 2: Admin Panel ke Log me bhi Update - YEHI MAIN FIX HAI =====
    if(UPSTASH_URL && UPSTASH_TOKEN){
      const uHeaders = { Authorization: 'Bearer ' + UPSTASH_TOKEN };
      const lr = await fetch(UPSTASH_URL + '/lrange/bot_logs/0/100', { headers: uHeaders });
      const ld = await lr.json();
      let logs = (ld.result || []).map(x => { try{return JSON.parse(x)}catch{return null} }).filter(Boolean);

      // Isi App ka SUDO badlo
      logs = logs.map(l => l.app === app.trim() ? { ...l, sudo: update.SUDO || l.sudo, status: 'Edited', time: new Date().toLocaleString('en-PK', { timeZone: 'Asia/Karachi' }) } : l);

      // Purane logs delete karke naye save karo
      await fetch(UPSTASH_URL + '/del/bot_logs', { headers: uHeaders });
      for(let l of logs.reverse()){
        await fetch(UPSTASH_URL + '/lpush/bot_logs/' + encodeURIComponent(JSON.stringify(l)), { headers: uHeaders });
      }
    }

    return res.json({ success: true, message: 'Bot Updated! Heroku + Admin Panel dono me SUDO change ho gaya!' });
  }catch(e){ return res.json({ success: false, error: e.message }); }
}
