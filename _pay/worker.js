// رحلة — سيرفر الدفع (Cloudflare Worker)
// POST /intent   : الطالب (داخل بحساب Firebase) بيطلب يدفع وحدات → بنحسب المبلغ هنا ونفتح صفحة Paymob
// POST /webhook  : Paymob بيبلغنا إن الدفع نجح → بنتأكد من الـ HMAC ونفعّل الوحدات لوحدها
// POST /src      : الطالب جه منين (فيسبوك/واتساب/…) → بيتكتب في حسابه مرة واحدة علشان صفحة الأدمن
// المفاتيح السرية (Secret Key / HMAC / حساب Firebase) متخزنة كـ secrets في Cloudflare، مش في الكود.

const PROJECT = 'rehla-g7';
const SITE = 'https://rehla-edu.com';
const PAYMOB = 'https://accept.paymob.com';
const PR = { unit: 99, three: 249, all: 299 };
const GRADES = { g7: 'أولى إعدادي', g8: 'تانية إعدادي', g9: 'تالتة إعدادي' };
const ALL_UNITS = ['u1', 'u2', 'u3', 'u4'];
const priceOf = n => (n >= 4 ? PR.all : n === 3 ? PR.three : n * PR.unit);

const cors = origin => ({
  'Access-Control-Allow-Origin': origin === SITE || origin === 'https://www.rehla-edu.com' ? origin : SITE,
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization',
  'Vary': 'Origin',
});
const json = (o, status = 200, h = {}) => new Response(JSON.stringify(o), { status, headers: { 'Content-Type': 'application/json', ...h } });

// ---------- helpers: base64url / RS256 ----------
const b64u = buf => btoa(String.fromCharCode(...new Uint8Array(buf))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const b64uStr = s => b64u(new TextEncoder().encode(s));
const fromB64u = s => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((s.length + 3) % 4)), c => c.charCodeAt(0));

// ---------- verify the student's Firebase ID token ----------
let JWKS = null, JWKS_AT = 0;
async function verifyIdToken(tok) {
  const [h, p, s] = (tok || '').split('.');
  if (!s) throw new Error('no token');
  const head = JSON.parse(new TextDecoder().decode(fromB64u(h)));
  const pay = JSON.parse(new TextDecoder().decode(fromB64u(p)));
  if (Date.now() - JWKS_AT > 3600e3 || !JWKS) {
    JWKS = (await (await fetch('https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com')).json()).keys;
    JWKS_AT = Date.now();
  }
  const jwk = JWKS.find(k => k.kid === head.kid);
  if (!jwk || head.alg !== 'RS256') throw new Error('bad key');
  const key = await crypto.subtle.importKey('jwk', jwk, { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' }, false, ['verify']);
  const ok = await crypto.subtle.verify('RSASSA-PKCS1-v1_5', key, fromB64u(s), new TextEncoder().encode(h + '.' + p));
  const now = Date.now() / 1000;
  if (!ok || pay.aud !== PROJECT || pay.iss !== 'https://securetoken.google.com/' + PROJECT || pay.exp < now || !pay.sub) throw new Error('bad token');
  return pay;
}

// ---------- Firestore through the service account ----------
let GTOK = null, GTOK_EXP = 0;
async function gToken(env) {
  if (GTOK && Date.now() < GTOK_EXP) return GTOK;
  const sa = JSON.parse(env.FIREBASE_SA);
  const now = Math.floor(Date.now() / 1000);
  const unsigned = b64uStr(JSON.stringify({ alg: 'RS256', typ: 'JWT' })) + '.' + b64uStr(JSON.stringify({
    iss: sa.client_email, scope: 'https://www.googleapis.com/auth/datastore', aud: 'https://oauth2.googleapis.com/token', iat: now, exp: now + 3600,
  }));
  const pem = sa.private_key.replace(/-----[^-]+-----/g, '').replace(/\s+/g, '');
  const key = await crypto.subtle.importKey('pkcs8', Uint8Array.from(atob(pem), c => c.charCodeAt(0)), { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' }, false, ['sign']);
  const sig = await crypto.subtle.sign('RSASSA-PKCS1-v1_5', key, new TextEncoder().encode(unsigned));
  const r = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: 'grant_type=urn%3Aietf%3Aparams%3Aoauth%3Agrant-type%3Ajwt-bearer&assertion=' + unsigned + '.' + b64u(sig),
  });
  const d = await r.json();
  if (!d.access_token) throw new Error('google auth failed');
  GTOK = d.access_token; GTOK_EXP = Date.now() + 50 * 60e3;
  return GTOK;
}
const FS = `https://firestore.googleapis.com/v1/projects/${PROJECT}/databases/(default)/documents`;
async function fsGet(env, path) {
  const r = await fetch(`${FS}/${path}`, { headers: { Authorization: 'Bearer ' + await gToken(env) } });
  if (r.status === 404) return null;
  if (!r.ok) throw new Error('firestore get ' + r.status);
  return r.json();
}
async function fsPatch(env, path, fields, mask) {
  const q = mask ? '?' + mask.map(m => 'updateMask.fieldPaths=' + encodeURIComponent(m)).join('&') : '';
  const r = await fetch(`${FS}/${path}${q}`, {
    method: 'PATCH', headers: { Authorization: 'Bearer ' + await gToken(env), 'Content-Type': 'application/json' }, body: JSON.stringify({ fields }),
  });
  if (!r.ok) throw new Error('firestore patch ' + r.status + ' ' + await r.text());
  return r.json();
}
const S = v => ({ stringValue: String(v) });
const I = v => ({ integerValue: String(v) });
const val = f => f ? (f.stringValue ?? f.timestampValue ?? f.integerValue ?? f.booleanValue ?? (f.arrayValue ? (f.arrayValue.values || []).map(val) : f.mapValue ? Object.fromEntries(Object.entries(f.mapValue.fields || {}).map(([k, x]) => [k, val(x)])) : null)) : null;

function ownedUnits(user, g) {
  const s = user && user.subs && user.subs[g];
  if (!s || !s.until || new Date(s.until) < new Date()) return [];
  const u = s.units || [];
  return u.includes('all') ? ALL_UNITS.slice() : u.filter(x => ALL_UNITS.includes(x));
}

// ---------- POST /intent ----------
async function intent(req, env) {
  const tok = await verifyIdToken((req.headers.get('Authorization') || '').replace(/^Bearer /, ''));
  const body = await req.json();
  const g = body.g, want = [...new Set(body.units || [])].filter(u => ALL_UNITS.includes(u));
  if (!GRADES[g] || !want.length) return json({ error: 'bad request' }, 400);
  const doc = await fsGet(env, 'users/' + tok.sub);
  if (!doc) return json({ error: 'register first' }, 409);
  const user = Object.fromEntries(Object.entries(doc.fields || {}).map(([k, x]) => [k, val(x)]));
  // وضع التجربة: الدفع متاح بس للحسابات اللي عليها tester = true
  if (env.MODE !== 'live' && user.tester !== true) return json({ error: 'test mode' }, 403);
  const own = ownedUnits(user, g), units = want.filter(u => !own.includes(u));
  if (!units.length) return json({ error: 'already active' }, 409);
  const egp = priceOf(units.length + own.length) - (own.length ? priceOf(own.length) : 0);
  const cents = egp * 100;
  const ref = `${tok.sub.slice(0, 10)}-${g}-${Date.now()}`;
  const name = String(user.student || 'طالب').trim().split(/\s+/);
  const phone = String(user.phone || '').replace(/\D/g, '');
  const r = await fetch(PAYMOB + '/v1/intention/', {
    method: 'POST', headers: { Authorization: 'Token ' + env.PAYMOB_SECRET_KEY, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      amount: cents, currency: 'EGP',
      payment_methods: [Number(env.PAYMOB_CARD_ID), Number(env.PAYMOB_APPLE_ID), Number(env.PAYMOB_WALLET_ID)].filter(Boolean),
      items: [{ name: `رحلة – ${GRADES[g]} (${units.length} وحدة)`, amount: cents, description: units.join(','), quantity: 1 }],
      billing_data: {
        first_name: name[0] || 'طالب', last_name: name.slice(1).join(' ') || 'رحلة', email: tok.email || user.email || 'student@rehla-edu.com',
        phone_number: phone.length >= 10 ? phone : '01000000000', apartment: 'NA', floor: 'NA', street: 'NA', building: 'NA', city: 'Cairo', country: 'EG', state: 'NA', postal_code: 'NA',
      },
      special_reference: ref,
      extras: { uid: tok.sub, g, units: units.join(',') },
      notification_url: new URL(req.url).origin + '/webhook',
      redirection_url: `${SITE}/checkout/?g=${g}`,
    }),
  });
  const d = await r.json().catch(() => ({}));
  if (!r.ok || !d.client_secret) return json({ error: 'paymob ' + r.status, detail: d.detail || d.message || null }, 502);
  // نحفظ الطلب علشان نعرف مين دفع إيه لما Paymob يبلغنا
  const order = String(d.intention_order_id || '');
  const pend = { uid: S(tok.sub), g: S(g), units: { arrayValue: { values: units.map(S) } }, cents: I(cents), ref: S(ref), status: S('pending'), created: { timestampValue: new Date().toISOString() } };
  await fsPatch(env, 'payments/' + (order || ref), { ...pend, order: S(order) });
  return json({ url: `${PAYMOB}/unifiedcheckout/?publicKey=${encodeURIComponent(env.PAYMOB_PUBLIC_KEY)}&clientSecret=${encodeURIComponent(d.client_secret)}` });
}

// ---------- POST /src ----------
// الطالب جه منين (fb / wa / st / …): بيتكتب في حسابه مرة واحدة بس، وللحسابات الجديدة بس (اللي اتعملت بعد ما التتبع اشتغل)
const SRC_FROM = '2026-12-10T14:40:00Z';
async function src(req, env) {
  let tok;
  try { tok = await verifyIdToken((req.headers.get('Authorization') || '').replace(/^Bearer /, '')); } catch (e) { return json({ error: 'auth' }, 401); }
  const body = await req.json().catch(() => null);
  if (!body || typeof body !== 'object') return json({ error: 'bad request' }, 400);
  const s = String(body.s || '').toLowerCase().replace(/[^a-z0-9_-]/g, '').slice(0, 24) || 'direct';
  const r = String(body.r || '').toLowerCase().replace(/[^a-z0-9.-]/g, '').slice(0, 60);
  const l = String(body.l || '').replace(/[^A-Za-z0-9/_.-]/g, '').slice(0, 40);
  const doc = await fsGet(env, 'users/' + tok.sub);
  if (!doc) return json({ error: 'register first' }, 409);
  const f = doc.fields || {};
  if (f.src) return json({ ok: true, skip: 'already set' });
  const made = val(f.createdAt);
  if (made && new Date(made) < new Date(SRC_FROM)) return json({ ok: true, skip: 'before tracking' });
  await fsPatch(env, 'users/' + tok.sub, { src: S(s), srcRef: S(r), srcLand: S(l), srcAt: { timestampValue: new Date().toISOString() } }, ['src', 'srcRef', 'srcLand', 'srcAt']);
  return json({ ok: true, src: s });
}

// ---------- POST /webhook ----------
const HKEYS = ['amount_cents', 'created_at', 'currency', 'error_occured', 'has_parent_transaction', 'id', 'integration_id', 'is_3d_secure', 'is_auth', 'is_capture', 'is_refunded', 'is_standalone_payment', 'is_voided', 'order.id', 'owner', 'pending', 'source_data.pan', 'source_data.sub_type', 'source_data.type', 'success'];
async function hmacOk(obj, given, secret) {
  const str = HKEYS.map(k => { const v = k.split('.').reduce((o, p) => (o == null ? o : o[p]), obj); return v == null ? '' : String(v); }).join('');
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(secret), { name: 'HMAC', hash: 'SHA-512' }, false, ['sign']);
  const mac = [...new Uint8Array(await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(str)))].map(b => b.toString(16).padStart(2, '0')).join('');
  return mac === String(given || '').toLowerCase();
}
async function webhook(req, env) {
  const body = await req.json().catch(() => null);
  const obj = body && body.obj;
  if (!obj || body.type !== 'TRANSACTION') return json({ ok: true, skip: 'not a transaction' });
  if (!await hmacOk(obj, new URL(req.url).searchParams.get('hmac'), env.PAYMOB_HMAC)) return json({ error: 'bad hmac' }, 401);
  const order = String(obj.order && obj.order.id || '');
  const ref = obj.order && obj.order.merchant_order_id || '';
  let p = order && await fsGet(env, 'payments/' + order), pid = order;
  if (!p && ref) { p = await fsGet(env, 'payments/' + ref); pid = ref; }
  if (!p) return json({ ok: true, skip: 'unknown order' });
  const P = Object.fromEntries(Object.entries(p.fields || {}).map(([k, x]) => [k, val(x)]));
  const paid = obj.success === true && !obj.pending && !obj.is_voided && !obj.is_refunded && Number(obj.amount_cents) === Number(P.cents);
  await fsPatch(env, 'payments/' + pid, { status: S(paid ? 'paid' : 'failed'), txn: S(obj.id), method: S(obj.source_data && obj.source_data.type || ''), at: { timestampValue: new Date().toISOString() } }, ['status', 'txn', 'method', 'at']);
  if (!paid || P.status === 'paid') return json({ ok: true });
  // تفعيل: نضيف الوحدات على اللي عنده
  const u = await fsGet(env, 'users/' + P.uid);
  const user = u ? Object.fromEntries(Object.entries(u.fields || {}).map(([k, x]) => [k, val(x)])) : {};
  const units = [...new Set([...ownedUnits(user, P.g), ...P.units])].sort();
  const until = new Date((env.UNTIL || '2027-02-15') + 'T23:59:59+02:00').toISOString();
  await fsPatch(env, 'users/' + P.uid, {
    subs: { mapValue: { fields: { [P.g]: { mapValue: { fields: { until: { timestampValue: until }, units: { arrayValue: { values: (units.length >= 4 ? ['all'] : units).map(S) } }, paidBy: S('paymob') } } } } } },
  }, ['subs.' + P.g]);
  return json({ ok: true, activated: true });
}

export default {
  async fetch(req, env) {
    const url = new URL(req.url), h = cors(req.headers.get('Origin'));
    if (req.method === 'OPTIONS') return new Response(null, { headers: h });
    try {
      if (req.method === 'POST' && url.pathname === '/intent') { const r = await intent(req, env); Object.entries(h).forEach(([k, v]) => r.headers.set(k, v)); return r; }
      if (req.method === 'POST' && url.pathname === '/src') { const r = await src(req, env); Object.entries(h).forEach(([k, v]) => r.headers.set(k, v)); return r; }
      if (req.method === 'POST' && url.pathname === '/webhook') return await webhook(req, env);
      if (url.pathname === '/') return json({ ok: true, service: 'rehla-pay' });
      return json({ error: 'not found' }, 404);
    } catch (e) {
      return json({ error: String(e.message || e) }, 500, h);
    }
  },
};
