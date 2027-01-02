#!/usr/bin/env node
/**
 * Publicador Automático de Ofertas — AlleStore (executado pela GitHub Action)
 * Lê o payload JSON (OFERTA_PAYLOAD_JSON ou --payload-file), salva a imagem
 * em assets/produtos/<slug>.jpg e insere o item na posição #1 de produtos.json.
 */

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, "..");
const PRODUTOS_PATH = path.join(ROOT_DIR, "produtos.json");
const IMG_DIR = path.join(ROOT_DIR, "assets", "produtos");

const DOMINIOS_PERMITIDOS = [
  "meli.la",
  "mercadolivre.com.br",
  "www.mercadolivre.com.br",
  "produto.mercadolivre.com.br",
  "amzn.to",
  "link.amazon",
  "amazon.com.br",
  "www.amazon.com.br",
  "s.shopee.com.br",
  "magazineluiza.onelink.me"
];

const CATEGORIAS_VALIDAS = new Set([
  "Tech & Games",
  "Setup & Estudos",
  "Fé & Família",
  "Conforto & Lar",
  "Rotina & Movimento",
  "Auto & Estrada",
  "Autocuidado & Estilo",
  "Kids & Férias"
]);

const MAPA_CATEGORIAS_LEGADAS = {
  "Casa & Cozinha": "Conforto & Lar",
  "Esporte & Fitness": "Rotina & Movimento",
  "Beleza": "Autocuidado & Estilo",
  "Estudos & Ferramentas": "Setup & Estudos",
  "Infantil": "Kids & Férias"
};

function slugify(str) {
  return String(str || "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 56) || `oferta-${Date.now()}`;
}

function detectarLoja(urlStr) {
  const u = String(urlStr || "").toLowerCase();
  if (u.includes("shopee")) return "shopee";
  if (u.includes("amazon") || u.includes("amzn")) return "amazon";
  if (u.includes("magalu") || u.includes("magazineluiza")) return "magalu";
  return "ml";
}

function validarLink(urlStr) {
  try {
    const parsed = new URL(String(urlStr || "").trim());
    if (parsed.protocol !== "https:") return false;
    const host = parsed.hostname.toLowerCase();
    return DOMINIOS_PERMITIDOS.some((d) => host === d || host.endsWith(`.${d}`));
  } catch {
    return false;
  }
}

function parsePreco(valor) {
  if (typeof valor === "number" && Number.isFinite(valor)) return Number(valor.toFixed(2));
  const limpo = String(valor || "").replace(/[^\d.,]/g, "").trim();
  if (!limpo) return null;
  const norm = limpo.includes(",") ? limpo.replace(/\./g, "").replace(",", ".") : limpo;
  const num = parseFloat(norm);
  return Number.isFinite(num) && num > 0 ? Number(num.toFixed(2)) : null;
}

function formatarMoeda(num) {
  if (typeof num !== "number" || !Number.isFinite(num)) return "Confira no link";
  return `R$ ${num.toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

function lerPayload() {
  const fileArgIdx = process.argv.indexOf("--payload-file");
  if (fileArgIdx !== -1 && process.argv[fileArgIdx + 1]) {
    return JSON.parse(fs.readFileSync(process.argv[fileArgIdx + 1], "utf8"));
  }
  if (process.env.OFERTA_PAYLOAD_JSON) {
    return JSON.parse(process.env.OFERTA_PAYLOAD_JSON);
  }
  throw new Error("Nenhum payload informado (OFERTA_PAYLOAD_JSON ou --payload-file).");
}

function processarItem(payload, produtosAtuais) {
  const titulo = String(payload.titulo || "").trim();
  const link = String(payload.link || "").trim();
  const descricao = String(payload.descricao || payload.opiniao || "").trim();
  const precoNum = parsePreco(payload.preco ?? payload.preco_por);
  const precoPorBruto = String(payload.preco_por || "").trim();
  const temSufixoEspecial = /(pix|cupom|partir)/i.test(precoPorBruto);
  const precoPor = temSufixoEspecial
    ? precoPorBruto
    : (precoNum !== null ? formatarMoeda(precoNum) : (precoPorBruto || "Confira no link"));
  const precoDe = String(payload.preco_de || "").trim();
  const descontoBruto = String(payload.desconto || "").trim();
  const desconto = descontoBruto
    ? (/^\d{1,2}$/.test(descontoBruto) ? `${descontoBruto}% OFF` : (descontoBruto.includes("%") && !/off/i.test(descontoBruto) ? `${descontoBruto} OFF` : descontoBruto.toUpperCase()))
    : "";
  const parcelamento = String(payload.parcelamento || "").trim();
  const categoriaBruta = String(payload.categoria || "").trim();
  const categoriaNorm = MAPA_CATEGORIAS_LEGADAS[categoriaBruta] || categoriaBruta;
  const categoria = CATEGORIAS_VALIDAS.has(categoriaNorm) ? categoriaNorm : "Conforto & Lar";

  if (!titulo || titulo.length < 3) {
    throw new Error("Título do produto ausente ou muito curto.");
  }
  if (!validarLink(link)) {
    throw new Error(`Link afiliado inválido ou domínio não permitido: ${link}`);
  }

  let id = slugify(payload.id || titulo);
  const idsExistentes = new Set(produtosAtuais.map((p) => p && p.id));
  if (idsExistentes.has(id)) {
    id = `${id}-${Date.now().toString().slice(-4)}`;
  }

  // Salva imagem se enviada em Base64 (JPEG/PNG/WEBP)
  let caminhoImagem = "assets/geral/alle-store-produtos.png";
  if (payload.imagem_b64 && typeof payload.imagem_b64 === "string") {
    const match = payload.imagem_b64.match(/^data:image\/(jpeg|jpg|png|webp);base64,(.+)$/i);
    const ext = match ? (match[1].toLowerCase() === "jpeg" ? "jpg" : match[1].toLowerCase()) : "jpg";
    const b64Limpo = match ? match[2] : payload.imagem_b64.replace(/^data:[^;]+;base64,/, "");
    const buffer = Buffer.from(b64Limpo, "base64");
    if (buffer.length > 500) {
      if (!fs.existsSync(IMG_DIR)) fs.mkdirSync(IMG_DIR, { recursive: true });
      const nomeArquivo = `${id}.${ext}`;
      fs.writeFileSync(path.join(IMG_DIR, nomeArquivo), buffer);
      caminhoImagem = `assets/produtos/${nomeArquivo}`;
    }
  } else if (payload.imagem && typeof payload.imagem === "string" && payload.imagem.trim()) {
    caminhoImagem = payload.imagem.trim();
  }

  const loja = detectarLoja(link);
  const badge = String(payload.badge || "").trim() ||
    (desconto ? `${desconto.toUpperCase()} • ACHADO VERIFICADO` : "ACHADO VERIFICADO • NOVO");

  const keywordsBase = titulo
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .split(/[^a-z0-9]+/)
    .filter((w) => w.length >= 3)
    .slice(0, 8);
  if (precoNum !== null && precoNum <= 100 && !keywordsBase.includes("ate 100")) {
    keywordsBase.push("ate 100");
  }

  const novoItem = {
    id,
    status: "ativo",
    loja,
    categoria,
    imagemCheia: false,
    badge,
    badgeCor: desconto ? "bg-red-600 text-white" : "bg-emerald-600 text-white",
    titulo,
    preco: precoNum ?? undefined,
    preco_de: precoDe,
    preco_por: precoPor,
    parcelamento: parcelamento || "Confira condições de parcelamento e frete na loja oficial",
    avaliacao: String(payload.avaliacao || "").trim(),
    link,
    imagem: caminhoImagem,
    alerta: precoDe ? `De ${precoDe} por ${precoPor}${desconto ? ` • ${desconto}` : ""}` : `${precoPor}${desconto ? ` • ${desconto}` : ""}`,
    opiniao: descricao || "Oferta verificada e publicada via Alle Bot com curadoria da AlleStore.",
    keywords: Array.from(new Set(keywordsBase))
  };

  if (novoItem.preco === undefined) delete novoItem.preco;

  const filtrados = produtosAtuais.filter((p) => p && p.link !== link);
  filtrados.unshift(novoItem);
  console.log(`✅ Oferta publicada: [${id}] ${titulo} (${precoPor}) | ${categoria}`);
  return filtrados;
}

function main() {
  const rawPayload = lerPayload();
  const itens = Array.isArray(rawPayload)
    ? rawPayload
    : (Array.isArray(rawPayload.itens) ? rawPayload.itens : [rawPayload]);

  let produtos = JSON.parse(fs.readFileSync(PRODUTOS_PATH, "utf8"));
  if (!Array.isArray(produtos)) {
    throw new Error("produtos.json não é um array válido.");
  }

  for (const item of itens) {
    produtos = processarItem(item, produtos);
  }

  fs.writeFileSync(PRODUTOS_PATH, JSON.stringify(produtos, null, 2) + "\n", "utf8");
  console.log(`📦 Total publicado neste lote: ${itens.length} | Catálogo total: ${produtos.length}`);
}

main();
