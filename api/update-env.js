export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'POST only' });
  const b = req.body;
  if (!b.app_name || !b.session_id) return res.json({ success: false, error: 'App Name and Session required' });
  const KEY = process.env.HEROKU_API_KEY;
  if (!KEY) return res.json({ success: false, error: 'HEROKU_API_KEY NOT SET' });
  const headers = { 'Authorization': `Bearer ${KEY}`, 'Accept': 'application/vnd.heroku+json; version=3', 'Content-Type': 'application/json' };
  try {
    const updateVars = {
      SESSION_ID: b.session_id,
      PREFIX: b.prefix || '.',
      SUDO: b.sudo || '923310256226',
      STICKER_PACKNAME: b.sticker_packname || 'ᬊ͜͡ 𝛭𝑅 𝑆𝛥𝑄𝐿𝛥𝛪𝛮ꫂ⃟🥂🖤',
      HEROKU_APP_NAME: b.heroku_app_name || b.app_name,
      HEROKU_API_KEY: KEY,
      WARN_LIMIT: b.warn_limit || '3',
      FORCE_LOGOUT: b.force_logout || 'false',
      ANTILINK_MSG: b.antilink_msg || '_Antilink Detected &mention kicked_',
      ANTISPAM_MSG: b.antispam_msg || '_Antispam Detected &mention kicked_',
      ANTIWORDS_MSG: b.antiwords_msg || '_Antiword Detected &mention kicked_',
      ANTIWORDS: b.antiwords || 'word1,word2,word3',
      BOT_LANG: b.bot_lang || 'en',
      REJECT_CALL: b.reject_call || 'false',
      AUTO_STATUS_VIEW: b.auto_status_view || 'false',
      SEND_READ: b.send_read || 'false',
      DISABLE_START_MESSAGE: b.disable_start_message || 'false',
      ALWAYS_ONLINE: b.always_online || 'false'
    };
    await fetch(`https://api.heroku.com/apps/${b.app_name}/config-vars`, { method: 'PATCH', headers, body: JSON.stringify(updateVars) });
    await fetch(`https://api.heroku.com/apps/${b.app_name}/dynos`, { method: 'DELETE', headers });
    return res.json({ success: true });
  } catch (e) { return res.json({ success: false, error: e.message }); }
}
