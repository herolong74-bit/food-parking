// 美食停車好方便 — TDX 停車資料中繼站（Vercel Serverless Function）
// 金鑰放在 Vercel 專案的 Environment Variables：TDX_ID、TDX_SECRET（不要寫在程式裡）
const AUTH = 'https://tdx.transportdata.tw/auth/realms/TDXConnect/protocol/openid-connect/token';
const API = 'https://tdx.transportdata.tw/api/basic';
let token = null, tokenExp = 0;

async function getToken() {
  if (token && Date.now() < tokenExp) return token;
  const r = await fetch(AUTH, {
    method: 'POST',
    headers: { 'content-type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ grant_type: 'client_credentials', client_id: String(process.env.TDX_ID || '').trim(), client_secret: String(process.env.TDX_SECRET || '').trim() })
  });
  if (!r.ok) {
    let why = '';
    try { const e = await r.json(); why = [e.error, e.error_description].filter(Boolean).join(' - '); } catch (x) {}
    throw new Error('取得 TDX token 失敗 ' + r.status + (why ? '（' + why + '）' : ''));
  }
  const j = await r.json();
  token = j.access_token;
  tokenExp = Date.now() + Math.max(60, (j.expires_in || 3600) - 300) * 1000;
  return token;
}

module.exports = async (req, res) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  const path = String((req.query && req.query.path) || '');
  const id = String(process.env.TDX_ID || '').trim(), sec = String(process.env.TDX_SECRET || '').trim();
  const hasKey = !!(id && sec);
  if (!path) return res.status(200).json({ ok: true, msg: '中繼站運作中', key: hasKey, idLen: id.length, secretLen: sec.length, idStart: id.slice(0, 11) });
  if (!/^\/v1\/Parking\/[A-Za-z0-9\/]+$/.test(path)) return res.status(400).json({ error: '只允許停車資料路徑' });
  if (!hasKey) return res.status(500).json({ error: '還沒設定 TDX_ID / TDX_SECRET 環境變數' });
  try {
    const url = API + path + '?%24format=JSON';
    const call = async () => fetch(url, { headers: { authorization: 'Bearer ' + (await getToken()) } });
    let r = await call();
    if (r.status === 401) { token = null; r = await call(); }
    // TDX 免費方案有每秒次數限制：遇到 429 等一下再試，最多 2 次
    for (let i = 0; i < 2 && r.status === 429; i++) {
      await new Promise(ok => setTimeout(ok, 1200 * (i + 1)));
      r = await call();
    }
    const body = await r.text();
    const ttl = /Availability/i.test(path) ? 60 : 3600;
    if (r.ok) res.setHeader('Cache-Control', `public, s-maxage=${ttl}, stale-while-revalidate=${ttl}`);
    res.setHeader('content-type', 'application/json; charset=utf-8');
    return res.status(r.status).send(body);
  } catch (e) {
    return res.status(502).json({ error: String(e.message || e) });
  }
};
