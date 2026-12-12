// Zahi School — LAN version switches (loaded before app.js).
// On the school computer the app is served by the program itself; on a phone it is the APK, which
// talks to the school computer over the WiFi and keeps working offline outside the school.
(function () {
  var C = window.Capacitor, native = !!(C && C.isNativePlatform && C.isNativePlatform());
  window.ZAHI_LAN = { phone: native };
  if (!native) return;
  var N = C.Plugins.ZahiNative;
  window.zahiPhone = {
    shareWhatsApp: function (phone, b64, text) { return N.shareWhatsApp({ phone: phone, data: b64, text: text || '' }); },
    wifiIp: function () { return N.wifiIp().then(function (r) { return r.ip || null; }); },
    saveText: function (name, text) { return N.saveText({ name: name, text: text }).then(function (r) { return r.path; }); },
  };
  // printing (receipts, result cards, challans) through Android's print service
  window.print = function () { N.print({ name: document.title || 'Zahi School' }); };
  // WhatsApp / web links open in their own app
  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a[href]');
    if (!a) return;
    var h = a.getAttribute('href') || '';
    if (/^(https?:|whatsapp:|tel:|mailto:)/i.test(h) && !/^https?:\/\/localhost/i.test(h)) { e.preventDefault(); N.openUrl({ url: h }); }
    else if (/^data:/.test(h) && a.hasAttribute('download')) { e.preventDefault(); N.saveImage({ data: h.split(',')[1], name: a.getAttribute('download') || 'zahi.png' }); }
  }, true);
})();
