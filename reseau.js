/* Relie les téléphones sans compte : chaque joueur diffuse son dernier état sur un relais MQTT public.
   Deux relais en parallèle : si l'un tombe, l'autre suffit. À remplacer plus tard par un serveur à nous. */
(() => {
  const RELAIS = window.BILLES_RELAIS || ['wss://broker.emqx.io:8084/mqtt', 'wss://broker.hivemq.com:8884/mqtt'];
  const BASE = 'billes-du-quartier/v11/', BATTEMENT = 3000, ABSENT = 15000, MAX = 8000;
  const moi = Math.random().toString(36).slice(2, 10) + Date.now().toString(36);
  const salles = new Map();
  let seq = Date.now(), clients = [];
  const envoyer = (nom, m) => { const t = JSON.stringify({ ...m, p: moi, s: ++seq }); if (t.length <= MAX) for (const c of clients) if (c.connected) c.publish(BASE + nom + '/' + moi, t, { qos: 0 }); };

  function salle(nom) {
    let echo = Date.now(); /* on reçoit aussi ses propres messages : sans écho, c'est nous qui sommes coupés */
    const relie = () => clients.some(c => c.connected) && Date.now() - echo < 9000;
    const pairs = new Map([[moi, { peer: moi, sameTab: true, isMe: true, presence: {} }]]), vus = new Map(), ecoutes = new Set();
    let ferme = false, prevu = false, sale = false;
    const prevenir = () => { if (prevu || ferme) return; prevu = true; setTimeout(() => { prevu = false; if (!ferme) for (const f of ecoutes) f({ peers: [...pairs.values()] }); }, 0); };
    const dire = (t = 'etat') => { if (!ferme) envoyer(nom, { t, v: pairs.get(moi).presence }); };
    let avant = Date.now();
    const pouls = setInterval(() => { dire(); const n = Date.now(); let ch = false;
      /* téléphone endormi : on laisse aux autres le temps de se signaler avant de les croire partis */
      if (n - avant > BATTEMENT * 2 || !relie()) for (const v of vus.values()) v.quand = n; avant = n; for (const [p, v] of vus) if (n - v.quand > ABSENT) { vus.delete(p); pairs.delete(p); ch = true; } if (ch) prevenir(); }, BATTEMENT);
    const S = {
      nom,
      recu(m) {
        if (m?.p === moi) { echo = Date.now(); return; }
        if (ferme || !m || typeof m.p !== 'string' || typeof m.s !== 'number') return;
        const v = vus.get(m.p); if (v && m.s <= v.seq) return;
        if (m.t === 'parti') { if (pairs.delete(m.p)) prevenir(); vus.set(m.p, { seq: m.s, quand: Date.now() }); return; }
        if (!m.v || typeof m.v !== 'object' || (pairs.size > 60 && !pairs.has(m.p))) return;
        vus.set(m.p, { seq: m.s, quand: Date.now() });
        const j = JSON.stringify(m.v), a = pairs.get(m.p);
        if (!a || a.j !== j) { pairs.set(m.p, { peer: m.p, sameTab: false, isMe: false, presence: m.v, j }); prevenir(); }
        if (m.t === 'bonjour') setTimeout(() => dire(), Math.random() * 200);
      },
      dire, abonner(c) { c.subscribe(BASE + nom + '/+', { qos: 0 }, () => dire('bonjour')); },
      api: {
        presence(x) { const m = pairs.get(moi); m.presence = { ...m.presence, ...JSON.parse(JSON.stringify(x)) }; if (!sale) { sale = true; setTimeout(() => { sale = false; dire(); }, 30); } prevenir(); return Promise.resolve(); },
        onPeers(f) { ecoutes.add(f); prevenir(); return () => ecoutes.delete(f); },
        leave() { if (!ferme) { envoyer(nom, { t: 'parti' }); ferme = true; clearInterval(pouls); ecoutes.clear(); salles.delete(nom); for (const c of clients) if (c.connected) c.unsubscribe(BASE + nom + '/+'); } return Promise.resolve(); },
        connected: relie
      }
    };
    salles.set(nom, S); for (const c of clients) if (c.connected) S.abonner(c);
    return S.api;
  }

  let pret = null;
  const connecter = () => pret ||= new Promise(ok => {
    if (!window.mqtt) return ok(null);
    clients = RELAIS.map((u, i) => {
      const c = window.mqtt.connect(u, { clientId: 'billes_' + moi + i, clean: true, keepalive: 10, reconnectPeriod: 3000, connectTimeout: 10000 });
      c.on('connect', () => { for (const s of salles.values()) s.abonner(c); ok(accueil); });
      c.on('message', (t, o) => { if (o.length > MAX || !t.startsWith(BASE)) return; const s = salles.get(t.slice(BASE.length).split('/')[0]); if (s) try { s.recu(JSON.parse(o.toString())); } catch {} });
      c.on('error', () => {});
      return c;
    });
    const accueil = salle('accueil');
    accueil.join = async n => salle(n);
  });
  addEventListener('pagehide', () => { for (const s of salles.values()) envoyer(s.nom, { t: 'parti' }); });
  document.addEventListener('visibilitychange', () => { if (!document.hidden) for (const s of salles.values()) s.dire('bonjour'); });
  window.reseau = { use: n => n === 'room' ? connecter() : Promise.resolve(null) };
})();
