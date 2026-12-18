export default async function handler(req, res){
  if(req.method !== 'POST') return res.status(405).json({ error: 'POST only' });
  const { password, app, sudo, session_id } = req.body;
  if(password !== process.env.ADMIN_PASSWORD) return res.status(401).json({ error: 'Wrong Password' });
  if(!app) return res.json({ success: false, error: 'App name missing' });

  const KEY = process.env.HEROKU_API_KEY;
  try{
    let update = {};
    if(sudo) update.SUDO = String(sudo).replace(/[^0-9]/g, '');
    if(session_id) update.SESSION_ID = session_id;

    const r = await fetch(`https://api.heroku.com/apps/${app}/config-vars`, {
      method: 'PATCH',
      headers: { 'Authorization': `Bearer ${KEY}`, 'Accept': 'application/vnd.heroku+json; version=3', 'Content-Type': 'application/json' },
      body: JSON.stringify(update)
    });
    const d = await r.json();
    if(d.id === undefined && d.SUDO === undefined && r.status !== 200){
      return res.json({ success: false, error: 'Heroku Update Failed: ' + JSON.stringify(d) });
    }
    // Heroku ko Restart karo taake naya SUDO lag jaye
    await fetch(`https://api.heroku.com/apps/${app}/dynos`, {
      method: 'DELETE',
      headers: { 'Authorization': `Bearer ${KEY}`, 'Accept': 'application/vnd.heroku+json; version=3' }
    });
    return res.json({ success: true, message: 'Bot Updated & Restarted!' });
  }catch(e){ return res.json({ success: false, error: e.message }); }
}
