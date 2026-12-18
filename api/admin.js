export default async function handler(req, res){
  const { password } = req.query;
  if(password !== process.env.ADMIN_PASSWORD) return res.status(401).json({ error: 'Wrong Password' });
  try{
    const r = await fetch(process.env.UPSTASH_REDIS_REST_URL + '/lrange/bot_logs/0/100', {
      headers: { Authorization: 'Bearer ' + process.env.UPSTASH_REDIS_REST_TOKEN }
    });
    const d = await r.json();
    const logs = (d.result || []).map(x => JSON.parse(x));
    return res.json({ success: true, logs });
  }catch(e){ return res.json({ success: false, error: e.message }); }
}
