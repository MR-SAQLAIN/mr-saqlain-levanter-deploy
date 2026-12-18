export default async function handler(req, res){
  const pass = req.query.password || '';
  const ADMIN_PASS = process.env.ADMIN_PASSWORD;

  // Agar Vercel me Password set hi nahi hai to bhi Bots mat dikhao
  if(!ADMIN_PASS) return res.json({ success: false, error: 'ADMIN_PASSWORD Vercel me set nahi hai!' });
  if(pass !== ADMIN_PASS) return res.json({ success: false, error: 'Wrong Password' });

  const KEY = process.env.HEROKU_API_KEY;
  const UPSTASH_URL = process.env.UPSTASH_REDIS_REST_URL;
  const UPSTASH_TOKEN = process.env.UPSTASH_REDIS_REST_TOKEN;

  try{
    const hRes = await fetch('https://api.heroku.com/apps', {
      headers: { 'Authorization': `Bearer ${KEY}`, 'Accept': 'application/vnd.heroku+json; version=3' }
    });
    const hApps = await hRes.json();
    const liveNames = Array.isArray(hApps) ? hApps.map(a => a.name) : [];

    const uRes = await fetch(UPSTASH_URL + '/lrange/bot_logs/0/-1', {
      headers: { Authorization: 'Bearer ' + UPSTASH_TOKEN }
    });
    const uData = await uRes.json();
    const logs = uData.result || [];
    let finalLogs = [];
    for(let logStr of logs){
      try{
        const log = JSON.parse(logStr);
        if(liveNames.includes(log.app)){
          finalLogs.push(log);
        } else {
          await fetch(UPSTASH_URL + '/lrem/bot_logs/1/' + encodeURIComponent(logStr), {
            headers: { Authorization: 'Bearer ' + UPSTASH_TOKEN }
          });
        }
      }catch(e){}
    }
    return res.json({ success: true, bots: finalLogs });
  }catch(e){
    return res.json({ success: false, error: e.message });
  }
}
