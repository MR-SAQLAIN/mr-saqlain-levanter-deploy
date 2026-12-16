// api/pair.js - GENERATE PAIR CODE
// MR SAQLAIN - LEVANTER BOT DEPLOY

export default async function handler(req, res) {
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
    const { number } = req.body;

    if (!number) {
      return res.status(400).json({ success: false, error: 'Number is required' });
    }

    const cleanNumber = String(number).replace(/[^0-9]/g, '');

    if (cleanNumber.length < 10) {
      return res.status(400).json({ success: false, error: 'Please enter a valid WhatsApp Number with country code' });
    }

    // Get Pair Code from Levanter Pair API
    const pairRes = await fetch(`https://levanter.site/api/pair?number=${cleanNumber}`);
    const data = await pairRes.json();

    let code = data.code || data.pairCode || data.pair_code;

    if (code) {
      return res.status(200).json({
        success: true,
        code: code,
        number: cleanNumber
      });
    }

    return res.status(400).json({
      success: false,
      error: data.error || 'Pair Code not found. Please try again.'
    });

  } catch (e) {
    return res.status(500).json({ success: false, error: e.message || 'Server Error' });
  }
}
