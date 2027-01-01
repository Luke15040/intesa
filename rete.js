/* Conduttore: collega il telefono che fa da pulsante. I due browser si parlano in diretta (WebRTC);
   il server pubblico di PeerJS serve solo a farli incontrare. */
(() => {
  const ABC = 'abcdefghjkmnpqrstuvwxyz23456789';
  let codice = '', peer = null, stato = 'ready', n = -1;
  const linee = new Map();                                   // collegamento -> ultimo segno di vita
  try { codice = localStorage.getItem('intesa-web') || ''; } catch {}
  if (!/^[a-z0-9]{10}$/.test(codice)) {
    codice = Array.from(crypto.getRandomValues(new Uint8Array(10)), x => ABC[x % ABC.length]).join('');
    try { localStorage.setItem('intesa-web', codice); } catch {}
  }
  const manda = c => { if (c.open) c.send({ s: stato }); };
  const conta = () => {
    for (const [c, t] of linee) if (Date.now() - t > 7000) { linee.delete(c); c.close(); }
    if (linee.size !== n) { n = linee.size; window.remoto(n); }
  };
  function apri() {
    if (peer && !peer.destroyed) return;
    peer = new Peer('intesa-' + codice, window.PEER_OPZIONI);
    peer.on('connection', c => {
      c.on('open', () => { linee.set(c, Date.now()); manda(c); conta(); });
      c.on('data', d => { linee.set(c, Date.now()); if (d && d.p === 1) window.pulsanteRemoto(); });
      c.on('close', () => { linee.delete(c); conta(); });
    });
    peer.on('disconnected', () => setTimeout(() => { if (peer && !peer.destroyed && peer.disconnected) peer.reconnect(); }, 1500));
    peer.on('error', e => {
      if (e.type === 'unavailable-id' || e.type === 'network' || e.type === 'server-error' || e.type === 'socket-error')
        setTimeout(() => { if (!peer.open) { peer.destroy(); peer = null; apri(); } }, 2500);
    });
  }
  setInterval(() => { if (peer) { for (const c of linee.keys()) manda(c); conta(); } }, 2000);
  addEventListener('pagehide', () => peer?.destroy());
  addEventListener('pageshow', e => { if (e.persisted && peer) { peer = null; linee.clear(); apri(); } });
  window.Telefono = {
    apri() { apri(); return JSON.stringify({ url: new URL('pulsante.html#' + codice, location.href).href, testo: 'Inquadra il codice con la fotocamera dell’altro telefono.' }); },
    stato(s) { if (s !== stato) { stato = s; for (const c of linee.keys()) manda(c); } }
  };
})();
