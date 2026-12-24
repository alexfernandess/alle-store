/**
 * Cloudflare Worker — Ponte Segura Alle Bot -> GitHub Actions (Custo Zero)
 *
 * Variáveis secretas obrigatórias na Cloudflare (Settings -> Variables & Secrets):
 *   - PUBLISH_PIN   : mesma senha usada no Alle Bot (ex.: @Brasil2018)
 *   - GITHUB_TOKEN  : Fine-Grained PAT do GitHub (Contents: Read & Write apenas em alle-store)
 *   - GITHUB_OWNER  : alexfernandess
 *   - GITHUB_REPO   : alle-store
 */

const ORIGENS_PERMITIDAS = [
  "https://alletechstore.com.br",
  "https://www.alletechstore.com.br",
  "https://alexfernandess.github.io",
  "http://localhost:5500",
  "http://127.0.0.1:5500",
  "http://localhost:3000",
  "http://127.0.0.1:3000"
];

const DOMINIOS_AFILIADOS = [
  "meli.la",
  "mercadolivre.com.br",
  "amzn.to",
  "link.amazon",
  "s.shopee.com.br",
  "magazineluiza.onelink.me"
];

function corsHeaders(origin) {
  const allowOrigin = ORIGENS_PERMITIDAS.includes(origin) ? origin : "https://alletechstore.com.br";
  return {
    "Access-Control-Allow-Origin": allowOrigin,
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type",
    "Content-Type": "application/json; charset=utf-8"
  };
}

function linkPermitido(urlStr) {
  try {
    const u = new URL(String(urlStr || "").trim());
    if (u.protocol !== "https:") return false;
    const host = u.hostname.toLowerCase();
    return DOMINIOS_AFILIADOS.some((d) => host === d || host.endsWith(`.${d}`));
  } catch {
    return false;
  }
}

export default {
  async fetch(request, env) {
    const origin = request.headers.get("Origin") || "";
    const headers = corsHeaders(origin);

    if (request.method === "OPTIONS") {
      return new Response(null, { status: 204, headers });
    }

    if (request.method !== "POST") {
      return new Response(JSON.stringify({ ok: false, error: "Método não permitido." }), { status: 405, headers });
    }

    try {
      const body = await request.json();
      const pin = String(body.pin || "").trim();

      if (!env.PUBLISH_PIN || pin !== env.PUBLISH_PIN) {
        return new Response(JSON.stringify({ ok: false, error: "Código de acesso inválido." }), { status: 401, headers });
      }

      const oferta = body.oferta || {};
      if (!oferta.titulo || !linkPermitido(oferta.link)) {
        return new Response(JSON.stringify({ ok: false, error: "Informe um título e um link afiliado válido (https://meli.la, link.amazon, s.shopee.com.br)." }), { status: 400, headers });
      }

      const owner = env.GITHUB_OWNER || "alexfernandess";
      const repo = env.GITHUB_REPO || "alle-store";

      const ghResp = await fetch(`https://api.github.com/repos/${owner}/${repo}/dispatches`, {
        method: "POST",
        headers: {
          "Accept": "application/vnd.github+json",
          "Authorization": `Bearer ${env.GITHUB_TOKEN}`,
          "User-Agent": "AlleStore-Publish-Worker",
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          event_type: "publicar-oferta",
          client_payload: {
            titulo: String(oferta.titulo).trim(),
            link: String(oferta.link).trim(),
            preco_por: String(oferta.preco_por || "").trim(),
            preco_de: String(oferta.preco_de || "").trim(),
            desconto: String(oferta.desconto || "").trim(),
            categoria: String(oferta.categoria || "Estudos & Ferramentas").trim(),
            descricao: String(oferta.descricao || "").trim(),
            imagem_b64: typeof oferta.imagem_b64 === "string" ? oferta.imagem_b64 : ""
          }
        })
      });

      if (!ghResp.ok) {
        const detalhe = await ghResp.text();
        return new Response(JSON.stringify({ ok: false, error: `GitHub retornou ${ghResp.status}: ${detalhe.slice(0, 180)}` }), { status: 502, headers });
      }

      return new Response(JSON.stringify({
        ok: true,
        message: "Publicação enviada para o GitHub Actions! Em ~1 minuto aparecerá no portal."
      }), { status: 200, headers });
    } catch (err) {
      return new Response(JSON.stringify({ ok: false, error: err?.message || "Erro interno ao processar publicação." }), { status: 500, headers });
    }
  }
};
