#!/usr/bin/env node
/**
 * Radar Diário de Tendências & Lacunas — AlleStore (alletechstore.com.br)
 *
 * Identifica automaticamente:
 * 1. Período de vendas ativo e próximo (calendário brasileiro de e-commerce)
 * 2. Cobertura e lacunas reais do produtos.json por categoria
 * 3. Oportunidades priorizadas (mais pesquisados, mais comprados, virais e sazonais)
 *    com links prontos de busca no Mercado Livre e Amazon (já com tag=alletechstore-20)
 *
 * Saída: data/radar_tendencias.json
 */

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, "..");
const PRODUTOS_PATH = path.join(ROOT_DIR, "produtos.json");
const DATA_DIR = path.join(ROOT_DIR, "data");
const RADAR_PATH = path.join(DATA_DIR, "radar_tendencias.json");
const AMAZON_TAG = "alletechstore-20";

const CALENDARIO_SAZONAL = [
  { id: "virada_verao", nome: "Virada & Verão", inicio: [12, 26], fim: [12, 31], foco: ["Rotina & Movimento", "Conforto & Lar", "Tech & Games", "Fé & Família"] },
  { id: "semana_tech_volta_aulas", nome: "Semana Tech & Volta às Aulas", inicio: [1, 1], fim: [2, 10], foco: ["Tech & Games", "Setup & Estudos", "Fé & Família"] },
  { id: "carnaval_verao", nome: "Carnaval & Verão", inicio: [2, 11], fim: [3, 5], foco: ["Rotina & Movimento", "Autocuidado & Estilo", "Conforto & Lar"] },
  { id: "dia_consumidor", nome: "Semana do Consumidor", inicio: [3, 6], fim: [3, 20], foco: ["Tech & Games", "Conforto & Lar", "Setup & Estudos"] },
  { id: "pascoa_outono", nome: "Páscoa & Família", inicio: [3, 21], fim: [4, 20], foco: ["Fé & Família", "Conforto & Lar", "Kids & Férias"] },
  { id: "dia_maes", nome: "Dia das Mães", inicio: [4, 21], fim: [5, 15], foco: ["Autocuidado & Estilo", "Conforto & Lar", "Fé & Família"] },
  { id: "dia_namorados", nome: "Dia dos Namorados", inicio: [5, 16], fim: [6, 12], foco: ["Autocuidado & Estilo", "Tech & Games", "Rotina & Movimento"] },
  { id: "ferias_julho", nome: "Férias de Julho & Concursos", inicio: [6, 13], fim: [7, 25], foco: ["Tech & Games", "Setup & Estudos", "Kids & Férias"] },
  { id: "dia_pais", nome: "Dia dos Pais", inicio: [7, 26], fim: [8, 15], foco: ["Tech & Games", "Setup & Estudos", "Rotina & Movimento"] },
  { id: "semana_brasil", nome: "Semana do Brasil", inicio: [8, 16], fim: [9, 20], foco: ["Conforto & Lar", "Tech & Games", "Rotina & Movimento"] },
  { id: "dia_criancas", nome: "Dia das Crianças", inicio: [9, 21], fim: [10, 15], foco: ["Kids & Férias", "Tech & Games", "Fé & Família"] },
  { id: "esquenta_black_friday", nome: "Esquenta & Black Friday", inicio: [10, 16], fim: [11, 30], foco: ["Tech & Games", "Conforto & Lar", "Setup & Estudos"] },
  { id: "natal", nome: "Especial de Natal", inicio: [12, 1], fim: [12, 25], foco: ["Fé & Família", "Tech & Games", "Kids & Férias", "Autocuidado & Estilo"] }
];

const BANCO_OPORTUNIDADES = [
  // Tech & Games
  { termo: "ssd nvme 1tb kingston nv3", categoria_portal: "Tech & Games", tipo: "mais_comprado", periodos: ["semana_tech_volta_aulas", "virada_verao", "dia_consumidor", "esquenta_black_friday"], matchRegex: /ssd\s*nvme|kingston\s*nv/i },
  { termo: "gift card xbox game pass ultimate", categoria_portal: "Tech & Games", tipo: "mais_desejado", periodos: ["semana_tech_volta_aulas", "virada_verao", "dia_criancas", "natal"], matchRegex: /gift\s*card\s*xbox|game\s*pass/i },
  { termo: "gift card nintendo eshop", categoria_portal: "Tech & Games", tipo: "mais_desejado", periodos: ["semana_tech_volta_aulas", "virada_verao", "dia_criancas", "natal"], matchRegex: /gift\s*card\s*nintendo|eshop/i },
  { termo: "headset gamer hyperx cloud stinger 2", categoria_portal: "Tech & Games", tipo: "mais_pesquisado", periodos: ["semana_tech_volta_aulas", "virada_verao", "dia_pais", "esquenta_black_friday"], matchRegex: /headset\s*gamer|hyperx\s*cloud/i },
  { termo: "controle gamer hall effect 8bitdo pc switch", categoria_portal: "Tech & Games", tipo: "viral", periodos: ["semana_tech_volta_aulas", "virada_verao", "dia_criancas"], matchRegex: /8bitdo|hall\s*effect/i },
  { termo: "hub usb c 7 em 1 hdmi 4k", categoria_portal: "Setup & Estudos", tipo: "mais_comprado", periodos: ["semana_tech_volta_aulas", "virada_verao", "ferias_julho"], matchRegex: /hub\s*usb/i },
  { termo: "webcam full hd 1080p logitech c270 c920", categoria_portal: "Setup & Estudos", tipo: "mais_pesquisado", periodos: ["semana_tech_volta_aulas", "ferias_julho"], matchRegex: /webcam|logitech\s*c920/i },
  { termo: "smartwatch redmi watch 5 active", categoria_portal: "Tech & Games", tipo: "viral", periodos: ["virada_verao", "semana_tech_volta_aulas", "dia_namorados"], matchRegex: /redmi\s*watch|smartwatch/i },
  // Setup & Estudos
  { termo: "mochila impermeavel notebook executiva escolar", categoria_portal: "Setup & Estudos", tipo: "mais_pesquisado", periodos: ["semana_tech_volta_aulas", "virada_verao", "ferias_julho"], matchRegex: /mochila/i },
  { termo: "caderno inteligente grande disco reposicionavel", categoria_portal: "Setup & Estudos", tipo: "viral", periodos: ["semana_tech_volta_aulas", "virada_verao"], matchRegex: /caderno\s*inteligente/i },
  { termo: "kit marca texto stabilo boss pastel", categoria_portal: "Setup & Estudos", tipo: "mais_comprado", periodos: ["semana_tech_volta_aulas", "virada_verao"], matchRegex: /stabilo|marca\s*texto/i },
  // Fé & Família
  { termo: "liturgia diaria 2027 paulus", categoria_portal: "Fé & Família", tipo: "mais_pesquisado", periodos: ["virada_verao", "semana_tech_volta_aulas", "pascoa_outono"], matchRegex: /liturgia\s*diaria/i },
  { termo: "imagem nossa senhora aparecida resina 20cm", categoria_portal: "Fé & Família", tipo: "mais_desejado", periodos: ["virada_verao", "pascoa_outono", "dia_maes", "natal"], matchRegex: /nossa\s*senhora\s*aparecida/i },
  { termo: "jogo perfil grow tabuleiro familia", categoria_portal: "Fé & Família", tipo: "mais_comprado", periodos: ["virada_verao", "semana_tech_volta_aulas", "ferias_julho", "dia_criancas"], matchRegex: /jogo\s*perfil/i },
  // Autocuidado & Conforto
  { termo: "protetor solar corporal fps 50 neutrogena sundown", categoria_portal: "Autocuidado & Estilo", tipo: "mais_comprado", periodos: ["virada_verao", "carnaval_verao"], matchRegex: /protetor\s*solar\s*corporal|sundown|neutrogena/i },
  { termo: "umidificador de ar ultrassonico 3l silencioso", categoria_portal: "Conforto & Lar", tipo: "mais_pesquisado", periodos: ["virada_verao", "semana_tech_volta_aulas", "ferias_julho"], matchRegex: /umidificador|climatizador/i }
];

function dataBrasilia(agora = new Date()) {
  const fmt = new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Sao_Paulo",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: false
  });
  const parts = Object.fromEntries(fmt.formatToParts(agora).map((p) => [p.type, p.value]));
  return {
    iso: `${parts.year}-${parts.month}-${parts.day}T${parts.hour}:${parts.minute}:${parts.second}-03:00`,
    mes: Number(parts.month),
    dia: Number(parts.day)
  };
}

function periodoPorData(mes, dia) {
  const md = mes * 100 + dia;
  const idx = CALENDARIO_SAZONAL.findIndex((p) => {
    const ini = p.inicio[0] * 100 + p.inicio[1];
    const fim = p.fim[0] * 100 + p.fim[1];
    return md >= ini && md <= fim;
  });
  const ativoIdx = idx !== -1 ? idx : 0;
  const proxIdx = (ativoIdx + 1) % CALENDARIO_SAZONAL.length;
  return {
    ativo: CALENDARIO_SAZONAL[ativoIdx],
    proximo: CALENDARIO_SAZONAL[proxIdx]
  };
}

function urlBuscaML(termo) {
  const slug = termo.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
  return `https://lista.mercadolivre.com.br/${slug}`;
}

function urlBuscaAmazon(termo) {
  return `https://www.amazon.com.br/s?k=${encodeURIComponent(termo)}&tag=${AMAZON_TAG}`;
}

function main() {
  const agora = dataBrasilia();
  const { ativo, proximo } = periodoPorData(agora.mes, agora.dia);

  const produtos = JSON.parse(fs.readFileSync(PRODUTOS_PATH, "utf8"));
  const ativos = Array.isArray(produtos) ? produtos.filter((p) => p && (!p.status || p.status === "ativo")) : [];

  const contagem = {};
  for (const p of ativos) {
    const cat = p.categoria || "Sem categoria";
    contagem[cat] = (contagem[cat] || 0) + 1;
  }

  const categoriasMonitoradas = [
    "Tech & Games",
    "Setup & Estudos",
    "Fé & Família",
    "Conforto & Lar",
    "Rotina & Movimento",
    "Auto & Estrada",
    "Autocuidado & Estilo",
    "Kids & Férias"
  ];

  const lacunas = categoriasMonitoradas
    .map((cat) => {
      const qtd = contagem[cat] || 0;
      return {
        categoria: cat,
        itens_ativos: qtd,
        prioridade: qtd < 8 ? "alta" : (qtd < 14 ? "media" : "estavel")
      };
    })
    .sort((a, b) => a.itens_ativos - b.itens_ativos);

  const textoCatalogo = ativos
    .map((p) => `${p.id || ""} ${p.titulo || ""} ${(p.keywords || []).join(" ")}`)
    .join("\n")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");

  const oportunidades = BANCO_OPORTUNIDADES.map((op) => {
    const jaExisteNoCatalogo = op.matchRegex.test(textoCatalogo);
    const relevSazonal = op.periodos.includes(ativo.id)
      ? "ativo_agora"
      : (op.periodos.includes(proximo.id) ? "proxima_onda" : "evergreen");
    return {
      termo: op.termo,
      categoria_portal: op.categoria_portal,
      tipo: op.tipo,
      sazonalidade: relevSazonal,
      ja_existe_no_catalogo: jaExisteNoCatalogo,
      busca_ml: urlBuscaML(op.termo),
      busca_amazon_afiliado: urlBuscaAmazon(op.termo),
      status: jaExisteNoCatalogo ? "coberto" : "pendente_link_afiliado"
    };
  }).sort((a, b) => {
    if (a.ja_existe_no_catalogo !== b.ja_existe_no_catalogo) return a.ja_existe_no_catalogo ? 1 : -1;
    const peso = { ativo_agora: 0, proxima_onda: 1, evergreen: 2 };
    return peso[a.sazonalidade] - peso[b.sazonalidade];
  });

  const relatorio = {
    gerado_em: agora.iso,
    total_ativos_catalogo: ativos.length,
    periodo_ativo: { id: ativo.id, nome: ativo.nome, foco: ativo.foco },
    proximo_periodo: { id: proximo.id, nome: proximo.nome, foco: proximo.foco },
    lacunas_catalogo: lacunas,
    oportunidades
  };

  if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
  fs.writeFileSync(RADAR_PATH, JSON.stringify(relatorio, null, 2) + "\n", "utf8");

  const pendentes = oportunidades.filter((o) => !o.ja_existe_no_catalogo);
  console.log(`✅ Radar gerado em ${RADAR_PATH}`);
  console.log(`📅 Período ativo: ${ativo.nome} | Próximo: ${proximo.nome}`);
  console.log(`📊 Catálogo ativo: ${ativos.length} itens | Oportunidades novas (lacunas): ${pendentes.length}`);
}

main();
