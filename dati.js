// Dati del torneo: Firebase (condivisi dal vivo) oppure solo questo telefono.
{
const url = (window.TORNEO_DB_URL || "").replace(/\/+$/, "");
const subs = [], stat = [];
let tree = null;
const emit = () => { if (tree) for (const f of subs) f(); };
const docs = c => Object.entries(tree[c] || {}).map(([id, d]) => ({ id, data: () => d }));
const status = ok => stat.forEach(f => f(ok));

let put;
if (url) {
  const apply = (path, data, merge) => {
    const p = path.split("/").filter(Boolean);
    if (merge) { for (const [k, v] of Object.entries(data || {})) apply(path + "/" + k, v); return; }
    if (!p.length) { tree = data || {}; return; }
    tree = structuredClone(tree || {});
    let o = tree;
    for (const k of p.slice(0, -1)) o = o[k] = o[k] && typeof o[k] === "object" ? o[k] : {};
    if (data === null) delete o[p.at(-1)]; else o[p.at(-1)] = data;
  };
  const connect = () => {
    const es = new EventSource(url + "/torneo.json");
    const on = merge => e => { const m = JSON.parse(e.data); apply(m.path, m.data, merge); status(true); emit(); };
    es.addEventListener("put", on(false));
    es.addEventListener("patch", on(true));
    es.addEventListener("cancel", () => { es.close(); status(false); setTimeout(connect, 5000); });
    es.onerror = () => { status(false); if (es.readyState === 2) setTimeout(connect, 5000); };
  };
  connect();
  put = async (k, d) => {
    const r = await fetch(`${url}/torneo/${k}.json`, { method: d ? "PUT" : "DELETE", body: d ? JSON.stringify(d) : undefined, signal: AbortSignal.timeout(10000) });
    if (!r.ok) throw { code: r.status === 401 || r.status === 403 ? "denied" : "unavailable" };
  };
} else {
  const KEY = "torneo-coppie";
  const read = () => { try { tree = JSON.parse(localStorage.getItem(KEY)) || {}; } catch { tree = tree || {}; } };
  read();
  addEventListener("storage", () => { read(); emit(); });
  put = async (k, d) => {
    read();
    const [c, id] = k.split("/");
    tree = structuredClone(tree); tree[c] = tree[c] || {};
    if (d) tree[c][id] = d; else delete tree[c][id];
    localStorage.setItem(KEY, JSON.stringify(tree));
    emit();
  };
}
window.torneoDB = {
  shared: !!url,
  onStatus: f => stat.push(f),
  doc: k => ({ set: d => put(k, d), delete: () => put(k, null) }),
  collection: c => ({ onSnapshot: f => { const g = () => f({ docs: docs(c) }); subs.push(g); if (tree) g(); } }),
};
}
