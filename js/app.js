// ================= CONFIGURAÇÃO PRINCIPAL (LGPD — ZERO TELEFONE EM TEXTO PLANO) =================
// Token ofuscado (XOR + Base64) decodificado em memória apenas no evento de clique humano.
// Para sobrescrita local sem versionar no Git, use .config.js (ignorado no .gitignore).
const ALLE_PRIV_CONFIG = window.ALLE_CONFIG || {};
const ALLE_WA_CIPHER_KEY = "AlleStore#LGPD2026";
const ALLE_WA_CIPHER_TOKEN = ALLE_PRIV_CONFIG.WHATSAPP_TOKEN || "dFlaVGpMXkVVE3x3ZQ==";
const GRUPO_VIP_URL = ALLE_PRIV_CONFIG.GRUPO_VIP_URL || "https://chat.whatsapp.com/F3Yeyaq71xZ9J8N0dSidF8";
const PIX_KEY = ALLE_PRIV_CONFIG.PIX_KEY || "contato@alletechstore.com.br";
const PIX_RECEIVER = ALLE_PRIV_CONFIG.PIX_RECEIVER || "AlleStore / Alle Tech";
const WHATSAPP_MSG_PADRAO = "Fala Alle Store! Vim pela vitrine, preciso de ajuda e não sei o que comprar!";

function decodificarContatoSeguro(token = ALLE_WA_CIPHER_TOKEN) {
    try {
        const raw = atob(String(token || "").trim());
        let out = "";
        for (let i = 0; i < raw.length; i++) {
            out += String.fromCharCode(raw.charCodeAt(i) ^ ALLE_WA_CIPHER_KEY.charCodeAt(i % ALLE_WA_CIPHER_KEY.length));
        }
        return out.replace(/\D/g, "");
    } catch {
        return "";
    }
}

function abrirContatoAlleSeguro(mensagem = WHATSAPP_MSG_PADRAO) {
    const numero = decodificarContatoSeguro();
    if (!numero || numero.length < 10) return;
    window.open(`https://wa.me/${numero}?text=${encodeURIComponent(mensagem)}`, "_blank", "noopener,noreferrer");
}

// Dicionário de identidade visual e botões por loja parceira
const LOJAS_CONFIG = {
    ml: {
        nome: "Mercado Livre",
        badgeClass: "bg-[#EAD7A1] text-slate-900 border border-[#D8C080]",
        btnClass: "bg-[#3F7F6B] hover:bg-[#346B5A] text-white"
    },
    magalu: {
        nome: "Magalu",
        badgeClass: "bg-[#4A688A] text-white",
        btnClass: "bg-[#4A688A] hover:bg-[#3E5775] text-white"
    },
    shopee: {
        nome: "Shopee",
        badgeClass: "bg-[#B06B52] text-white",
        btnClass: "bg-[#B06B52] hover:bg-[#9A5C46] text-white"
    },
    amazon: {
        nome: "Amazon",
        badgeClass: "bg-slate-800 text-[#EAD7A1] border border-[#D8B86A]/35",
        btnClass: "bg-[#D8B86A] hover:bg-[#C6A558] text-slate-900"
    }
};

// Identifica a loja do produto pela propriedade "loja" ou, por fallback, pelo domínio do link
function detectarLojaProduto(p) {
    if (p.loja && LOJAS_CONFIG[p.loja.toLowerCase()]) return p.loja.toLowerCase();
    const link = (p.link || "").toLowerCase();
    if (link.includes("magalu") || link.includes("magazinevoce") || link.includes("magazineluiza")) return "magalu";
    if (link.includes("shopee") || link.includes("shp.ee")) return "shopee";
    if (link.includes("amazon") || link.includes("amzn.to")) return "amazon";
    return "ml"; // Padrão retrocompatível para itens antigos sem campo "loja"
}

// Retorna a chave da loja junto com suas configurações visuais
function obterInfoLoja(p) {
    const chave = detectarLojaProduto(p);
    return { chave, ...LOJAS_CONFIG[chave] };
}

// Abre o WhatsApp do administrador via decodificação em runtime apenas no clique (LGPD)
function abrirZapAdmin(textoExtra = "") {
    const msg = textoExtra
        ? `Fala Alle Store! Procurei por "${textoExtra}" na vitrine, preciso de ajuda pra escolher!`
        : WHATSAPP_MSG_PADRAO;
    abrirContatoAlleSeguro(msg);
}

// Mantém compatibilidade com links legados sem expor telefone em texto plano
function gerarLinkZap() {
    return "#";
}

const WA_URL = "#";
document.querySelectorAll("[data-link-vip]").forEach(el => {
    el.href = GRUPO_VIP_URL;
});
const pixChaveEl = document.getElementById("pixChaveInput");
if (pixChaveEl && PIX_KEY) {
    pixChaveEl.value = PIX_KEY;
}
const pixReceiverEl = document.getElementById("pixReceiverLabel");
if (pixReceiverEl && PIX_RECEIVER) {
    pixReceiverEl.textContent = PIX_RECEIVER;
}
const paramsUrlPix = new URLSearchParams(window.location.search);
if (paramsUrlPix.get("pix") === "1" || paramsUrlPix.get("cafe") === "1") {
    setTimeout(() => abrirModalPix(), 250);
}

// Escapa caracteres especiais para evitar quebra de HTML ou XSS ao renderizar strings dinâmicas
function escaparHtml(str) {
    return String(str || "")
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;");
}

// Valida e sanitiza URLs para evitar protocolos inválidos (ex: javascript:) em href/src
function sanitizarUrl(url, fallback = "#") {
    const limpa = String(url || "").trim();
    if (/^(https?:\/\/|\/|\.\/|img\/|assets\/)/i.test(limpa)) {
        return limpa;
    }
    return fallback;
}

// Feedback visual temporário em botões (substitui o alert() padrão)
function mostrarFeedbackBotao(btn, textoFeedback = "Copiado! ✅", duracaoMs = 2000) {
    if (!btn) return;
    if (!btn.dataset.textoOriginal) {
        btn.dataset.textoOriginal = btn.innerHTML;
    }
    btn.innerHTML = textoFeedback;
    btn.disabled = true;
    setTimeout(() => {
        btn.innerHTML = btn.dataset.textoOriginal;
        btn.disabled = false;
    }, duracaoMs);
}

// Re-renderiza os ícones SVG da biblioteca Lucide após injeções dinâmicas no DOM
function atualizarIcones() {
    if (window.lucide && typeof window.lucide.createIcons === "function") {
        window.lucide.createIcons();
    }
}

// ================= MODO CURADOR OCULTO (?admin=1) =================
// Ativa ferramentas internas de curadoria quando a URL contém ?admin=1
const MODO_ADMIN = new URLSearchParams(window.location.search).get("admin") === "1";

// Exibe a barra superior do modo curador se ?admin=1 estiver ativo
function inicializarModoAdmin() {
    if (!MODO_ADMIN) return;
    document.getElementById("adminBar")?.classList.remove("hidden");
}

// Monta e copia para a área de transferência um post formatado para WhatsApp com feedback suave no botão
function copiarPostWhatsAppAdmin(id, btnEl = null) {
    const p = PRODUTOS.find(item => item.id === id);
    if (!p) return;
    const loja = obterInfoLoja(p);
    const linkSeguro = sanitizarUrl(p.link);
    const texto = `🔥 *ACHADO DO DIA • ALLE STORE* 🛍️\n\n*${p.titulo}*\n💰 *Condição:* ${p.alerta || "Oferta verificada"}\n\n✨ *Opinião da Curadoria:*\n_${p.opiniao}_\n\n👇 *CONFERIR NA ${loja.nome.toUpperCase()}:*\n${linkSeguro}\n\n📲 *Grupo VIP Alle Store:*\n${GRUPO_VIP_URL}`;

    navigator.clipboard.writeText(texto).then(() => {
        mostrarFeedbackBotao(btnEl, "✅ Post copiado para o Zap!");
    }).catch(() => {
        mostrarFeedbackBotao(btnEl, "⚠️ Erro ao copiar", 2000);
    });
}

// Abre o modal gerador de objeto JSON para novos produtos
function abrirGeradorJson() {
    document.getElementById("modalAdminJson")?.classList.remove("hidden");
}

// Fecha o modal gerador de JSON
function fecharGeradorJson() {
    document.getElementById("modalAdminJson")?.classList.add("hidden");
}

// Lê os campos do formulário admin, gera um objeto JSON formatado com slug e copia para o clipboard
function gerarBlocoJson(btnEl = null) {
    const titulo = document.getElementById("admTitulo").value.trim();
    const loja = document.getElementById("admLoja").value;
    const categoria = document.getElementById("admCategoria").value;
    const link = document.getElementById("admLink").value.trim();
    const imagem = document.getElementById("admImagem").value.trim();
    const alerta = document.getElementById("admAlerta").value.trim();
    const opiniao = document.getElementById("admOpiniao").value.trim();
    const saida = document.getElementById("admJsonSaida");

    if (!titulo || !link) {
        if (saida) saida.value = "⚠️ Preencha pelo menos o Título e o Link antes de gerar.";
        return;
    }

    // Gera um ID amigável (slug) sem acentos a partir do título
    const slug = titulo
        .toLowerCase()
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/(^-|-$)/g, "")
        .slice(0, 36);

    const obj = {
        id: slug || `prod-${Date.now()}`,
        loja,
        categoria,
        titulo,
        imagem: sanitizarUrl(imagem, "https://via.placeholder.com/400"),
        link: sanitizarUrl(link),
        alerta: alerta || "Oferta selecionada",
        opiniao: opiniao || "Ótimo custo-benefício selecionado pela curadoria.",
        keywords: titulo.toLowerCase().split(" ").filter(w => w.length > 3).slice(0, 5)
    };

    const jsonStr = JSON.stringify(obj, null, 2) + ",";
    if (saida) saida.value = jsonStr;

    navigator.clipboard?.writeText(jsonStr).then(() => {
        mostrarFeedbackBotao(btnEl, "✅ JSON gerado e copiado!");
    });
}

// ================= APOIE COM PIX (LGPD-SAFE • SEM CPF) =================
function abrirModalPix() {
    registrarClique("apoio", "abrir_apoie_com_pix");
    const chaveEl = document.getElementById("pixChaveInput");
    if (chaveEl) chaveEl.value = PIX_KEY;
    const recEl = document.getElementById("pixReceiverLabel");
    if (recEl) recEl.textContent = PIX_RECEIVER;
    document.getElementById("modalPix")?.classList.remove("hidden");
}

function fecharModalPix() {
    document.getElementById("modalPix")?.classList.add("hidden");
    document.getElementById("statusCopiaPix")?.classList.add("hidden");
}

async function copiarChavePix() {
    const chave = String(PIX_KEY || "").trim();
    if (!chave) return;
    registrarClique("apoio", "copiar_chave_pix");
    try {
        await navigator.clipboard.writeText(chave);
    } catch {
        const input = document.getElementById("pixChaveInput");
        if (input) {
            input.select();
            document.execCommand("copy");
        }
    }
    const statusEl = document.getElementById("statusCopiaPix");
    if (statusEl) statusEl.classList.remove("hidden");
    const btnEl = document.getElementById("btnCopiarChavePix");
    if (btnEl) mostrarFeedbackBotao(btnEl, "✅ Chave copiada!", 2200);
}

// Aliases de retrocompatibilidade
const abrirModalCafe = abrirModalPix;
const fecharModalCafe = fecharModalPix;
const copiarPixCafe = copiarChavePix;

document.getElementById("modalPix")?.addEventListener("click", (e) => {
    if (e.target.id === "modalPix") fecharModalPix();
});

// ================= CUPOM RELÂMPAGO =================
// Calcula horas, minutos e segundos restantes até uma data ISO; retorna expirado se o tempo acabou
function calcularRestante(isoExpira) {
    const diff = new Date(isoExpira).getTime() - Date.now();
    if (isNaN(diff) || diff <= 0) return { expirado: true, hh: "00", mm: "00", ss: "00" };
    const totalSeg = Math.floor(diff / 1000);
    return {
        expirado: false,
        hh: String(Math.floor(totalSeg / 3600)).padStart(2, "0"),
        mm: String(Math.floor((totalSeg % 3600) / 60)).padStart(2, "0"),
        ss: String(totalSeg % 60).padStart(2, "0")
    };
}

// Gera o HTML do bloco de oferta/preço (com ou sem cronômetro relâmpago)
function criarBlocoCupomRelampago(p) {
    const linkSeguro = sanitizarUrl(p.link);

    // Bloco de preço padrão suportando schema novo (preco_de / preco_por / parcelamento) e legado
    if (!p.expiraEm) {
        const precoPorVal = p.preco_por || (p.precoPor ? `R$ ${p.precoPor}` : "");
        if (!precoPorVal) return "";
        const precoDeVal = p.preco_de || (p.precoDe ? `R$ ${p.precoDe}${p.precoDeCentavos ? `,${p.precoDeCentavos}` : ""}` : "");
        const parcelamentoVal = p.parcelamento || p.textoCupom || "";
        return `
    <a href="${linkSeguro}" onclick="registrarClique('produto_preco', '${p.id}')" target="_blank" rel="noopener noreferrer"
       class="block rounded-xl bg-slate-50 dark:bg-[#0F172A]/85 hover:bg-emerald-50/60 dark:hover:bg-slate-800/90 border border-slate-200/80 dark:border-slate-700/70 transition px-3 py-2.5">
      ${precoDeVal ? `
        <div class="text-[11px] text-slate-400 line-through leading-none">
          De ${escaparHtml(precoDeVal)}
        </div>
      ` : ""}
      <div class="flex items-center flex-wrap gap-1.5 mt-1">
        <span class="text-base sm:text-lg font-black tracking-tight text-[#10B981] leading-tight">${escaparHtml(precoPorVal)}</span>
        ${p.desconto ? `<span class="bg-emerald-600 text-white text-[10px] font-extrabold px-2 py-0.5 rounded-md leading-none shadow-sm">${escaparHtml(p.desconto)}</span>` : ""}
      </div>
      ${parcelamentoVal ? `<p class="text-[11px] font-semibold text-slate-600 dark:text-slate-300 mt-1 leading-tight">${escaparHtml(parcelamentoVal)}</p>` : ""}
    </a>
  `;
    }

    const t = calcularRestante(p.expiraEm);
    if (t.expirado) {
        return `
      <div class="rounded-lg bg-slate-200/80 dark:bg-slate-800 px-2.5 py-1 text-[10px] font-semibold text-slate-500 dark:text-slate-400 flex items-center justify-center gap-1.5">
        <i data-lucide="clock" class="w-3 h-3 shrink-0"></i>
        <span>Oferta relâmpago encerrada</span>
      </div>
    `;
    }

    const faixaPreco = (p.precoPor && p.precoDe) ? `
    <a href="${linkSeguro}" onclick="registrarClique('produto_cupom', '${p.id}')" target="_blank" rel="noopener noreferrer"
       class="block bg-[#FFFCE8] hover:bg-[#FFF7D1] transition px-2.5 py-1.5 text-slate-900">
      <div class="text-[10px] text-slate-500 line-through leading-none">
        R$ ${escaparHtml(p.precoDe)}${p.precoDeCentavos ? `<sup class="text-[7px] ml-0.5">${escaparHtml(p.precoDeCentavos)}</sup>` : ""}
      </div>
      <div class="flex items-center flex-wrap gap-1.5 mt-0.5">
        <span class="text-lg font-extrabold tracking-tight text-slate-950 leading-none">R$ ${escaparHtml(p.precoPor)}</span>
        ${p.desconto ? `<span class="bg-emerald-600 text-white text-[9px] font-extrabold px-1.5 py-0.5 rounded-sm leading-none">${escaparHtml(p.desconto)}</span>` : ""}
        <span class="text-[10px] font-bold text-[#00A650] leading-none">${escaparHtml(p.textoCupom || "com Cupom ›")}</span>
      </div>
    </a>
  ` : "";

    return `
    <div class="ml-promo-box rounded-lg overflow-hidden border border-amber-400/50 shadow-sm" data-expira="${p.expiraEm}" data-prod-id="${p.id}">
      <div class="ml-countdown bg-gradient-to-r from-[#FFBF00] via-[#FFD700] to-[#FFE600] text-slate-950 px-2 py-1 flex items-center justify-between gap-1 whitespace-nowrap">
        <div class="flex items-center gap-1 font-black italic text-[9px] uppercase shrink-0">
          <i data-lucide="ticket" class="w-3 h-3 stroke-[2.5] shrink-0"></i>
          <span>OFERTA RELÂMPAGO</span>
        </div>
        <div class="flex items-center gap-0.5 text-[8.5px] font-semibold shrink-0">
          <span class="cd-h bg-[#FFF7CC] text-slate-950 font-bold tabular-nums text-[9.5px] px-1 py-0.5 rounded-[3px]">${t.hh}</span>:
          <span class="cd-m bg-[#FFF7CC] text-slate-950 font-bold tabular-nums text-[9.5px] px-1 py-0.5 rounded-[3px]">${t.mm}</span>:
          <span class="cd-s bg-[#FFF7CC] text-slate-950 font-bold tabular-nums text-[9.5px] px-1 py-0.5 rounded-[3px]">${t.ss}</span>
        </div>
      </div>
      ${faixaPreco}
    </div>
  `;
}

// Atualiza a cada segundo todos os cronômetros relâmpago ativos na tela
function atualizarContadores() {
    document.querySelectorAll(".ml-promo-box").forEach(box => {
        const t = calcularRestante(box.dataset.expira);
        if (t.expirado) {
            box.className = "rounded-lg bg-slate-200/80 dark:bg-slate-800 px-2.5 py-1 text-[10px] font-semibold text-slate-500 flex items-center justify-center gap-1.5";
            box.innerHTML = `<i data-lucide="clock" class="w-3 h-3 shrink-0"></i><span>Oferta relâmpago encerrada</span>`;
            atualizarIcones();
            return;
        }
        const hEl = box.querySelector(".cd-h");
        const mEl = box.querySelector(".cd-m");
        const sEl = box.querySelector(".cd-s");
        if (hEl) hEl.textContent = t.hh;
        if (mEl) mEl.textContent = t.mm;
        if (sEl && sEl.textContent !== t.ss) sEl.innerHTML = `<span class="tick-anim">${t.ss}</span>`;
    });
}
setInterval(atualizarContadores, 1000);

// ================= AGENDAMENTO AUTOMÁTICO DE CAMPANHA (VIRADA 2026 -> 2027) =================
const CAMPAIGN_SCHEDULE = {
    cutoffIso: "2027-01-01T00:00:00-03:00",
    fases: {
        virada2026: {
            id: "virada2026",
            bodyClass: "campanha-virada2026",
            topbarHtml: '☀️ <strong class="text-[#EAB308]">Especial Virada &amp; Verão</strong> • Achados verificados para começar 2027 economizando',
            card1Badge: "VIRADA & VERÃO",
            card2PillLabel: "☀️ Verão & Virada",
            card2PillCategory: "verao",
            prioritizeTechGamesStudies: false
        },
        anoNovo2027: {
            id: "anoNovo2027",
            bodyClass: "campanha-anoNovo2027",
            topbarHtml: '🚀 <strong class="text-[#EAB308]">Semana Tech 2027 no ar</strong> • Smartphones, Games, Estudos &amp; Fé com curadoria real',
            card1Badge: "SEMANA TECH",
            card2PillLabel: "🚀 Semana Tech",
            card2PillCategory: "tech",
            prioritizeTechGamesStudies: true
        }
    }
};

let campanhaAtiva = CAMPAIGN_SCHEDULE.fases.virada2026;
let viradaTimerId = null;

function obterCampanhaAtiva(agora = new Date()) {
    const params = new URLSearchParams(window.location.search);
    const preview = (params.get("preview") || "").trim();
    if (preview === "2027") {
        return CAMPAIGN_SCHEDULE.fases.anoNovo2027;
    }
    if (preview === "2026") {
        return CAMPAIGN_SCHEDULE.fases.virada2026;
    }
    const cutoffMs = new Date(CAMPAIGN_SCHEDULE.cutoffIso).getTime();
    if (!isNaN(cutoffMs) && agora.getTime() >= cutoffMs) {
        return CAMPAIGN_SCHEDULE.fases.anoNovo2027;
    }
    return CAMPAIGN_SCHEDULE.fases.virada2026;
}

function aplicarCampanhaAtiva(agora = new Date()) {
    campanhaAtiva = obterCampanhaAtiva(agora);

    document.body.classList.remove("campanha-virada2026", "campanha-anoNovo2027", "tema-natal");
    document.body.classList.add(campanhaAtiva.bodyClass);

    const topbarText = document.getElementById("campaignTopbarText");
    if (topbarText) {
        topbarText.innerHTML = campanhaAtiva.topbarHtml;
    }

    const card1Badge = document.getElementById("bentoCard1Badge");
    if (card1Badge) {
        card1Badge.textContent = campanhaAtiva.card1Badge;
    }

    const card2Pill = document.getElementById("bentoCard2CampaignPill");
    if (card2Pill) {
        card2Pill.textContent = campanhaAtiva.card2PillLabel;
    }

    if (Array.isArray(PRODUTOS) && PRODUTOS.length > 0) {
        renderizarPraVoceNaCarga(PRODUTOS);
    }
}

function agendarViradaAutomatica() {
    if (viradaTimerId) clearTimeout(viradaTimerId);
    const preview = (new URLSearchParams(window.location.search).get("preview") || "").trim();
    if (preview === "2027" || preview === "2026") return;

    const cutoffMs = new Date(CAMPAIGN_SCHEDULE.cutoffIso).getTime();
    const restanteMs = cutoffMs - Date.now();
    if (!isNaN(restanteMs) && restanteMs > 0 && restanteMs <= 2147483000) {
        viradaTimerId = setTimeout(() => {
            aplicarCampanhaAtiva(new Date());
        }, restanteMs + 250);
    }
}

function acionarPilulaCampanha() {
    const catAlvo = campanhaAtiva?.card2PillCategory || "todos";
    filtrarCategoria(catAlvo);
    rolarParaVitrine();
}

// ================= FILTROS INTELIGENTES DE CATEGORIAS VIRTUAIS =================
const REGEX_TECH_GAMES = /\b(iphone|samsung|galaxy|smartphone|celular|smart\s*tv|tv\s*\d+|4k|qled|ps5|playstation|dualsense|gta|gift\s*card|console|gamer|games|controle|notebook|vivobook|lenovo|tablet|fone|jbl|alexa|echo\s*dot|camera|wifi|wi-fi|drone|carregador|usb-c|usb|filtro\s*de\s*linha|regua\s*de\s*energia|mouse\s*pad|deskpad|monitor|powerbank)\b/i;
const REGEX_FE_CRISTA = /\b(jesus|cristo|biblia|catolic\w*|terco|nossa\s*senhora|santo|santa|salmo|oracao|fe|crucifixo|sagrada\s*familia|evangelho|devocional|quadro\s*decorativo\s*jesus)\b/i;
const REGEX_FAMILIA_LAR = /\b(familia|mesa\s*posta|queijeira|cantinho\s*cafe|potes?\s*hermeticos?|manta\s*sofa|cobre\s*leito|porta\s*condimentos)\b/i;
const REGEX_VERAO_VIRADA = /\b(ventilador|caixa\s*termica|cooler|toalha\s*gelada|protetor\s*solar|chinelo|slide|bermudas?|dry\s*fit|top\s*academia|perfume|gloss|sandalia|blusas|conjunto\s*ribana|bike|bicicleta|scooter|tenis|creatina|air\s*fryer|grill)\b/i;

function textoProdutoNormalizado(p) {
    return normalizarTextoBusca([
        p.id,
        p.categoria,
        p.titulo,
        p.opiniao,
        Array.isArray(p.keywords) ? p.keywords.join(" ") : ""
    ].join(" "));
}

function produtoPertenceCategoria(p, cat) {
    if (cat === "todos") return true;
    if (p.categoria === cat) return true;
    const aliasesLegados = {
        "Conforto & Lar": ["Casa & Cozinha", "casa"],
        "Rotina & Movimento": ["Esporte & Fitness", "esporte"],
        "Autocuidado & Estilo": ["Beleza"],
        "Kids & Férias": ["Infantil"],
        "Setup & Estudos": ["Estudos & Ferramentas", "setup"]
    };
    if (aliasesLegados[cat] && aliasesLegados[cat].includes(p.categoria)) return true;
    const texto = textoProdutoNormalizado(p);
    if (cat === "tech" || cat === "Tech & Games") {
        return p.categoria === "Tech & Games" || REGEX_TECH_GAMES.test(texto);
    }
    if (cat === "fe" || cat === "Fé & Família") {
        return p.categoria === "Fé & Família" || REGEX_FE_CRISTA.test(texto) || REGEX_FAMILIA_LAR.test(texto);
    }
    if (cat === "verao") {
        return REGEX_VERAO_VIRADA.test(texto);
    }
    return false;
}

function mapearCategoriaUrl(catParam) {
    const norm = normalizarTextoBusca(catParam);
    if (!norm) return null;
    if (norm === "tech" || norm === "tech-games" || norm === "games") return "tech";
    if (norm === "fe" || norm === "fe-familia" || norm === "familia") return "fe";
    if (norm === "verao" || norm === "virada") return "verao";
    if (norm === "lar" || norm === "conforto" || norm === "conforto-lar" || norm === "casa" || norm === "casa-cozinha") return "Conforto & Lar";
    if (norm === "rotina" || norm === "movimento" || norm === "rotina-movimento" || norm === "esporte" || norm === "fitness") return "Rotina & Movimento";
    if (norm === "auto" || norm === "estrada" || norm === "auto-estrada" || norm === "pneus" || norm === "veiculos") return "Auto & Estrada";
    if (norm === "estilo" || norm === "autocuidado" || norm === "autocuidado-estilo" || norm === "beleza") return "Autocuidado & Estilo";
    if (norm === "kids" || norm === "ferias" || norm === "kids-ferias" || norm === "infantil") return "Kids & Férias";
    if (norm === "setup" || norm === "estudos" || norm === "setup-estudos" || norm === "ferramentas") return "Setup & Estudos";
    return catParam;
}

// ================= VITRINE SPA & FILTROS =================
// Estado global do catálogo e dos filtros ativos
let PRODUTOS = [];
let categoriaAtual = "todos";
let lojaAtual = "todas";
let termoBusca = "";
let filtroAte100 = false;

// Extrai o preço numérico (em R$) do produto para o filtro "Presentes até R$ 100"
function extrairPrecoNumerico(p) {
    if (typeof p.preco === "number" && !isNaN(p.preco)) return p.preco;
    if (p.precoPor) {
        const v = parseFloat(String(p.precoPor).replace(/\./g, "").replace(",", "."));
        if (!isNaN(v)) return v;
    }
    const texto = String(p.alerta || "");
    // Prioriza o valor logo após "por R$" (ex: "De R$ 235,17 por R$ 95,99")
    const matchPor = texto.match(/por\s+R\$\s*([\d.]+(?:,\d{1,2})?)/i);
    if (matchPor) {
        const v = parseFloat(matchPor[1].replace(/\./g, "").replace(",", "."));
        if (!isNaN(v)) return v;
    }
    // Remove trechos de parcelamento ("12x de R$ 8,06") antes de capturar o preço principal
    const semParcela = texto.replace(/\d+x\s*(?:de\s*)?R\$\s*[\d.]+(?:,\d{1,2})?/gi, "");
    const matchGeral = semParcela.match(/R\$\s*([\d.]+(?:,\d{1,2})?)/i);
    if (matchGeral) {
        const v = parseFloat(matchGeral[1].replace(/\./g, "").replace(",", "."));
        if (!isNaN(v)) return v;
    }
    return null;
}

// Rola suavemente até a seção da vitrine (apenas quando o Bento Grid está visível)
function rolarParaVitrine() {
    requestAnimationFrame(() => {
        const vitrineEl = document.getElementById("vitrine");
        if (vitrineEl) {
            vitrineEl.scrollIntoView({ behavior: "smooth", block: "start" });
            return;
        }
        window.scrollTo({ top: 0, behavior: "smooth" });
    });
}

// Alterna visibilidade dos botões "×" dentro dos campos de busca
function atualizarBotoesLimparBusca() {
    const temTexto = Boolean(termoBusca && termoBusca.length > 0);
    ["clearSearchDesktop", "clearSearchMobile"].forEach(id => {
        document.getElementById(id)?.classList.toggle("hidden", !temTexto);
    });
}

// Limpa apenas o termo digitado na busca e reexibe o Bento Grid se não houver outro filtro ativo
function limparBusca() {
    termoBusca = "";
    ["searchDesktop", "searchMobile"].forEach(id => {
        const el = document.getElementById(id);
        if (el) el.value = "";
    });
    atualizarBotoesLimparBusca();
    renderizarVitrine();
}

// Suporte passivo ao clique na lupa ou Enter (sem reload; recolhe teclado virtual no mobile)
function executarBuscaPassiva(e) {
    if (e && typeof e.preventDefault === "function") e.preventDefault();
    clearTimeout(debounceBuscaTimer);
    const active = document.activeElement;
    if (active && (active.id === "searchDesktop" || active.id === "searchMobile")) {
        termoBusca = active.value.trim();
        active.blur();
    } else {
        const desktopEl = document.getElementById("searchDesktop");
        const mobileEl = document.getElementById("searchMobile");
        if (desktopEl && desktopEl.value.trim()) termoBusca = desktopEl.value.trim();
        else if (mobileEl && mobileEl.value.trim()) termoBusca = mobileEl.value.trim();
        desktopEl?.blur();
        mobileEl?.blur();
    }
    atualizarBotoesLimparBusca();
    renderizarVitrine();
}

// Alterna o filtro de presentes até R$ 100,00
function alternarFiltroAte100() {
    filtroAte100 = !filtroAte100;
    registrarClique("filtro_preco", filtroAte100 ? "ate_100_on" : "ate_100_off");
    atualizarBotoesFiltro();
    renderizarVitrine();
    if (filtroAte100) rolarParaVitrine();
}

// Ativa o filtro de presentes até R$ 100,00 em todas as categorias e rola até a vitrine
function ativarFiltroAte100() {
    categoriaAtual = "todos";
    filtroAte100 = true;
    registrarClique("filtro_preco", "cta_ate_100");
    atualizarBotoesFiltro();
    renderizarVitrine();
    rolarParaVitrine();
}

// Compartilha qualquer produto diretamente no WhatsApp (usado na Home e na Vitrine)
function compartilharProdutoWhatsApp(produtoId) {
    const p = PRODUTOS.find(item => item && item.id === produtoId);
    if (!p) return;
    const linkSeguro = sanitizarUrl(p.link);
    const precoShare = p.preco_por || (p.precoPor ? `R$ ${p.precoPor}` : "");
    const texto = `${linkSeguro}\n\n🔥 Olha esse achado na AlleStore:\n*${p.titulo}*${precoShare ? `\n💰 ${precoShare}` : ""}\n\n👉 Mais achados verificados: https://alletechstore.com.br`;
    registrarClique("produto_compartilhar_wa", p.id);
    window.open(`https://wa.me/?text=${encodeURIComponent(texto)}`, "_blank", "noopener,noreferrer");
}

// Limpa categoria, loja, faixa de preço e busca textual, sincronizando inputs e voltando ao topo da Home
function resetarFiltros() {
    produtoDestaqueId = null;
    categoriaAtual = "todos";
    lojaAtual = "todas";
    termoBusca = "";
    filtroAte100 = false;
    ["searchDesktop", "searchMobile"].forEach(id => {
        const el = document.getElementById(id);
        if (el) el.value = "";
    });
    ["storeSelectDesktop", "storeSelectMobile"].forEach(id => {
        const el = document.getElementById(id);
        if (el) el.value = "todas";
    });
    try {
        const url = new URL(window.location.href);
        let mudou = false;
        if (url.searchParams.has("produto")) {
            url.searchParams.delete("produto");
            mudou = true;
        }
        if (url.searchParams.has("cat")) {
            url.searchParams.delete("cat");
            mudou = true;
        }
        if (mudou) {
            window.history.replaceState({}, "", url.pathname + url.search + url.hash);
        }
    } catch { }
    atualizarBotoesLimparBusca();
    atualizarBotoesFiltro();
    renderizarVitrine();
    window.scrollTo({ top: 0, behavior: "smooth" });
}

// Normaliza texto removendo acentos e espaços extras para busca mais tolerante
function normalizarTextoBusca(str) {
    return String(str || "")
        .toLowerCase()
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .trim();
}

let produtoDestaqueId = null;

// Abre a vitrine já filtrada pela categoria do item clicado, fixando o item selecionado em 1º lugar
function abrirProdutoNaVitrine(produtoId, categoria) {
    produtoDestaqueId = produtoId || null;
    categoriaAtual = categoria || "todos";
    filtroAte100 = false;
    lojaAtual = "todas";
    termoBusca = "";
    ["searchDesktop", "searchMobile"].forEach(id => {
        const el = document.getElementById(id);
        if (el) el.value = "";
    });
    ["storeSelectDesktop", "storeSelectMobile"].forEach(id => {
        const el = document.getElementById(id);
        if (el) el.value = "todas";
    });
    if (typeof atualizarBotaoLimparBusca === "function") {
        atualizarBotaoLimparBusca();
    }
    registrarClique("bento_abrir_vitrine", produtoId || categoriaAtual);
    atualizarBotoesFiltro();
    renderizarVitrine();
    rolarParaVitrine();
}

// Filtra a vitrine por categoria, registra evento no GA4 e rola até o catálogo
function filtrarCategoria(cat) {
    produtoDestaqueId = null;
    categoriaAtual = cat;
    if (cat === "todos") {
        filtroAte100 = false;
        lojaAtual = "todas";
        ["storeSelectDesktop", "storeSelectMobile"].forEach(id => {
            const el = document.getElementById(id);
            if (el) el.value = "todas";
        });
    } else if (filtroAte100) {
        const temNoPreco = PRODUTOS.some(p => {
            const pr = extrairPrecoNumerico(p);
            return produtoPertenceCategoria(p, cat) && pr !== null && pr <= 100;
        });
        if (!temNoPreco) filtroAte100 = false;
    }
    registrarClique("categoria", cat);
    atualizarBotoesFiltro();
    renderizarVitrine();
    if (cat === "todos") {
        window.scrollTo({ top: 0, behavior: "smooth" });
    } else {
        rolarParaVitrine();
    }
}

// Filtra a vitrine por loja parceira, sincroniza os seletores e rola até o catálogo
function filtrarLoja(loja) {
    lojaAtual = loja;
    registrarClique("loja", loja);
    ["storeSelectDesktop", "storeSelectMobile"].forEach(id => {
        const el = document.getElementById(id);
        if (el) el.value = loja;
    });
    atualizarBotoesFiltro();
    renderizarVitrine();
    rolarParaVitrine();
}

// Atualiza o destaque visual das abas de categoria e das pílulas de loja
function atualizarBotoesFiltro() {
    document.querySelectorAll(".cat-btn").forEach(btn => {
        const ativo = btn.dataset.cat === categoriaAtual;
        btn.className = `cat-btn shrink-0 px-3 py-1 rounded-lg text-xs font-bold transition ${ativo
            ? "bg-brand-yellow text-slate-950 shadow-sm"
            : "text-slate-700 dark:text-slate-300 hover:bg-slate-300/60 dark:hover:bg-slate-800"
            }`;
    });

    document.querySelectorAll(".store-pill").forEach(pill => {
        const ativo = pill.dataset.store === lojaAtual;
        pill.className = `store-pill px-3 py-1.5 rounded-xl text-xs font-bold transition shrink-0 ${ativo
            ? "bg-slate-900 dark:bg-brand-yellow text-white dark:text-slate-950 shadow"
            : "bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700 hover:border-brand-yellow"
            }`;
    });

    document.querySelectorAll(".price-filter-btn").forEach(btn => {
        btn.className = `price-filter-btn shrink-0 px-3 py-1 rounded-lg font-bold transition border ${filtroAte100
            ? "bg-red-600 text-white border-red-600 shadow-sm"
            : "border-red-500/30 bg-red-600/10 text-red-700 dark:text-red-300 hover:bg-red-600/20"
            }`;
    });

    document.querySelectorAll(".price-filter-pill").forEach(pill => {
        pill.className = `price-filter-pill px-3 py-1.5 rounded-xl font-extrabold transition shrink-0 border ${filtroAte100
            ? "bg-red-600 text-white border-red-600 shadow"
            : "bg-red-600/10 text-red-700 dark:text-red-300 border-red-500/30 hover:bg-red-600/20"
            }`;
    });
}

// Extrai rótulo curto de desconto ou preço para badges compactos estilo Amazon
function extrairBadgeDescontoAmazon(p) {
    if (p.desconto) return String(p.desconto).split("•")[0].trim();
    const fonte = `${p.badge || ""} ${p.alerta || ""}`;
    const mOff = fonte.match(/(\d{1,2}%\s*OFF)/i);
    if (mOff) return mOff[1].toUpperCase();
    const preco = extrairPrecoNumerico(p);
    if (preco !== null) return `R$ ${preco.toFixed(2).replace(".", ",")}`;
    return "Oferta";
}

// Seleção dinâmica de 4 produtos para o card "Pra você" — muda SOMENTE ao recarregar a página
const PRA_VOCE_STORAGE_KEY = "alle_pravoce_ultimos_ids";

function embaralharLista(lista) {
    const copia = [...lista];
    for (let i = copia.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [copia[i], copia[j]] = [copia[j], copia[i]];
    }
    return copia;
}

// Detecta a cor predominante do produto (por campo cor, título ou família visual) para evitar repetições lado a lado ou um embaixo do outro
function detectarCorPredominante(p) {
    if (!p) return "neutro";
    if (p.cor) return normalizarTextoBusca(p.cor);
    const txt = normalizarTextoBusca(`${p.titulo || ""} ${p.id || ""}`);
    if (/\b(branc[oa]|polar|off[\s-]?white|white|trionda|queijeira|camera\s*dupla|lixeira|filtro\s*de\s*linha|regua\s*de\s*energia|smart\s*tank|ps5|dualsense)\b/.test(txt)) return "branco";
    if (/\b(pret[oa]|black|grafite|cinza\s*escuro|carbon|bicicleta\s*eletrica|scooter\s*eletrica|bike\s*spinning|air\s*fryer|grill|webcam|c920|roku|fire\s*tv|echo\s*dot|power\s*bank\s*i2go|smart\s*tv|mouse\s*pad|deskpad|parafusadeira|cadeira\s*de\s*escritorio|escrivaninha|kindle)\b/.test(txt)) return "preto";
    if (/\b(prata|pratead[oa]|inox|cinza|silver|grey|gray|vivobook|lenovo|micro-?ondas|porta\s*condimentos)\b/.test(txt)) return "prata";
    if (/\b(rosa|rose|pink|yara|gloss|fran)\b/.test(txt)) return "rosa";
    if (/\b(azul|turquesa|blue|sky|termolar|kingston\s*nv3)\b/.test(txt)) return "azul";
    if (/\b(verde|green|esmeralda|xbox)\b/.test(txt)) return "verde";
    if (/\b(vermelh[oa]|red|carmim|nintendo|mario|uno)\b/.test(txt)) return "vermelho";
    if (/\b(marrom|caramelo|couro|bege|dourad[oa]|amarel[oa]|imitacao\s*de\s*cristo|asad|azzaro|manta\s*sofa)\b/.test(txt)) return "quente";
    return "outro";
}

// Reordena 4 itens no Bento Grid 2x2 [0,1 / 2,3] garantindo que mesma categoria ou mesma cor fiquem em X (diagonal) e nunca lado a lado
function ordenarGrid2x2EmX(itens) {
    if (!Array.isArray(itens) || itens.length < 4) return itens || [];
    const [p0, a, b, c] = itens;
    const permutacoes = [
        [p0, a, b, c],
        [p0, a, c, b],
        [p0, b, a, c],
        [p0, b, c, a],
        [p0, c, a, b],
        [p0, c, b, a]
    ];
    // Pares adjacentes (horizontal: 0-1, 2-3 | vertical: 0-2, 1-3)
    const arestasAdjacentes = [[0, 1], [2, 3], [0, 2], [1, 3]];
    const pontuar = (arr) => {
        let penalidade = 0;
        for (const [i, j] of arestasAdjacentes) {
            if (arr[i].categoria && arr[i].categoria === arr[j].categoria) penalidade += 10;
            const corI = detectarCorPredominante(arr[i]);
            const corJ = detectarCorPredominante(arr[j]);
            if (corI !== "outro" && corI === corJ) penalidade += 10;
        }
        return penalidade;
    };
    let melhor = permutacoes[0];
    let menorPenalidade = pontuar(melhor);
    for (let k = 1; k < permutacoes.length; k++) {
        const score = pontuar(permutacoes[k]);
        if (score < menorPenalidade) {
            menorPenalidade = score;
            melhor = permutacoes[k];
            if (menorPenalidade === 0) break;
        }
    }
    return melhor;
}

function selecionarProdutosPraVoceNaCarga(produtos) {
    if (!Array.isArray(produtos) || produtos.length === 0) return [];
    // Prioriza apenas itens com preço numérico real para sempre exibir preço no card "Pra você"
    const comPreco = produtos.filter(p => extrairPrecoNumerico(p) !== null);
    const base = comPreco.length >= 4 ? comPreco : produtos;

    // Na campanha anoNovo2027 (Semana Tech), prioriza Tech/Smartphones, Games/Gift Cards e Setup & Estudos
    if (campanhaAtiva && campanhaAtiva.prioritizeTechGamesStudies) {
        const techGames = base.filter(p => produtoPertenceCategoria(p, "tech"));
        const estudos = base.filter(p => (p.categoria === "Setup & Estudos" || p.categoria === "Estudos & Ferramentas") && !techGames.some(t => t.id === p.id));
        const poolPrioritario = [...techGames, ...estudos];
        if (poolPrioritario.length >= 4) {
            const smartphones = embaralharLista(techGames.filter(p => /\b(iphone|samsung|galaxy|smartphone)\b/i.test(textoProdutoNormalizado(p))));
            const games = embaralharLista(techGames.filter(p => /\b(ps5|playstation|dualsense|gta|gift\s*card|console)\b/i.test(textoProdutoNormalizado(p))));
            const notebooksEstudos = embaralharLista(poolPrioritario.filter(p => /\b(notebook|tablet|pomodoro|fichario|cadeira|escrivaninha|fone|tv)\b/i.test(textoProdutoNormalizado(p))));
            const escolhidos = [];
            const adicionarUnico = (lista) => {
                for (const item of lista) {
                    if (item && !escolhidos.some(e => e.id === item.id)) {
                        escolhidos.push(item);
                        return;
                    }
                }
            };
            adicionarUnico(smartphones);
            adicionarUnico(games);
            adicionarUnico(notebooksEstudos);
            for (const item of embaralharLista(poolPrioritario)) {
                if (escolhidos.length >= 4) break;
                if (!escolhidos.some(e => e.id === item.id)) escolhidos.push(item);
            }
            return ordenarGrid2x2EmX(escolhidos.slice(0, 4));
        }
    }

    // Fixa sempre a publicação mais recente (1º item do catálogo) na posição P1 (top-left)
    const maisRecente = base[0];
    const restante = base.slice(1);

    let ultimosIds = [];
    try {
        const salvo = sessionStorage.getItem(PRA_VOCE_STORAGE_KEY);
        if (salvo) {
            const parsed = JSON.parse(salvo);
            if (Array.isArray(parsed)) ultimosIds = parsed;
        }
    } catch (_) {
        ultimosIds = [];
    }

    const ultimosSet = new Set(ultimosIds);
    const candidatos = [
        ...embaralharLista(restante.filter(p => !ultimosSet.has(p.id))),
        ...embaralharLista(restante.filter(p => ultimosSet.has(p.id)))
    ];

    // Prefere diversidade de categorias e cores antes de completar os 3 itens extras
    const outros3 = [];
    const catsUsadas = new Set(maisRecente ? [maisRecente.categoria] : []);
    const coresUsadas = new Set(maisRecente ? [detectarCorPredominante(maisRecente)] : []);

    for (const item of candidatos) {
        if (outros3.length >= 3) break;
        const cor = detectarCorPredominante(item);
        if (!catsUsadas.has(item.categoria) && (cor === "outro" || !coresUsadas.has(cor))) {
            outros3.push(item);
            catsUsadas.add(item.categoria);
            if (cor !== "outro") coresUsadas.add(cor);
        }
    }
    for (const item of candidatos) {
        if (outros3.length >= 3) break;
        if (!outros3.some(o => o.id === item.id)) {
            outros3.push(item);
        }
    }

    const selecionados = ordenarGrid2x2EmX(maisRecente ? [maisRecente, ...outros3] : outros3);

    try {
        sessionStorage.setItem(PRA_VOCE_STORAGE_KEY, JSON.stringify(outros3.map(p => p.id)));
    } catch (_) {
        // Ignora indisponibilidade de sessionStorage
    }
    return selecionados;
}

function obterInfoLojaCurta(p) {
    const loja = typeof detectarLojaProduto === "function" ? detectarLojaProduto(p) : (p.loja || "ml");
    if (loja === "ml") return { badge: "ML", cta: "Ver no ML ↗", cor: "bg-amber-400/20 text-amber-900 border-amber-400/50" };
    if (loja === "amazon") return { badge: "Amazon", cta: "Ver na Amazon ↗", cor: "bg-slate-200 text-slate-900 border-slate-300" };
    if (loja === "magalu") return { badge: "Magalu", cta: "Ver na Magalu ↗", cor: "bg-sky-500/15 text-sky-900 border-sky-400/40" };
    if (loja === "shopee") return { badge: "Shopee", cta: "Ver na Shopee ↗", cor: "bg-orange-500/15 text-orange-900 border-orange-400/40" };
    return { badge: "Oficial", cta: "Ver na loja ↗", cor: "bg-emerald-500/15 text-emerald-900 border-emerald-400/40" };
}

function renderizarPraVoceNaCarga(produtos) {
    const grid2x2 = document.getElementById("bentoGrid2x2");
    if (!grid2x2) return;

    const selecionados = selecionarProdutosPraVoceNaCarga(produtos);
    if (selecionados.length === 0) return;

    grid2x2.innerHTML = selecionados.map(p => {
        const imgSegura = sanitizarUrl(p.imagem, "https://via.placeholder.com/200");
        const badgeOff = extrairBadgeDescontoAmazon(p);
        const temPercentual = /%/.test(badgeOff);
        const precoNum = extrairPrecoNumerico(p);
        const precoCurto = precoNum !== null
            ? `R$ ${precoNum.toFixed(2).replace(".", ",")}`
            : (p.preco_por || "Ver preço");

        return `
      <div role="button" tabindex="0" title="${escaparHtml(p.titulo)}"
         onclick="abrirProdutoNaVitrine('${p.id}', '${escaparHtml(p.categoria || "todos")}')"
         onkeydown="if(event.key==='Enter'||event.key===' '){event.preventDefault();abrirProdutoNaVitrine('${p.id}', '${escaparHtml(p.categoria || "todos")}');}"
         class="group w-full rounded-xl bg-white border border-slate-200/80 p-1.5 flex flex-col justify-between gap-1 hover:border-amber-400 hover:shadow-md transition cursor-pointer text-left shadow-sm min-w-0">
        <div class="relative w-full h-24 bg-white rounded-lg p-1 flex items-center justify-center overflow-hidden">
          ${temPercentual ? `<span class="badge-off-bento absolute bottom-1 left-1 z-10 text-[9px] font-black uppercase px-1.5 py-0.5 rounded bg-[#CC0C39] text-white leading-none shadow-sm">${escaparHtml(badgeOff)}</span>` : ""}
          <img src="${imgSegura}" alt="${escaparHtml(p.titulo)}" loading="lazy" style="image-rendering: auto;" class="max-w-full max-h-20 w-auto h-auto object-contain group-hover:scale-105 transition duration-200" />
        </div>
        <div class="px-0.5">
          <span class="text-[10.5px] font-semibold leading-tight line-clamp-1 overflow-hidden text-slate-800">${escaparHtml(p.titulo)}</span>
          <span class="block text-xs font-black text-slate-900 leading-tight mt-0.5">${escaparHtml(precoCurto)}</span>
        </div>
      </div>
    `;
    }).join("");
}

function rolarTopOfertas(direcao) {
    const strip = document.getElementById("bentoTopOfertasStrip");
    if (!strip) return;
    strip.scrollBy({ left: direcao * 340, behavior: "smooth" });
}

// Renderiza o card "Pra você" (atualiza apenas no reload) e a faixa horizontal de Top Achados
function renderizarBentoGrid() {
    if (PRODUTOS.length > 0) {
        renderizarPraVoceNaCarga(PRODUTOS);
    }

    // Mini-cards dinâmicos na faixa horizontal "Continue explorando • Top Ofertas" (sem mesma cor/categoria lado a lado)
    const strip = document.getElementById("bentoTopOfertasStrip");
    if (strip && PRODUTOS.length > 0) {
        strip.querySelectorAll(".bento-top-oferta-dinamica").forEach(el => el.remove());
        const topOfertas = intercalarCategorias(PRODUTOS.slice(0, 18)).slice(0, 12);
        const rotulos = ["Top Achado", "Oferta pra você", "Mais Vendido", "Achado do Dia", "Top Achado"];
        const htmlExtras = topOfertas.map((p, i) => {
            const imgSegura = sanitizarUrl(p.imagem, "https://via.placeholder.com/200");
            const linkSeguro = sanitizarUrl(p.link);
            const badgeOff = extrairBadgeDescontoAmazon(p);
            const lojaInfo = obterInfoLojaCurta(p);
            const precoNum = extrairPrecoNumerico(p);
            const precoTxt = p.preco_por
                || (p.precoPor ? `R$ ${p.precoPor}` : (precoNum !== null ? `R$ ${precoNum.toFixed(2).replace(".", ",")}` : ""));
            return `
      <div role="button" tabindex="0"
         onclick="abrirProdutoNaVitrine('${p.id}', '${escaparHtml(p.categoria || "todos")}')"
         onkeydown="if(event.key==='Enter'||event.key===' '){event.preventDefault();abrirProdutoNaVitrine('${p.id}', '${escaparHtml(p.categoria || "todos")}');}"
         class="bento-top-oferta-dinamica group w-[144px] shrink-0 rounded-xl bg-white dark:bg-slate-900/80 border border-slate-200 dark:border-slate-800 hover:border-brand-yellow p-2 flex flex-col justify-between gap-1.5 transition cursor-pointer text-left shadow-sm">
        <div class="space-y-2">
          <div class="flex items-center justify-between gap-1">
            <span class="block text-[9px] font-extrabold uppercase tracking-wider text-amber-700 dark:text-brand-yellow truncate">${rotulos[i % rotulos.length]}</span>
            <button type="button"
              onclick="event.stopPropagation(); compartilharProdutoWhatsApp('${p.id}')"
              title="Compartilhar no WhatsApp"
              aria-label="Compartilhar ${escaparHtml(p.titulo)} no WhatsApp"
              class="shrink-0 w-6 h-6 rounded-full text-slate-400 hover:text-[#10B981] hover:bg-emerald-500/10 flex items-center justify-center transition">
              <i data-lucide="share-2" class="w-3 h-3"></i>
            </button>
          </div>
          <div class="relative w-full h-20 bg-white rounded-lg p-1.5 flex items-center justify-center overflow-hidden">
            <span class="absolute top-1 right-1 z-10 text-[8px] font-black uppercase px-1.5 py-0.5 rounded border leading-none ${lojaInfo.cor}">${escaparHtml(lojaInfo.badge)}</span>
            <img src="${imgSegura}" alt="${escaparHtml(p.titulo)}" loading="lazy" style="image-rendering: auto;" class="max-w-full max-h-16 w-auto h-auto object-contain group-hover:scale-105 transition" />
          </div>
          <div class="space-y-1">
            <div class="flex items-center gap-1.5 flex-wrap">
              <span class="badge-off-strip text-[9.5px] font-black px-1.5 py-0.5 rounded bg-[#CC0C39] text-white leading-none">${escaparHtml(badgeOff)}</span>
              ${precoTxt && badgeOff !== precoTxt ? `<span class="text-[11px] font-black text-slate-900 dark:text-emerald-400 leading-none">${escaparHtml(precoTxt)}</span>` : ""}
            </div>
            <span class="text-[11px] font-semibold line-clamp-2 overflow-hidden min-h-[1.85rem] leading-tight text-slate-800 dark:text-slate-200">${escaparHtml(p.titulo)}</span>
          </div>
        </div>
        <a href="${linkSeguro}" target="_blank" rel="noopener noreferrer"
          onclick="event.stopPropagation(); registrarClique('top_achados_ir_loja', '${p.id}')"
          class="w-full inline-flex items-center justify-center gap-1 rounded-lg bg-emerald-600/10 hover:bg-emerald-600 text-emerald-800 dark:text-emerald-300 hover:text-white border border-emerald-600/25 font-extrabold text-[10px] py-1 px-2 transition">
          <span>${escaparHtml(lojaInfo.cta)}</span>
        </a>
      </div>
    `;
        }).join("");
        strip.insertAdjacentHTML("beforeend", htmlExtras);
    }
}

// Reorganiza a lista em 2D para nunca repetir a mesma cor ou categoria lado a lado (horizontal) nem um embaixo do outro (vertical em 2 ou 4 colunas)
function intercalarCategorias(lista) {
    if (lista.length <= 2) return lista;
    const pendentes = [...lista];
    const resultado = [];

    while (pendentes.length > 0) {
        const pos = resultado.length;
        const vizinhoEsq = pos > 0 ? resultado[pos - 1] : null;
        const vizinhoAcima2 = pos >= 2 ? resultado[pos - 2] : null;
        const vizinhoAcima4 = pos >= 4 ? resultado[pos - 4] : null;

        let melhorIdx = 0;
        let menorPenalidade = Infinity;
        const janelaBusca = Math.min(pendentes.length, 20);

        for (let i = 0; i < janelaBusca; i++) {
            const cand = pendentes[i];
            const corCand = detectarCorPredominante(cand);
            let pen = i * 0.15; // leve preferência para manter prioridade de exibição

            const checarVizinho = (viz, pesoCor, pesoCat) => {
                if (!viz) return;
                if (cand.categoria && cand.categoria === viz.categoria) pen += pesoCat;
                const corViz = detectarCorPredominante(viz);
                if (corCand !== "outro" && corCand === corViz) pen += pesoCor;
            };

            checarVizinho(vizinhoEsq, 30, 20);
            checarVizinho(vizinhoAcima4, 25, 14);
            checarVizinho(vizinhoAcima2, 18, 10);

            if (pen < menorPenalidade) {
                menorPenalidade = pen;
                melhorIdx = i;
                if (pen === 0) break;
            }
        }
        resultado.push(pendentes.splice(melhorIdx, 1)[0]);
    }
    return resultado;
}

// Renderiza os cards da vitrine (seja no modo lista compartilhada ou no catálogo filtrado)
function renderizarVitrine() {
    const grid = document.getElementById("produtosGrid");
    const tituloEl = document.getElementById("vitrineTitulo");
    const contadorEl = document.getElementById("contadorResultados");
    const bentoSection = document.getElementById("bentoSection");
    const destaqueDFSection = document.getElementById("destaqueOportunidadesDF");
    const filtroBar = document.getElementById("filtroAtivoBar");
    const filtroResumo = document.getElementById("filtroAtivoResumo");

    let filtrados = [];
    const temBuscaOuFiltro = Boolean(
        (termoBusca && termoBusca.trim().length > 0) ||
        categoriaAtual !== "todos" ||
        lojaAtual !== "todas" ||
        filtroAte100
    );

    if (modoListaCompartilhada) {
        if (bentoSection) bentoSection.classList.add("hidden");
        if (destaqueDFSection) destaqueDFSection.classList.add("hidden");
        if (filtroBar) filtroBar.classList.add("hidden");
        filtrados = modoListaCompartilhada.itens
            .map(id => PRODUTOS.find(p => p.id === id))
            .filter(Boolean);
        if (tituloEl) tituloEl.textContent = "Itens escolhidos na lista";
    } else {
        if (bentoSection) bentoSection.classList.toggle("hidden", temBuscaOuFiltro);
        if (destaqueDFSection) destaqueDFSection.classList.toggle("hidden", temBuscaOuFiltro);
        const buscaNorm = normalizarTextoBusca(termoBusca);
        filtrados = PRODUTOS.filter(p => {
            const matchCat = produtoPertenceCategoria(p, categoriaAtual);
            const matchLoja = lojaAtual === "todas" || detectarLojaProduto(p) === lojaAtual;
            const precoNum = extrairPrecoNumerico(p);
            const matchPreco = !filtroAte100 || (precoNum !== null && precoNum <= 100);
            const matchBusca = !buscaNorm ||
                normalizarTextoBusca(p.titulo).includes(buscaNorm) ||
                normalizarTextoBusca(p.opiniao).includes(buscaNorm) ||
                (p.keywords && p.keywords.some(k => {
                    const kNorm = normalizarTextoBusca(k);
                    return kNorm.includes(buscaNorm) || buscaNorm.includes(kNorm);
                }));
            return matchCat && matchLoja && matchPreco && matchBusca;
        });
        if (categoriaAtual === "todos") {
            filtrados = intercalarCategorias(filtrados);
        } else if (categoriaAtual === "fe") {
            // Prioriza artigos religiosos/cristãos antes dos demais itens de família e lar
            filtrados.sort((a, b) => {
                const aFe = a.categoria === "Fé & Família" || REGEX_FE_CRISTA.test(textoProdutoNormalizado(a)) ? 1 : 0;
                const bFe = b.categoria === "Fé & Família" || REGEX_FE_CRISTA.test(textoProdutoNormalizado(b)) ? 1 : 0;
                return bFe - aFe;
            });
        }
        if (produtoDestaqueId) {
            const idxDestaque = filtrados.findIndex(p => p.id === produtoDestaqueId);
            if (idxDestaque > 0) {
                const [itemPin] = filtrados.splice(idxDestaque, 1);
                filtrados.unshift(itemPin);
            }
        }
        const nomesCat = {
            tech: "🎮 Tech & Games",
            "Tech & Games": "🎮 Tech & Games",
            fe: "✝️ Fé & Família",
            "Fé & Família": "✝️ Fé & Família",
            verao: "☀️ Verão & Virada",
            "Setup & Estudos": "💻 Setup & Estudos",
            "Conforto & Lar": "🏡 Conforto & Lar",
            "Rotina & Movimento": "⚡ Rotina & Movimento",
            "Auto & Estrada": "🚗 Auto & Estrada",
            "Autocuidado & Estilo": "✨ Autocuidado & Estilo",
            "Kids & Férias": "🎈 Kids & Férias",
            "Casa & Cozinha": "🏡 Conforto & Lar",
            "Esporte & Fitness": "⚡ Rotina & Movimento",
            "Beleza": "✨ Autocuidado & Estilo",
            "Infantil": "🎈 Kids & Férias",
            "Estudos & Ferramentas": "💻 Setup & Estudos",
            presentes: "🎁 Presentes",
            setup: "💻 Setup & Estudos",
            suplementos: "⚡ Rotina & Movimento",
            casa: "🏡 Conforto & Lar",
            esporte: "⚡ Rotina & Movimento",
            mobile: "📱 Smartphones"
        };
        const baseTitulo = nomesCat[categoriaAtual] || "Catálogo de Achados";
        if (tituloEl) {
            tituloEl.textContent = filtroAte100
                ? (categoriaAtual === "todos" ? "🎁 Presentes até R$ 100" : `${baseTitulo} até R$ 100`)
                : baseTitulo;
        }
        if (filtroBar && filtroResumo) {
            if (temBuscaOuFiltro) {
                const partes = [];
                if (termoBusca && termoBusca.trim()) partes.push(`para "${termoBusca.trim()}"`);
                if (categoriaAtual !== "todos") partes.push(`em ${nomesCat[categoriaAtual] || categoriaAtual}`);
                if (lojaAtual !== "todas") partes.push(`na loja ${(LOJAS_CONFIG[lojaAtual]?.nome || lojaAtual)}`);
                if (filtroAte100) partes.push("até R$ 100");
                const qtdTxt = `${filtrados.length} ${filtrados.length === 1 ? "achado" : "achados"}`;
                filtroResumo.textContent = `🔎 ${qtdTxt} ${partes.join(" • ")}`;
                filtroBar.classList.remove("hidden");
            } else {
                filtroBar.classList.add("hidden");
            }
        }
    }

    if (contadorEl) {
        contadorEl.textContent = `${filtrados.length} ${filtrados.length === 1 ? "item" : "itens"}`;
    }

    // Estado vazio com CTA para pedir ajuda no WhatsApp ou limpar filtros
    if (filtrados.length === 0) {
        const termoEscapado = escaparHtml(termoBusca || "").replace(/'/g, "");
        grid.innerHTML = `
      <div class="col-span-full rounded-3xl border border-dashed border-slate-300 dark:border-slate-700 p-10 text-center space-y-3">
        <p class="font-bold text-lg">Nenhum achado encontrado com esse filtro!</p>
        <p class="text-sm text-slate-500 dark:text-slate-400">Se precisa de ajuda para encontrar um produto específico, eu garimpo grátis pra você no Zap!</p>
        <div class="flex flex-wrap justify-center gap-3 pt-1">
          <button type="button" onclick="registrarClique('whatsapp', 'busca_vazia'); abrirZapAdmin('${termoEscapado}')"
            class="inline-flex items-center gap-2 bg-green-600 hover:bg-green-500 text-white font-bold text-sm px-5 py-2.5 rounded-xl transition">
            <i data-lucide="message-circle" class="w-4 h-4"></i> Pedir no Zap agora
          </button>
          <button onclick="resetarFiltros()"
            class="inline-flex items-center gap-2 bg-slate-200 dark:bg-slate-800 font-bold text-sm px-5 py-2.5 rounded-xl transition">
            Limpar filtros
          </button>
        </div>
      </div>`;
        atualizarIcones();
        return;
    }

    // Monta cada card de produto com badge de loja, botão de wishlist, curadoria e ações contextuais
    grid.innerHTML = filtrados.map(p => {
        const expirou = p.expiraEm && calcularRestante(p.expiraEm).expirado;
        const mostrarBadge = p.badge && !expirou;
        const textoAlerta = (expirou && p.alertaExpirado) ? p.alertaExpirado : p.alerta;
        const lojaInfo = obterInfoLoja(p);
        const salvo = itemEstaNaWishlist(p.id);
        const linkSeguro = sanitizarUrl(p.link);
        const imgSegura = sanitizarUrl(p.imagem, "https://via.placeholder.com/400");

        const msgPresenteZap = encodeURIComponent(`Oi! Vi a lista de presentes na Alle Store e quero avisar que vou dar o item: *${p.titulo}* 🎁`);
        const precoShare = p.preco_por || (p.precoPor ? `R$ ${p.precoPor}` : "");
        const msgCompartilharProduto = encodeURIComponent(
            `${linkSeguro}\n\n🔥 Olha esse achado na AlleStore:\n*${p.titulo}*${precoShare ? `\n💰 ${precoShare}` : ""}\n\n👉 Mais achados verificados: https://alletechstore.com.br`
        );

        const ehSelecionado = Boolean(produtoDestaqueId && p.id === produtoDestaqueId);
        return `
      <article class="group flex flex-col justify-between rounded-3xl bg-white dark:bg-[#1E293B] border ${ehSelecionado ? "border-[#EAB308] ring-2 ring-[#EAB308] shadow-2xl" : "border-slate-200 dark:border-slate-700/70 shadow-lg"} overflow-hidden hover:shadow-2xl hover:border-[#EAB308]/60 transition duration-300">
        <div>
          <div class="relative h-52 ${p.imagemCheia ? "bg-slate-950 p-0" : "bg-white p-4"} flex items-center justify-center overflow-hidden">
            <span class="absolute top-3 left-3 z-20 text-[10px] font-extrabold px-2.5 py-0.5 rounded-lg shadow ${lojaInfo.badgeClass}">
              ${lojaInfo.nome}
            </span>

            <button type="button" onclick="toggleItemWishlist('${p.id}')" aria-label="Salvar na Minha Lista"
              title="${salvo ? "Remover da Minha Lista" : "Salvar na Minha Lista de Presentes"}"
              class="absolute top-2.5 right-2.5 z-20 w-9 h-9 rounded-full bg-slate-900/80 hover:bg-slate-950 text-white backdrop-blur flex items-center justify-center shadow transition transform active:scale-90">
              <span class="text-base leading-none">${salvo ? "❤️" : "🤍"}</span>
            </button>

            ${mostrarBadge ? `
              <span class="absolute bottom-2.5 left-3 z-20 text-[10px] font-extrabold px-2.5 py-0.5 rounded-full shadow ${p.badgeCor || "bg-[#EAB308] text-slate-950"}">
                ${escaparHtml(p.badge)}
              </span>
            ` : ""}

            <a href="${linkSeguro}" target="_blank" rel="noopener noreferrer"
              aria-label="Ver oferta de ${escaparHtml(p.titulo)}"
              class="relative z-10 w-full h-full flex items-center justify-center">
              <div class="hidden fallback-bento-img w-full h-full bg-gradient-to-br from-[#0F172A] via-[#1E293B] to-[#0F172A] flex-col items-center justify-center gap-1.5 px-4 text-center rounded-xl">
                <span class="text-2xl">🛍️</span>
                <span class="text-[11px] font-extrabold uppercase tracking-wider text-[#EAB308]">${escaparHtml(p.categoria || "Oferta Verificada")}</span>
                <span class="text-[10px] text-slate-300 line-clamp-2">${escaparHtml(p.titulo)}</span>
              </div>
              <img src="${imgSegura}" alt="${escaparHtml(p.titulo)}" loading="lazy"
                onerror="this.classList.add('hidden'); const fb = this.previousElementSibling; if (fb && fb.classList.contains('fallback-bento-img')) { fb.classList.remove('hidden'); fb.classList.add('flex'); }"
                style="image-rendering: auto;"
                class="${p.imagemCheia ? "w-full h-full object-cover" : "max-h-44 max-w-full w-auto h-auto object-contain"} group-hover:scale-105 transition duration-300" />
            </a>
          </div>

          <div class="p-3.5 space-y-2.5">
            <div class="flex items-center justify-between gap-2 text-[11px]">
              <span class="font-bold text-slate-500 dark:text-slate-400 truncate">${escaparHtml(p.categoria || "")}</span>
              ${p.avaliacao ? `<span class="shrink-0 font-extrabold text-amber-600 dark:text-[#EAB308]">★ ${escaparHtml(p.avaliacao)}</span>` : ""}
            </div>
            <h2 class="font-extrabold text-sm leading-snug line-clamp-2 text-slate-900 dark:text-white">
              <a href="${linkSeguro}" target="_blank" rel="noopener noreferrer" class="hover:text-amber-600 dark:hover:text-[#EAB308] transition">${escaparHtml(p.titulo)}</a>
            </h2>
            ${criarBlocoCupomRelampago(p)}
          </div>
        </div>

        <div class="px-3.5 pb-4 pt-1 space-y-2">
          <div class="flex items-center gap-2">
            <a href="${linkSeguro}" onclick="registrarClique('produto_${lojaInfo.chave}', '${p.id}')" target="_blank" rel="noopener noreferrer"
              class="flex-1 inline-flex items-center justify-center gap-2 bg-[#10B981] hover:bg-emerald-500 text-white font-extrabold text-xs py-3 px-3.5 rounded-xl transition shadow-md">
              ${lojaInfo.chave === "ml" ? "Ver oferta no ML" : `Ver oferta na ${lojaInfo.nome}`}
              <i data-lucide="external-link" class="w-3.5 h-3.5"></i>
            </a>

            <a href="https://wa.me/?text=${msgCompartilharProduto}" onclick="registrarClique('produto_compartilhar_wa', '${p.id}')" target="_blank" rel="noopener noreferrer"
              title="Compartilhar no WhatsApp"
              aria-label="Compartilhar ${escaparHtml(p.titulo)} no WhatsApp"
              class="shrink-0 w-10 h-10 inline-flex items-center justify-center rounded-xl bg-slate-100/80 hover:bg-[#10B981]/15 dark:bg-slate-800/70 dark:hover:bg-[#10B981]/20 text-slate-500 hover:text-[#10B981] dark:text-slate-300 dark:hover:text-[#10B981] border border-slate-200/80 dark:border-slate-700/70 transition">
              <i data-lucide="share-2" class="w-4 h-4"></i>
            </a>
          </div>

          <p class="text-[10px] text-center text-slate-500 dark:text-slate-400 leading-tight">
            Preço e estoque sujeitos a alteração pelo Mercado Livre.
          </p>

          ${modoListaCompartilhada ? `
            <a href="https://wa.me/?text=${msgPresenteZap}" target="_blank" rel="noopener noreferrer"
              class="w-full inline-flex items-center justify-center gap-1.5 bg-amber-500/15 hover:bg-amber-500/25 text-amber-600 dark:text-brand-yellow border border-amber-500/30 font-bold text-[11px] py-2 px-3 rounded-xl transition">
              🎁 Vou dar este (Avisar no Zap)
            </a>
          ` : ""}

          ${MODO_ADMIN ? `
            <button type="button" onclick="copiarPostWhatsAppAdmin('${p.id}', this)"
              class="w-full inline-flex items-center justify-center gap-1.5 bg-slate-800 hover:bg-slate-700 text-brand-yellow border border-brand-yellow/40 font-bold text-[11px] py-2 px-3 rounded-xl transition">
              📋 Copiar Post Zap (Curador)
            </button>
          ` : ""}
        </div>
      </article>
    `;
    }).join("");

    atualizarIcones();
}

// ================= LISTENERS & INICIALIZAÇÃO =================
// Registra eventos de clique e digitação nos filtros e buscas
document.querySelectorAll(".cat-btn").forEach(btn => {
    btn.addEventListener("click", () => filtrarCategoria(btn.dataset.cat));
});

document.querySelectorAll(".store-pill").forEach(pill => {
    pill.addEventListener("click", () => filtrarLoja(pill.dataset.store));
});

["storeSelectDesktop", "storeSelectMobile"].forEach(id => {
    document.getElementById(id)?.addEventListener("change", (e) => filtrarLoja(e.target.value));
});

let debounceBuscaTimer = null;
["searchDesktop", "searchMobile"].forEach(id => {
    const inputEl = document.getElementById(id);
    if (!inputEl) return;

    inputEl.addEventListener("input", (e) => {
        const valor = e.target.value;
        termoBusca = valor.trim();
        // Mantém os campos desktop e mobile sincronizados
        ["searchDesktop", "searchMobile"].forEach(otherId => {
            if (otherId !== id) {
                const otherEl = document.getElementById(otherId);
                if (otherEl && otherEl.value !== valor) otherEl.value = valor;
            }
        });
        atualizarBotoesLimparBusca();
        clearTimeout(debounceBuscaTimer);
        debounceBuscaTimer = setTimeout(() => {
            renderizarVitrine();
        }, 150);
    });

    inputEl.addEventListener("keydown", (e) => {
        if (e.key === "Enter") {
            executarBuscaPassiva(e);
        } else if (e.key === "Escape") {
            e.preventDefault();
            limparBusca();
        }
    });
});

// Alterna e foca a barra de busca no mobile
function abrirBuscaMobile() {
    const bar = document.getElementById("mobileSearchBar");
    bar.classList.toggle("hidden");
    if (!bar.classList.contains("hidden")) {
        document.getElementById("searchMobile")?.focus();
        window.scrollTo({ top: 0, behavior: "smooth" });
    }
}

// Alternância de tema (Modo Claro por padrão; só ativa escuro se salvo como "dark")
const html = document.documentElement;
if (localStorage.getItem("theme") === "dark") {
    html.classList.add("dark");
} else {
    html.classList.remove("dark");
}

document.getElementById("themeToggle")?.addEventListener("click", () => {
    html.classList.toggle("dark");
    localStorage.setItem("theme", html.classList.contains("dark") ? "dark" : "light");
});

// Vincula eventos de clique nos botões de WhatsApp sem gravar número no DOM (LGPD)
function configurarLinksWhatsAppPortal() {
    const fab = document.getElementById("btnWhatsAppFlutuante");
    if (fab && fab.dataset.waBound !== "1") {
        fab.dataset.waBound = "1";
        fab.addEventListener("click", (e) => {
            e.preventDefault();
            registrarClique("whatsapp_flutuante", "falar_com_alle");
            abrirContatoAlleSeguro("Olá, Alle! Vim pelo portal alletechstore.com.br e queria tirar uma dúvida.");
        });
    }
    const granBtn = document.getElementById("btnGranCursosWhatsApp");
    if (granBtn && granBtn.dataset.waBound !== "1") {
        granBtn.dataset.waBound = "1";
        granBtn.addEventListener("click", (e) => {
            e.preventDefault();
            registrarClique("gran_cursos_aviso", "whatsapp_cta");
            abrirContatoAlleSeguro("Olá, Alle! Quero ser avisado no WhatsApp assim que a vitrine oficial do Gran Cursos (Algoritmo da Aprovação) for liberada no portal alletechstore.com.br!");
        });
    }
    const quemSomosBtn = document.getElementById("btnQuemSomosWhatsApp");
    if (quemSomosBtn && quemSomosBtn.dataset.waBound !== "1") {
        quemSomosBtn.dataset.waBound = "1";
        quemSomosBtn.addEventListener("click", (e) => {
            e.preventDefault();
            registrarClique("quem_somos_whatsapp", "falar_com_alle");
            abrirContatoAlleSeguro("Olá, Alle! Vi a seção Quem Somos no portal alletechstore.com.br e gostaria de conversar!");
        });
    }
}

// Carrega produtos.json sem cache agressivo e inicializa a aplicação
async function carregarCatalogo() {
    try {
        configurarLinksWhatsAppPortal();
        aplicarCampanhaAtiva();
        agendarViradaAutomatica();
        const resp = await fetch(`produtos.json?v=${Date.now()}`);
        if (!resp.ok) throw new Error("Falha ao carregar produtos.json");
        const todosCarregados = await resp.json();
        // Exibe no portal apenas produtos com status "ativo" (ou sem campo status)
        PRODUTOS = Array.isArray(todosCarregados)
            ? todosCarregados.filter(p => p && (!p.status || p.status === "ativo"))
            : [];

        const btnTodos = document.getElementById("btnTodos");
        if (btnTodos) btnTodos.textContent = `☰ Todos (${PRODUTOS.length})`;

        carregarWishlistLocal();
        verificarUrlListaCompartilhada();
        inicializarModoAdmin();

        const paramsInit = new URLSearchParams(window.location.search);
        const catUrl = mapearCategoriaUrl(paramsInit.get("cat"));
        if (catUrl && !modoListaCompartilhada) {
            categoriaAtual = catUrl;
        }

        atualizarBotoesFiltro();
        renderizarBentoGrid();
        renderizarVitrine();
        atualizarIcones();

        // Suporte ao Link-Gancho (?produto=ID): abre a vitrine já filtrada pela categoria com o item em 1º lugar
        const produtoUrlId = paramsInit.get("produto");
        if (produtoUrlId && !modoListaCompartilhada) {
            const prodAlvo = PRODUTOS.find(p => p && p.id === produtoUrlId);
            if (prodAlvo) {
                abrirProdutoNaVitrine(prodAlvo.id, prodAlvo.categoria);
            }
        }
    } catch (err) {
        console.error("Erro ao carregar catálogo:", err);
    }
}

carregarCatalogo();