// Dati del torneo in un file su GitHub.
// owner:  c'è la chiave, le modifiche vengono inviate al file
// viewer: sola lettura
// local:  il file è ancora vuoto e non c'è la chiave, tutto resta su questo dispositivo
{
const C = window.TORNEO, K = { key: "torneo-chiave", base: "torneo-base", pend: "torneo-da-inviare", local: "torneo-coppie" };
const mem = {};
const load = k => { try { return JSON.parse(localStorage.getItem(k)); } catch { return mem[k] ?? null; } };
const store = (k, v) => { mem[k] = v; try { v === null ? localStorage.removeItem(k) : localStorage.setItem(k, JSON.stringify(v)); } catch {} };
const obj = x => x && typeof x === "object" && !Array.isArray(x) ? x : {};
const clean = d => ({ rev: Number(obj(d).rev) || 0, players: obj(obj(d).players), matches: obj(obj(d).matches), settings: obj(obj(d).settings) });

let key = load(K.key), base = clean(load(K.base)), pend = obj(load(K.pend)), sha = null;
let mode = key ? "owner" : "viewer", known = base.rev > 0 || !!key, sending = false, timer = 0, savedAt = null, problem = "";
const subs = [], stat = [];

const withOps = (d, ops) => {
  const t = { ...d, players: { ...d.players }, matches: { ...d.matches }, settings: { ...d.settings } };
  for (const [k, v] of Object.entries(ops)) { const [c, id] = k.split("/"); if (v === null) delete t[c][id]; else t[c][id] = v; }
  return t;
};
const tree = () => mode === "local" ? clean(load(K.local)) : mode === "owner" ? withOps(base, pend) : base;
const hhmm = d => d.getHours() + ":" + String(d.getMinutes()).padStart(2, "0");
const text = () => mode === "local" ? "Solo su questo dispositivo"
  : mode === "viewer" ? (base.rev ? "Aggiornato alle " + hhmm(new Date(base.rev)) : "Carico…")
  : Object.keys(pend).length ? (problem ? "Modifiche da inviare" : "Salvo…") : savedAt ? "Salvato alle " + hhmm(savedAt) : "Collegato";
const emit = () => { stat.forEach(f => f({ mode, text: text(), problem })); if (known) subs.forEach(f => f()); };
const take = d => { d = clean(d); if (d.rev >= base.rev) { base = d; store(K.base, base); } };

const url = `${C.api}/repos/${C.repo}/contents/${C.file}`;
const call = (u, o = {}, auth = key) => fetch(u, { cache: "no-store", signal: AbortSignal.timeout(15000), ...o,
  headers: { Accept: "application/vnd.github+json", ...(auth ? { Authorization: "Bearer " + auth } : {}) } });
const dec = b => new TextDecoder().decode(Uint8Array.from(atob(b.replace(/\s/g, "")), c => c.charCodeAt(0)));
const enc = s => { let b = ""; for (const x of new TextEncoder().encode(s)) b += String.fromCharCode(x); return btoa(b); };
const why = s => s === 401 ? "La chiave GitHub non è valida o è scaduta: inseriscila di nuovo nella sezione Nomi."
  : s === 403 || s === 404 ? "La chiave GitHub non può scrivere in questa repository: serve il permesso Contents, Read and write."
  : "GitHub non risponde: le modifiche restano qui e riprovo da solo.";

// Lettura con l'API: dato sempre fresco, ma senza chiave è limitata a 60 richieste l'ora
async function readApi(auth = key) {
  const r = await call(`${url}?ref=${C.branch}&t=${Date.now()}`, {}, auth);
  if (r.status === 404 && !auth) return clean({});
  if (!r.ok) throw r.status;
  const j = await r.json();
  return { sha: j.sha, ...clean(JSON.parse(dec(j.content))) };
}
// Lettura pubblica: senza limiti stretti, può essere in ritardo di qualche minuto
async function readRaw() {
  const r = await fetch(`${C.raw}/${C.repo}/${C.branch}/${C.file}?t=${Date.now()}`, { cache: "no-store", signal: AbortSignal.timeout(15000) });
  if (r.status === 404) return clean({});
  if (!r.ok) throw r.status;
  return clean(await r.json());
}
async function refresh(fresh) {
  if (sending) return;
  const who = key;
  try {
    let d;
    if (who) { d = await readApi(); if (key !== who || sending) return; if (d.rev >= base.rev) sha = d.sha; }
    else { try { d = fresh ? await readApi() : await readRaw(); } catch (e) { if (!fresh) throw e; d = await readRaw(); } if (key) return; }
    take(d); known = true; problem = "";
    if (!key) mode = base.rev ? "viewer" : "local";
  } catch (e) {
    if (key !== who) return;
    problem = who ? why(e) : "Non riesco a leggere i risultati: riprovo da solo.";
  }
  emit();
  if (key && Object.keys(pend).length) send();
}
async function send() {
  clearTimeout(timer);
  if (!key || sending || !Object.keys(pend).length) return;
  sending = true;
  const who = key, ops = { ...pend };
  try {
    for (let i = 0; ; i++) {
      if (!sha) { const d = await readApi(); sha = d.sha; take(d); }
      const next = withOps(base, ops);
      next.rev = Math.max(Date.now(), base.rev + 1);
      const r = await call(url, { method: "PUT", body: JSON.stringify({ message: "Aggiorna risultati", branch: C.branch, sha, content: enc(JSON.stringify(next, null, 1)) }) });
      // Il file è cambiato nel frattempo: rileggo e riapplico solo le mie modifiche
      if ((r.status === 409 || r.status === 422) && i < 4) { sha = null; await new Promise(f => setTimeout(f, 400 * (i + 1))); continue; }
      if (!r.ok) throw r.status;
      sha = (await r.json()).content.sha; take(next); break;
    }
    if (key === who) { for (const k in ops) if (pend[k] === ops[k]) delete pend[k]; store(K.pend, pend); }
    savedAt = new Date(); problem = "";
  } catch (e) { sha = null; if (key === who) problem = why(e); }
  sending = false; emit();
  if (key && Object.keys(pend).length) later(problem ? 20000 : 1500);
}
const later = ms => { clearTimeout(timer); timer = setTimeout(send, ms); };

async function put(k, d) {
  if (mode === "local") { const t = withOps(clean(load(K.local)), { [k]: d }); store(K.local, t); }
  else if (mode === "owner") { pend[k] = d; store(K.pend, pend); later(C.wait ?? 3000); }
  else throw { code: "denied" };
  emit();
}

window.torneoDB = {
  onStatus: f => { stat.push(f); f({ mode, text: text(), problem }); },
  doc: k => ({ set: d => put(k, d), delete: () => put(k, null) }),
  collection: c => ({ onSnapshot: f => { const g = () => f({ docs: Object.entries(tree()[c]).map(([id, d]) => ({ id, data: () => d })) }); subs.push(g); if (known) g(); } }),
  refresh: () => refresh(true),
  // Restituisce un messaggio d'errore, oppure "" se il collegamento è riuscito
  async connect(k) {
    let d;
    try { d = await readApi(k); } catch (e) { return typeof e === "number" ? why(e) : "Non riesco a contattare GitHub: controlla la connessione."; }
    // File ancora vuoto: carico quello che era già stato inserito qui
    if (!d.rev) { const l = clean(load(K.local)); for (const c of ["players", "matches", "settings"]) for (const id in l[c]) pend[c + "/" + id] = l[c][id]; store(K.pend, pend); }
    key = k; store(K.key, k); mode = "owner"; sha = d.sha; take(d); known = true; problem = ""; emit(); await send();
    return problem;
  },
  disconnect() { if (Object.keys(pend).length) return false; key = null; sha = null; store(K.key, null); mode = base.rev ? "viewer" : "local"; problem = ""; emit(); return true; },
};
refresh(true);
setInterval(() => { if (!document.hidden) refresh(false); }, C.poll ?? 45000);
addEventListener("online", () => refresh(false));
document.addEventListener("visibilitychange", () => document.hidden ? send() : refresh(false));
}
