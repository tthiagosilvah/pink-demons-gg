const URL_ = process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL;
const TOK = process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN;
async function redis(cmd) {
  if (!URL_ || !TOK) throw new Error("Banco não conectado: faltam KV_REST_API_URL e KV_REST_API_TOKEN (conecte o Upstash Redis ao projeto e faça o Redeploy).");
  const r = await fetch(URL_, { method: "POST", headers: { Authorization: "Bearer " + TOK, "content-type": "application/json" }, body: JSON.stringify(cmd) });
  const j = await r.json().catch(() => ({}));
  if (!r.ok || j.error) throw new Error(j.error || "Redis respondeu " + r.status);
  return j.result;
}
const ok = (req) => !!process.env.EDIT_PASSWORD && req.headers["x-edit-password"] === process.env.EDIT_PASSWORD;

/* Cada editor envia só o que mudou ("ops"). O servidor junta isso com a versão mais nova do banco,
   então duas pessoas editando ao mesmo tempo não apagam o trabalho uma da outra. */
function applyOps(d, ops) {
  const lost = [];
  for (const k of ["cats", "pts"]) {
    const o = (ops && ops[k]) || {}, at = id => d[k].find(x => x.id === id);
    if (!Array.isArray(d[k])) d[k] = [];
    if (o.del && o.del.length) d[k] = d[k].filter(x => !o.del.includes(x.id));
    for (const n of o.add || []) { const x = at(n.id); if (x) Object.assign(x, n); else d[k].push(n); }
    for (const id in o.set || {}) { const x = at(id); if (x) Object.assign(x, o.set[id]); else lost.push(id); }
    for (const id in o.unset || {}) { const x = at(id); if (x) o.unset[id].forEach(f => { delete x[f]; }); }
    if (o.order) { const i = x => { const n = o.order.indexOf(x.id); return n < 0 ? 1e6 : n; }; d[k].sort((a, b) => i(a) - i(b)); }
  }
  if (ops && ops.cfg) d.cfg = ops.cfg;
  return lost;
}

// só grava se ninguém gravou no meio do caminho; a primeira gravação do dia guarda uma cópia de segurança por 14 dias
const GRAVAR = `
if (redis.call('GET', KEYS[2]) or '0') ~= ARGV[1] then return 0 end
local velho = redis.call('GET', KEYS[1])
if velho then redis.call('SET', KEYS[3], velho, 'EX', 1209600, 'NX') end
redis.call('SET', KEYS[1], ARGV[2])
redis.call('SET', KEYS[2], ARGV[3])
return 1`;
let mem = null; // última versão lida por esta instância: evita baixar o mapa inteiro do banco sem necessidade
async function ler() {
  const rev = Number(await redis(["GET", "pd:rev"])) || 0;
  if (rev && mem && mem.rev === rev) return { rev, txt: mem.txt };
  const [txt, r2] = await redis(["MGET", "pd:dados", "pd:rev"]);
  mem = { rev: Number(r2) || 0, txt };
  return mem;
}

export default async function handler(req, res) {
  try {
    if (req.method === "GET") {
      const q = req.query || {}, novo = !!q.fresh && ok(req);
      if (q.fresh && !novo) { res.setHeader("cache-control", "no-store"); return res.status(401).json({ erro: "senha" }); }
      const { rev, txt } = await ler();
      res.setHeader("cache-control", novo ? "no-store" : "public, max-age=0, s-maxage=30");
      if (novo && rev && String(rev) === String(q.rev)) return res.status(200).json({ rev, same: true });
      return res.status(200).json(txt ? { ...JSON.parse(txt), rev } : null);
    }
    res.setHeader("cache-control", "no-store");
    if (req.method === "PUT") {
      if (!ok(req)) return res.status(401).json({ erro: "senha" });
      const b = req.body || {};
      if (!b.ops || typeof b.ops !== "object") return res.status(409).json({ erro: "esta página está desatualizada. Recarregue com Ctrl+F5 e edite de novo." });
      for (let i = 0; i < 12; i++) {
        const { rev, txt } = await ler();
        const d = txt ? JSON.parse(txt) : { cats: [], pts: [] };
        const lost = applyOps(d, b.ops); delete d.rev;
        const n = Math.max(rev + 1, Date.now()), out = JSON.stringify(d);
        const dia = new Date().toISOString().slice(0, 10);
        if (Number(await redis(["EVAL", GRAVAR, "3", "pd:dados", "pd:rev", "pd:backup:" + dia, String(rev), out, String(n)])) === 1) {
          mem = { rev: n, txt: out };
          return res.status(200).json(rev && rev === Number(b.rev) ? { ok: true, rev: n, same: true, lost } : { ok: true, rev: n, lost, data: d });
        }
        mem = null; await new Promise((r) => setTimeout(r, 30 + Math.random() * 120));
      }
      return res.status(503).json({ erro: "muita gente salvando ao mesmo tempo, vou tentar de novo" });
    }
    res.status(405).end();
  } catch (e) {
    res.setHeader("cache-control", "no-store");
    res.status(500).json({ erro: e.message });
  }
}
