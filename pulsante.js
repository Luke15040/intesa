/* Pulsante: si collega al conduttore e gli manda il tocco. */
const $ = i => document.getElementById(i), codice = location.hash.slice(1);
let st = '', on = false, peer = null, linea = null, visto = 0, mandato = 0, riprova = 0, blocco = null;
function show() {
  document.body.className = !on ? 'pronto' : st === 'run' || st === 'buzz' ? st : 'off';
  $('l').textContent = on ? 'Stop' : 'Pronto';
  $('m').textContent = !/^[a-z0-9]{10}$/.test(codice) ? 'Inquadra il codice sul telefono del conduttore' : on && !st ? 'Mi collego…' : '';
}
function collega() {
  clearTimeout(riprova); peer?.destroy(); st = ''; visto = Date.now(); show();
  const p = peer = new Peer(window.PEER_OPZIONI);
  const dopo = () => { if (p !== peer) return; st = ''; show(); clearTimeout(riprova); riprova = setTimeout(collega, 1500); };
  p.on('open', () => {
    const c = linea = p.connect('intesa-' + codice, { reliable: true, serialization: 'json' });
    c.on('data', d => { visto = Date.now(); if (d && typeof d.s === 'string' && d.s !== st) { st = d.s; show(); } });
    c.on('close', dopo); c.on('error', dopo);
  });
  p.on('error', dopo);
}
async function sveglio() {                                   // tiene acceso lo schermo
  try { blocco = await navigator.wakeLock.request('screen'); } catch { $('v').play().catch(() => {}); }
}
function start() {
  on = true; sveglio(); document.documentElement.requestFullscreen?.({ navigationUI: 'hide' }).catch(() => {}); collega();
  setInterval(() => { if (document.hidden) return; if (linea?.open) linea.send({ h: 1 }); if (Date.now() - visto > 9000) collega(); }, 2000);
}
function hit() {
  document.body.classList.add('giu');
  if (st !== 'run' || !linea?.open || Date.now() - mandato < 300) return;
  mandato = Date.now(); linea.send({ p: 1 }); navigator.vibrate?.(60);
}
$('b').addEventListener('pointerdown', () => { if (on) hit(); });
$('b').addEventListener('click', () => { if (!on && /^[a-z0-9]{10}$/.test(codice)) start(); });
for (const x of ['pointerup', 'pointercancel', 'pointerleave']) addEventListener(x, () => document.body.classList.remove('giu'));
addEventListener('contextmenu', e => e.preventDefault());
addEventListener('hashchange', () => location.reload());
addEventListener('keydown', e => { if (on && !e.repeat && (e.key === ' ' || e.key === 'Enter')) hit(); });
document.addEventListener('visibilitychange', () => { if (on && !document.hidden) { sveglio(); if (!linea?.open) collega(); } });
addEventListener('pagehide', () => peer?.destroy());
show();
