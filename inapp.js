// رحلة — لو الصفحة مفتوحة من جوه فيسبوك أو إنستجرام (أو أي تطبيق تاني)، جوجل بيرفض تسجيل الدخول.
// فبنطلب من ولي الأمر يفتح نفس الصفحة في Chrome أو Safari، وبنحافظ على كود المصدر (?s=) والوحدات اللي اختارها.
(function () {
  var ua = navigator.userAgent || '', android = /Android/i.test(ua), ios = /iPhone|iPad|iPod/i.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
  var ig = /Instagram|Barcelona/i.test(ua), fb = /FBAN|FBAV|FB_IAB|Messenger/i.test(ua), tt = /musical_ly|BytedanceWebview|TikTok/i.test(ua);
  var app = ig || fb || tt || /Snapchat|LinkedInApp/i.test(ua) || (android && /;\s*wv\)/.test(ua)) || (ios && /AppleWebKit/.test(ua) && !/Safari\//.test(ua) && !navigator.standalone);
  if (!app) return;
  var skip = false, name = ig ? 'إنستجرام' : fb ? 'فيسبوك' : tt ? 'تيك توك' : 'التطبيق ده', B = android ? 'Chrome' : 'Safari';

  function link() {
    var q = new URLSearchParams(location.search), d = null, s = '';
    try { d = JSON.parse(localStorage.getItem('rehla-src') || 'null'); } catch (e) {}
    s = q.get('s') || (d && d.s) || '';
    if (!s || s === 'direct' || s === 'web') s = ig ? 'ig' : fb ? 'fb' : tt ? 'tt' : s;
    if (s && s !== 'direct') q.set('s', s);
    if (/^\/checkout\//.test(location.pathname)) try {
      var c = JSON.parse(sessionStorage.getItem('rehla-co') || 'null');
      if (c && c.g) { q.set('g', c.g); if (c.sel && c.sel.length) q.set('u', c.sel.join(',')); }
    } catch (e) {}
    var t = q.toString();
    return location.origin + location.pathname + (t ? '?' + t : '');
  }
  // «فتح في المتصفح» من قايمة التطبيق بيفتح العنوان اللي ظاهر، فلازم الكود يكون فيه
  function keep() { try { history.replaceState(history.state, '', link().replace(location.origin, '') + location.hash); } catch (e) {} }
  keep();

  function copy(b) {
    var u = link(), ok = function () { b.textContent = '✓ اتنسخ. افتح ' + B + ' والزقه فوق'; };
    var old = function () { var i = document.createElement('textarea'); i.value = u; i.style.cssText = 'position:fixed;top:0;opacity:0'; document.body.appendChild(i); i.focus(); i.select(); i.setSelectionRange(0, 999); var r = false; try { r = document.execCommand('copy'); } catch (e) {} i.remove(); if (r) ok(); else window.prompt ? (b.textContent = u) : 0; };
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(u).then(ok, old); else old();
  }
  var close = function () { var x = document.getElementById('inapp'); if (x) x.remove(); };

  function show() {
    if (skip || document.getElementById('inapp')) return;
    keep();
    var u = link(), href = android ? 'intent://' + u.replace(/^https?:\/\//, '') + '#Intent;scheme=https;package=com.android.chrome;end' : (!ig && !fb ? u.replace(/^https:/, 'x-safari-https:') : '');
    var main = 'display:flex;align-items:center;justify-content:center;width:100%;min-height:54px;box-sizing:border-box;border-radius:14px;font-weight:700;font-size:18px;font-family:inherit;text-decoration:none;cursor:pointer;';
    var gold = main + 'background:#e0ab2e;color:#0b1a3a;border:0;', line = main + 'background:#fff;color:#0b1a3a;border:1.5px solid #c9ced9;';
    var num = function (n, t) { return '<li style="display:flex;gap:10px;align-items:flex-start;margin:0 0 10px"><b style="flex:none;width:28px;height:28px;border-radius:50%;background:#0b1a3a;color:#fff;display:flex;align-items:center;justify-content:center;font-size:15px">' + n + '</b><span>' + t + '</span></li>'; };
    var pic = '<svg viewBox="0 0 300 118" role="img" aria-label="دوس على التلات نقط واختار فتح في المتصفح" style="display:block;width:100%;height:auto;margin:4px 0 14px" direction="ltr"><rect x="1" y="1" width="298" height="116" rx="14" fill="#f3f5f9" stroke="#d5dae4"/><rect x="1" y="1" width="298" height="38" rx="14" fill="#fff"/><text x="22" y="26" font-size="17" fill="#667" font-family="Arial">✕</text><text x="150" y="25" text-anchor="middle" font-size="14" fill="#445" font-family="Arial">rehla-edu.com</text><circle cx="272" cy="20" r="15" fill="#fff3d0" stroke="#e0ab2e" stroke-width="2.5"/><g fill="#0b1a3a"><circle cx="265.5" cy="20" r="2"/><circle cx="272" cy="20" r="2"/><circle cx="278.5" cy="20" r="2"/></g><rect x="92" y="48" width="196" height="58" rx="11" fill="#fff" stroke="#d5dae4"/><rect x="98" y="76" width="184" height="25" rx="7" fill="#fff3d0" stroke="#e0ab2e" stroke-width="2"/><rect x="108" y="58" width="90" height="7" rx="3.5" fill="#d5dae4"/><text x="190" y="93" text-anchor="middle" font-size="13.5" font-weight="700" fill="#0b1a3a" font-family="Arial">' + (android ? 'Open in Chrome' : 'Open in browser') + '</text></svg>';
    var guide = pic + '<ol style="list-style:none;margin:0 0 6px;padding:0">' + num('١', 'دوس على التلات نقط <b>•••</b> اللي في ركن الشاشة.') + num('٢', 'اختار <b>«فتح في المتصفح»</b> أو <span dir="ltr" style="display:inline-block;white-space:nowrap">Open in browser</span>') + num('٣', 'الصفحة هتفتح تاني، ادخل منها بحساب Google.') + '</ol>';
    var d = document.createElement('div');
    d.id = 'inapp'; d.dir = 'rtl'; d.lang = 'ar'; d.setAttribute('role', 'dialog'); d.setAttribute('aria-modal', 'true'); d.setAttribute('aria-labelledby', 'inapp-t');
    d.style.cssText = 'position:fixed;inset:0;z-index:99999;background:rgba(8,18,42,.72);display:flex;align-items:center;justify-content:center;padding:16px;overflow:auto;box-sizing:border-box';
    d.innerHTML = '<div style="background:#fff;color:#1b2540;border-radius:20px;padding:22px 20px;max-width:420px;width:100%;box-sizing:border-box;margin:auto;font-size:16.5px;line-height:1.7;text-align:right">'
      + '<h2 id="inapp-t" style="margin:0 0 6px;font-size:23px;line-height:1.4;color:#0b1a3a">خطوة واحدة قبل الدخول</h2>'
      + '<p style="margin:0 0 14px">إنت فاتح رحلة من جوه ' + name + '، وجوجل مش بيسمح بتسجيل الدخول من هنا. افتح الصفحة في ' + B + ' وكمّل عادي.</p>'
      + (href ? '<a id="inapp-go" href="' + href.replace(/&/g, '&amp;').replace(/"/g, '&quot;') + '" style="' + gold + '">افتح في ' + B + '</a><p style="margin:16px 0 8px;font-weight:700">ما فتحش؟ اعمل كده:</p>' : '')
      + guide
      + '<button type="button" id="inapp-cp" style="' + (href ? line : gold) + '">انسخ اللينك</button>'
      + '<button type="button" id="inapp-x" style="' + main + 'background:none;border:0;color:#5a6478;font-size:15px;font-weight:400;min-height:44px;margin-top:6px;text-decoration:underline">اقفل وكمّل من هنا</button></div>';
    document.body.appendChild(d);
    document.getElementById('inapp-cp').onclick = function () { copy(this); };
    document.getElementById('inapp-x').onclick = function () { skip = true; close(); };
  }
  // show: أول ما شاشة الدخول تظهر — block: لما يدوس «الدخول بحساب Google»
  window.rehlaInApp = { show: show, block: function () { if (skip) return false; show(); return true; } };
})();
