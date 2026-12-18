export default async function handler(req, res){
  const { password } = req.query;
  if(password !== process.env.ADMIN_PASSWORD) return res.status(401).json({ error: 'Wrong Password' });

  const UPSTASH_URL = process.env.UPSTASH_REDIS_REST_URL;
  const UPSTASH_TOKEN = process.env.UPSTASH_REDIS_REST_TOKEN;
  const HEROKU_KEY = process.env.HEROKU_API_KEY;
  const uHeaders = { Authorization: 'Bearer ' + UPSTASH_TOKEN };

  // ===== EDIT BOT =====
  if(req.method === 'POST'){
    const { app, newSudo, newSession, action } = req.body || {};
    if(!app) return res.json({ success: false, error: 'App name missing' });

    // DELETE BOT - Heroku se bhi delete + Log se bhi
    if(action === 'delete'){
      try{
        await fetch(`https://api.heroku.com/apps/${app}`, { method: 'DELETE', headers: { 'Authorization': `Bearer ${HEROKU_KEY}`, 'Accept': 'application/vnd.heroku+json; version=3' } });
        // Log se remove
        const r = await fetch(UPSTASH_URL + '/lrange/bot_logs/0/100', { headers: uHeaders });
        const d = await r.json();
        const logs = (d.result || []).map(x => { try{return JSON.parse(x)}catch{return null} }).filter(Boolean);
        const remain = logs.filter(l => l.app !== app);
        await fetch(UPSTASH_URL + '/del/bot_logs', { headers: uHeaders });
        for(let l of remain.reverse()){
          await fetch(UPSTASH_URL + '/lpush/bot_logs/' + encodeURIComponent(JSON.stringify(l)), { headers: uHeaders });
        }
        return res.json({ success: true, msg: 'Bot Deleted' });
      }catch(e){ return res.json({ success: false, error: e.message }); }
    }

    // EDIT BOT - Heroku Config Update
    if(action === 'edit'){
      try{
        let config = {};
        if(newSudo) config.SUDO = String(newSudo).replace(/[^0-9]/g, '');
        if(newSession) config.SESSION_ID = newSession;
        const hr = await fetch(`https://api.heroku.com/apps/${app}/config-vars`, {
          method: 'PATCH',
          headers: { 'Authorization': `Bearer ${HEROKU_KEY}`, 'Accept': 'application/vnd.heroku+json; version=3', 'Content-Type': 'application/json' },
          body: JSON.stringify(config)
        });
        if(!hr.ok) return res.json({ success: false, error: 'Heroku Update Failed' });

        // Log bhi update karo
        const r = await fetch(UPSTASH_URL + '/lrange/bot_logs/0/100', { headers: uHeaders });
        const d = await r.json();
        let logs = (d.result || []).map(x => { try{return JSON.parse(x)}catch{return null} }).filter(Boolean);
        logs = logs.map(l => l.app === app ? { ...l, sudo: config.SUDO || l.sudo, status: 'Edited' } : l);
        await fetch(UPSTASH_URL + '/del/bot_logs', { headers: uHeaders });
        for(let l of logs.reverse()){
          await fetch(UPSTASH_URL + '/lpush/bot_logs/' + encodeURIComponent(JSON.stringify(l)), { headers: uHeaders });
        }
        return res.json({ success: true, msg: 'Bot Updated - Heroku Restart Hoga' });
      }catch(e){ return res.json({ success: false, error: e.message }); }
    }
    return res.json({ success: false, error: 'Invalid Action' });
  }

  // ===== GET LOGS =====
  try{
    const r = await fetch(UPSTASH_URL + '/lrange/bot_logs/0/100', { headers: uHeaders });
    const d = await r.json();
    const logs = (d.result || []).map(x => { try{return JSON.parse(x)}catch{return null} }).filter(Boolean);
    return res.json({ success: true, logs });
  }catch(e){ return res.json({ success: false, error: e.message }); }
}
