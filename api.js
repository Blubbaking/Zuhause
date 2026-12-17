// Ersetzt google.script.run aus Apps Script: gleiche Aufrufe, aber über das Internet
(function () {
  let key = null;
  try { key = localStorage.getItem('zugang'); } catch (e) {}
  let fragen = null; // beim Start wird nur einmal nach dem Zugangscode gefragt

  async function senden(fn, args) {
    let r;
    try {
      r = await fetch(API_URL, { method: 'POST', body: JSON.stringify({ fn: fn, args: args, key: key }), redirect: 'follow' });
    } catch (e) {
      throw new Error('Keine Verbindung zum Server.');
    }
    try { return await r.json(); } catch (e) { throw new Error('Keine gültige Antwort. Stimmt API_URL in config.js?'); }
  }

  async function api(fn, args) {
    let a = await senden(fn, args);
    if (!a.ok && /^ZUGANG/.test(a.error || '')) {
      if (!fragen) fragen = Promise.resolve().then(() => prompt('Zugangscode eingeben:')).finally(() => setTimeout(() => { fragen = null; }, 500));
      const k = await fragen;
      if (k) {
        key = k.trim();
        try { localStorage.setItem('zugang', key); } catch (e) {}
        a = await senden(fn, args);
      }
    }
    if (!a.ok) throw new Error(a.error || 'Unbekannter Fehler');
    return a.data;
  }

  const leer = function () {};
  function lauf(ok, fehler) {
    return new Proxy({}, {
      get: function (_, name) {
        if (name === 'withSuccessHandler') return function (f) { return lauf(f, fehler); };
        if (name === 'withFailureHandler') return function (g) { return lauf(ok, g); };
        return function () {
          api(name, Array.prototype.slice.call(arguments)).then(ok || leer).catch(fehler || leer);
        };
      }
    });
  }
  window.google = { script: { run: lauf(null, null) } };
})();
