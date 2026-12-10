// رحلة — بنعرف الزائر جه منين (فيسبوك، واتساب، …) علشان صفحة الأدمن تبيّن أنهي بوست بيجيب ناس.
// بيتحفظ على الجهاز اسم المكان بس (زي fb أو wa)، ومش بيتبعت غير مرة واحدة بعد التسجيل. مفيش أي أدوات تتبّع من شركات تانية.
(function () {
  var K = 'rehla-src', TAGS = ['s', 'src', 'utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term', 'fbclid'];
  var clean = function (v) { return String(v || '').toLowerCase().replace(/[^a-z0-9_-]/g, '').slice(0, 24); };
  var read = function () { try { return JSON.parse(localStorage.getItem(K) || 'null'); } catch (e) { return null; } };
  try {
    var q = new URLSearchParams(location.search), now = Date.now();
    var tag = clean(q.get('s') || q.get('src') || q.get('utm_source'));
    var ref = '';
    try { ref = document.referrer ? new URL(document.referrer).hostname.toLowerCase().replace(/^www\./, '') : ''; } catch (e) {}
    // صفحات الموقع نفسه، وتسجيل الدخول بجوجل، وصفحة الدفع: مش مصدر
    if (/(^|\.)rehla-edu\.com$|firebaseapp\.com$|\.web\.app$|^accounts\.google\.|^accounts\.youtube\.|paymob\.com$/.test(ref)) ref = '';
    var got = ref ? (/(^|\.)instagram\.com$/.test(ref) ? 'ig'
      : /(^|\.)(facebook\.com|fb\.com|fb\.me|messenger\.com)$/.test(ref) ? 'fb'
      : /whatsapp/.test(ref) ? 'wa'
      : /tiktok/.test(ref) ? 'tt'
      : /(^|\.)(youtube\.com|youtu\.be)$/.test(ref) ? 'yt'
      : /(^|\.)google\./.test(ref) ? 'google'
      : 'web') : (q.get('fbclid') ? 'fb' : '');
    var old = read(), stale = !old || now - (old.t || 0) > 30 * 864e5;
    // اللينك اللي عليه كود (?s=fb) هو الأهم ودايمًا بيتسجل. غير كده: بنسجّل لو مفيش حاجة قبل كده أو اللي قبل كده كان «مباشر».
    var s = tag || got || 'direct';
    if (tag || stale || (got && old.s === 'direct')) localStorage.setItem(K, JSON.stringify({ s: s, r: ref.slice(0, 60), l: location.pathname.slice(0, 40), t: now }));
    // نشيل الكود من شريط العنوان علشان لو حد نسخ اللينك وبعته، ما يتحسبش على نفس المكان
    if (TAGS.some(function (k) { return q.has(k); })) {
      TAGS.forEach(function (k) { q.delete(k); });
      var qs = q.toString();
      history.replaceState(history.state, '', location.pathname + (qs ? '?' + qs : '') + location.hash);
    }
  } catch (e) {}

  // بعد التسجيل/الدخول: نبعت المصدر مرة واحدة لسيرفر رحلة (هو اللي بيكتبه في حساب الطالب، أول مرة بس)
  window.rehlaSrc = function (user) {
    try {
      var C = window.APP_CONFIG || {}, api = C.srcApi || (C.payApi ? C.payApi.replace(/\/intent$/, '/src') : '');
      if (!api || !user || !user.uid || !user.getIdToken) return;
      var F = 'rehla-src-ok:' + user.uid;
      if (localStorage.getItem(F)) return;
      var d = read() || { s: 'direct', r: '', l: '', t: 0 };
      user.getIdToken().then(function (t) {
        return fetch(api, { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + t }, body: JSON.stringify({ s: d.s, r: d.r, l: d.l }) });
      }).then(function (r) { if (r.ok || r.status === 400) localStorage.setItem(F, '1'); }).catch(function () {});
    } catch (e) {}
  };
})();
