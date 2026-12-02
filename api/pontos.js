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

export default async function handler(req, res) {
  try {
    if (req.method === "GET") {
      const v = await redis(["GET", "pd:dados"]);
      res.setHeader("cache-control", "public, s-maxage=60");
      return res.status(200).json(v ? JSON.parse(v) : null);
    }
    res.setHeader("cache-control", "no-store");
    if (req.method === "PUT") {
      if (!ok(req)) return res.status(401).json({ erro: "senha" });
      const d = req.body;
      if (!d || !Array.isArray(d.pts) || !Array.isArray(d.cats)) return res.status(400).json({ erro: "dados" });
      await redis(["SET", "pd:dados", JSON.stringify(d)]);
      return res.status(200).json({ ok: true });
    }
    res.status(405).end();
  } catch (e) {
    res.setHeader("cache-control", "no-store");
    res.status(500).json({ erro: e.message });
  }
}
