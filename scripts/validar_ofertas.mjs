#!/usr/bin/env node
/**
 * Validador Automático de Anúncios e Ofertas — AlleStore
 * Uso:
 *   node scripts/validar_ofertas.mjs
 *   node scripts/validar_ofertas.mjs --check-http
 */

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, "..");
const PRODUTOS_PATH = path.join(ROOT_DIR, "produtos.json");
const IMG_DIR = path.join(ROOT_DIR, "assets", "produtos");
const CHECK_HTTP = process.argv.includes("--check-http");

const DOMINIOS_PERMITIDOS = [
  "meli.la",
  "mercadolivre.com.br",
  "www.mercadolivre.com.br",
  "produto.mercadolivre.com.br",
  "grancursosonline.com.br",
  "www.grancursosonline.com.br",
  "amzn.to",
  "link.amazon",
  "s.shopee.com.br",
  "magazineluiza.onelink.me"
];

const STATUS_VALIDOS = new Set(["ativo", "pendente", "pausado"]);
const CAMPOS_OBRIGATORIOS = ["id", "titulo", "categoria", "preco_por", "link", "imagem"];

function dominioPermitido(urlStr) {
  try {
    const parsed = new URL(urlStr);
    if (parsed.protocol !== "https:") return false;
    const host = parsed.hostname.toLowerCase();
    return DOMINIOS_PERMITIDOS.some(
      (dom) => host === dom || host.endsWith(`.${dom}`)
    );
  } catch {
    return false;
  }
}

async function testarLinkHttp(urlStr) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 10000);
  try {
    const resp = await fetch(urlStr, {
      method: "GET",
      redirect: "follow",
      signal: controller.signal,
      headers: { "User-Agent": "Mozilla/5.0 (AlleStore-Validator)" }
    });
    return { ok: resp.status >= 200 && resp.status < 400, status: resp.status };
  } catch (err) {
    return { ok: false, status: err?.name === "AbortError" ? "TIMEOUT" : "ERR_NET" };
  } finally {
    clearTimeout(timer);
  }
}

async function main() {
  console.log("\n============================================================");
  console.log("  VALIDADOR DE OFERTAS — ALLESTORE (alletechstore.com.br)");
  console.log("============================================================\n");

  if (!fs.existsSync(PRODUTOS_PATH)) {
    console.error("❌ Arquivo produtos.json não encontrado na raiz do projeto.");
    process.exit(1);
  }

  let produtos;
  try {
    produtos = JSON.parse(fs.readFileSync(PRODUTOS_PATH, "utf8"));
  } catch (err) {
    console.error(`❌ Erro de sintaxe JSON em produtos.json: ${err.message}`);
    process.exit(1);
  }

  if (!Array.isArray(produtos) || produtos.length === 0) {
    console.error("❌ produtos.json deve ser um array não vazio.");
    process.exit(1);
  }

  const arquivosEmImgProdutos = fs.existsSync(IMG_DIR)
    ? fs.readdirSync(IMG_DIR)
    : [];
  const setArquivosCaseSensitive = new Set(arquivosEmImgProdutos);
  const imagensReferenciadas = new Set();

  const idsVistos = new Map();
  const linksVistos = new Map();

  const liberados = [];
  const naoAtivos = [];
  const errosBloqueantes = [];
  const avisos = [];

  for (let i = 0; i < produtos.length; i++) {
    const p = produtos[i];
    const rotulo = p?.id || `item[${i}]`;
    const errosItem = [];

    // 1. Status
    const status = p?.status || "ativo";
    if (!STATUS_VALIDOS.has(status)) {
      errosItem.push(`status inválido ("${p.status}") — use ativo | pendente | pausado`);
    }

    // 2. Campos obrigatórios
    for (const campo of CAMPOS_OBRIGATORIOS) {
      const val = p?.[campo];
      if (typeof val !== "string" || val.trim() === "") {
        errosItem.push(`campo obrigatório vazio ou ausente: "${campo}"`);
      }
    }

    // 3. Duplicidade de ID e Link
    if (p?.id) {
      if (idsVistos.has(p.id)) {
        errosItem.push(`ID duplicado (já usado no índice ${idsVistos.get(p.id)})`);
      } else {
        idsVistos.set(p.id, i);
      }
    }

    if (p?.link) {
      if (linksVistos.has(p.link)) {
        errosItem.push(`link duplicado (já usado em "${linksVistos.get(p.link)}")`);
      } else {
        linksVistos.set(p.link, rotulo);
      }
    }

    // 4. Validação de imagem física (case-sensitive + > 0 bytes)
    if (typeof p?.imagem === "string" && p.imagem.trim() !== "") {
      const imgNorm = p.imagem.replace(/\\/g, "/");
      if (/^https?:\/\//i.test(imgNorm)) {
        avisos.push(`[${rotulo}] usa URL externa em imagem (${imgNorm}) em vez de assets/produtos/`);
      } else {
        const baseName = path.basename(imgNorm);
        const caminhoEsperado = path.join(ROOT_DIR, imgNorm);
        const dentroDeImgProdutos = imgNorm.startsWith("assets/produtos/");

        if (dentroDeImgProdutos) {
          imagensReferenciadas.add(baseName);
          if (!setArquivosCaseSensitive.has(baseName)) {
            errosItem.push(`imagem não encontrada (case-sensitive) em assets/produtos/: "${baseName}"`);
          } else {
            const stat = fs.statSync(caminhoEsperado);
            if (!stat.isFile() || stat.size === 0) {
              errosItem.push(`imagem vazia (0 bytes): "${imgNorm}"`);
            }
          }
        } else if (!fs.existsSync(caminhoEsperado)) {
          errosItem.push(`arquivo de imagem inexistente: "${imgNorm}"`);
        }
      }
    }

    // 5. Validação de link (https + domínio permitido + opcional --check-http)
    if (typeof p?.link === "string" && p.link.trim() !== "") {
      if (!p.link.startsWith("https://")) {
        errosItem.push(`link deve começar com https:// ("${p.link}")`);
      } else if (!dominioPermitido(p.link)) {
        errosItem.push(`domínio não permitido no link: "${p.link}"`);
      } else if (CHECK_HTTP && status === "ativo") {
        const resHttp = await testarLinkHttp(p.link);
        if (!resHttp.ok) {
          errosItem.push(`link retornou erro HTTP (${resHttp.status}): "${p.link}"`);
        }
      }
    }

    if (status !== "ativo") {
      naoAtivos.push({ id: rotulo, status, titulo: p?.titulo || "", erros: errosItem });
    } else if (errosItem.length > 0) {
      errosBloqueantes.push({ id: rotulo, erros: errosItem });
    } else {
      liberados.push(p);
    }
  }

  // 6. Imagens órfãs em assets/produtos/
  const orfas = arquivosEmImgProdutos.filter((arq) => !imagensReferenciadas.has(arq));
  if (orfas.length > 0) {
    for (const o of orfas) {
      avisos.push(`imagem órfã em assets/produtos/ não referenciada no produtos.json: "${o}"`);
    }
  }

  // 7. Auditoria LGPD — garante zero exposição de telefones ou wa.me/55 em texto plano
  const arquivosLgpd = [
    "index.html",
    "produtos.json",
    "anuncios.json",
    "cursos_gran.json",
    "CHECKLIST_OFERTAS.md",
    "js/app.js",
    "js/cursos_gran.js",
    "js/anuncios.js",
    "js/bot.js",
    "js/wishlist.js",
    "js/compartilhar.js"
  ];
  const regexTelefoneBr = /\b(?:\+?55\s?)?\(?\d{2}\)?\s?9\d{4}[-\s]?\d{4}\b/g;
  const regexWaStatic = /wa\.me\/55[0-9X]{8,}/gi;
  for (const rel of arquivosLgpd) {
    const abs = path.join(ROOT_DIR, rel);
    if (!fs.existsSync(abs)) continue;
    const conteudo = fs.readFileSync(abs, "utf8");
    const mTel = conteudo.match(regexTelefoneBr);
    const mWa = conteudo.match(regexWaStatic);
    if (mTel) {
      errosBloqueantes.push({ id: `LGPD:${rel}`, erros: [`telefone em texto plano detectado (${mTel.length} ocorrência(s))`] });
    }
    if (mWa) {
      errosBloqueantes.push({ id: `LGPD:${rel}`, erros: [`link estático wa.me/55... exposto no código (${mWa.length} ocorrência(s))`] });
    }
  }

  // 8. Auditoria de Intercalação Visual (evita mesma categoria ou tipo/nicho parecido lado a lado)
  const detectarNicho = (p) => {
    const txt = `${p?.titulo || ""} ${(Array.isArray(p?.keywords) ? p.keywords.join(" ") : "")}`.toLowerCase();
    if (/(bicicleta\s*el[eé]tric|triciclo|drift|patinete|moto\s*el[eé]tric|scooter)/.test(txt)) return "mobilidade_eletrica";
    if (/(perfume|col[oô]nia|eau de|bourbon|yara)/.test(txt)) return "perfume";
    if (/(micro-ondas|grill|sanduicheira|air\s*fryer|cafeteira|liquidificador)/.test(txt)) return "eletro_cozinha";
    if (/(cadeira|escrivaninha|mesa\s*estudo|estante)/.test(txt)) return "mobiliario_escritorio";
    if (/(chuteira|t[eê]nis|bota|cal[cç]ado)/.test(txt)) return "calcado";
    if (/(bermuda|top\s*academia|camiseta|legging|short)/.test(txt)) return "vestuario_treino";
    return null;
  };
  for (let i = 1; i < liberados.length; i++) {
    const ant = liberados[i - 1];
    const atu = liberados[i];
    if (ant.categoria && atu.categoria && ant.categoria === atu.categoria) {
      avisos.push(`intercalação: "${ant.id}" (#${i}) e "${atu.id}" (#${i + 1}) têm a mesma categoria (${atu.categoria}) lado a lado`);
    }
    const nAnt = detectarNicho(ant);
    const nAtu = detectarNicho(atu);
    if (nAnt && nAtu && nAnt === nAtu) {
      avisos.push(`intercalação: "${ant.id}" (#${i}) e "${atu.id}" (#${i + 1}) são do mesmo tipo/nicho (${nAtu}) lado a lado`);
    }
  }

  // Relatório final
  console.log(`📦 Total no produtos.json : ${produtos.length}`);
  console.log(`✅ Liberados p/ divulgação: ${liberados.length}`);
  console.log(`⏸️  Pendentes / Pausados  : ${naoAtivos.length}`);
  console.log(`❌ Bloqueados (ativos c/ erro): ${errosBloqueantes.length}`);
  if (CHECK_HTTP) console.log("🌐 Verificação HTTP ativa (--check-http)");

  if (liberados.length > 0) {
    console.log("\n✅ LISTA LIBERADA PARA DIVULGAÇÃO (Status / Grupos):");
    liberados.forEach((p, idx) => {
      console.log(`  ${String(idx + 1).padStart(2, " ")}. [${p.categoria}] ${p.titulo} — ${p.preco_por} (${p.link})`);
    });
  }

  if (naoAtivos.length > 0) {
    console.log("\n⏸️  ITENS NÃO ATIVOS (ocultos no portal — NÃO divulgar):");
    naoAtivos.forEach((item) => {
      const obs = item.erros.length ? ` | pendências: ${item.erros.join("; ")}` : "";
      console.log(`  - ${item.id} [${item.status}]${obs}`);
    });
  }

  if (avisos.length > 0) {
    console.log("\n⚠️  AVISOS:");
    avisos.forEach((a) => console.log(`  - ${a}`));
  }

  if (errosBloqueantes.length > 0) {
    console.error("\n🚫 PUBLICAÇÃO / DIVULGAÇÃO BLOQUEADA! Corrija os itens ativos abaixo:");
    errosBloqueantes.forEach((b) => {
      console.error(`  - ${b.id}: ${b.erros.join(" | ")}`);
    });
    console.error("");
    process.exit(1);
  }

  console.log("\n🎉 TUDO VALIDADO! Catálogo íntegro e pronto para git push e divulgação.\n");
}

main();
