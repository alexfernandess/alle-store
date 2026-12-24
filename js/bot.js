/* ============================================================================
 * ALLE BOT — Guia Interativo de Aquisição Gran Cursos Online (100% Frontend)
 * Zero custo de API • Mobile-First • LGPD-safe (sem telefone exposto no DOM)
 * ============================================================================ */

const ALLE_BOT_AVATAR = "assets/geral/avatar-alle-tech-natal.jpg";
const ALLE_BOT_CUPOM = "alexfernandess";
const ALLE_BOT_LINK_ILIMITADA = "https://mais.app/fUzlTV";
const ALLE_BOT_DIVULGAR_B64 = "QEJyYXNpbDIwMTg=";
const ALLE_BOT_DIVULGAR_URL = "./publicacoes.html";
const GATILHOS_DIVULGACAO = [
  "abrir divulgacao",
  "painel de divulgacao",
  "divulgar",
  "divulgacao",
  "abrir divulgar.html",
  "area de divulgacao",
  "publicar",
  "publicacao",
  "publicacoes",
  "abrir publicacao",
  "abrir publicacoes",
  "painel de publicacao",
  "painel de publicacoes",
  "abrir publicacoes.html",
  "incluir produto",
  "novo produto"
];

const ALLE_BOT_LINKS_DF = [
  { nome: "SES-DF (Especialista em Saúde)", url: "https://mais.app/H3p9F9" },
  { nome: "PCDF, DETRAN-DF, CLDF e outros", url: "https://mais.app/iTKTMt" }
];

const ALLE_BOT_LINKS_NACIONAIS = [
  { nome: "INSS", url: "https://mais.app/KzPjCk" },
  { nome: "PRF", url: "https://mais.app/buHteC" },
  { nome: "OAB", url: "https://mais.app/zvwW0K" },
  { nome: "Receita Federal (RFB)", url: "https://mais.app/3bY5Iq" },
  { nome: "BACEN", url: "https://mais.app/W6TojA" },
  { nome: "ANPD", url: "https://mais.app/5JhjXN" },
  { nome: "TRT-23", url: "https://mais.app/WIZMhf" },
  { nome: "TJ-SP", url: "https://mais.app/IKHZGq" }
];

const botDrawer = document.getElementById("botDrawer");
const chat = document.getElementById("chatContainer");
const botQuickChips = document.getElementById("botQuickChips");
const botChatForm = document.getElementById("botChatForm");
const botUserInput = document.getElementById("botUserInput");
let botIniciado = false;
let aguardandoCodigoDivulgacao = false;

function normalizarTextoBot(str) {
  return String(str || "")
    .trim()
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
}

function atualizarModoInputBot(modoCodigo) {
  aguardandoCodigoDivulgacao = Boolean(modoCodigo);
  if (!botUserInput) return;
  botUserInput.type = aguardandoCodigoDivulgacao ? "password" : "text";
  botUserInput.placeholder = aguardandoCodigoDivulgacao
    ? "Digite o código de acesso ou 'cancelar'..."
    : "Digite sua dúvida...";
}

function ehGatilhoDivulgacao(texto) {
  const norm = normalizarTextoBot(texto);
  if (!norm) return false;
  return GATILHOS_DIVULGACAO.some((g) => norm === g || norm.includes(g));
}

function validarCodigoDivulgacaoBase64(entrada) {
  try {
    return btoa(String(entrada || "").trim()) === ALLE_BOT_DIVULGAR_B64;
  } catch (_) {
    return false;
  }
}

function iniciarFluxoCodigoDivulgacao() {
  atualizarModoInputBot(true);
  adicionarMsgBot(`
    <div class="bg-[#1E293B] border border-[#EAB308]/45 p-4 rounded-2xl rounded-tl-sm shadow-md space-y-2 text-xs sm:text-sm text-[#F8FAFC] leading-relaxed">
      <p class="font-bold text-[#EAB308]">🔒 Acesso restrito — Painel de Divulgação</p>
      <p>Para abrir o painel de divulgação, informe o código de acesso:</p>
      <p class="text-[11px] text-slate-400">Digite o código abaixo ou envie <strong>"cancelar"</strong> para sair.</p>
    </div>
  `);
  renderizarChipsInferiores([
    { acao: "cancelar_divulgacao", label: "❌ Cancelar" }
  ]);
  setTimeout(() => botUserInput?.focus(), 80);
}

function processarEntradaTextoBot(textoBruto) {
  const texto = String(textoBruto || "").trim();
  if (!texto) return;

  const norm = normalizarTextoBot(texto);

  // Passo 2 do fluxo de divulgação (modo de espera pelo código)
  if (aguardandoCodigoDivulgacao) {
    if (norm === "cancelar" || norm === "sair") {
      adicionarMsgUsuario(texto);
      atualizarModoInputBot(false);
      adicionarMsgBot(`
        <div class="bg-[#1E293B] border border-slate-700/80 p-3.5 rounded-2xl rounded-tl-sm shadow-md text-xs sm:text-sm text-slate-200">
          Operação cancelada. Como posso te ajudar agora?
        </div>
      `);
      renderizarChipsInferiores(OPCOES_INICIAIS);
      return;
    }

    // Mascara a senha no histórico visual do chat
    adicionarMsgUsuario("••••••••");
    mostrarDigitando();

    setTimeout(() => {
      removerDigitando();
      if (validarCodigoDivulgacaoBase64(texto)) {
        atualizarModoInputBot(false);
        window.AlleBotPublicar?.setPinSessao?.(texto);
        botRegistrar("bot_acesso_divulgacao", "autorizado");
        adicionarMsgBot(`
          <div class="bg-[#1E293B] border border-[#10B981]/60 p-4 rounded-2xl rounded-tl-sm shadow-md space-y-3 text-xs sm:text-sm text-[#F8FAFC]">
            <p class="font-bold text-[#10B981]">✅ Código validado! O que você deseja fazer?</p>
            <div class="space-y-2">
              <button type="button" onclick="executarOpcaoBot('fluxo_publicar_direto', '🚀 Publicar nova oferta aqui')"
                class="w-full inline-flex items-center justify-center gap-2 bg-[#EAB308] hover:bg-amber-400 text-[#0F172A] font-black text-xs py-2.5 px-4 rounded-xl transition shadow-md">
                <span>🚀 Publicar nova oferta aqui</span>
              </button>
              <a href="${ALLE_BOT_DIVULGAR_URL}"
                class="w-full inline-flex items-center justify-center gap-2 bg-[#10B981] hover:bg-emerald-500 text-white font-black text-xs py-2.5 px-4 rounded-xl transition shadow-md">
                <span>📣 Abrir Painel de Publicações</span>
                <span>→</span>
              </a>
            </div>
          </div>
        `);
        renderizarChipsInferiores([
          { acao: "fluxo_publicar_direto", label: "🚀 Publicar nova oferta aqui", destaque: true },
          { acao: "fluxo_guia_publicacao", label: "🤖 Como publicar" }
        ]);
      } else {
        botRegistrar("bot_acesso_divulgacao", "negado");
        adicionarMsgBot(`
          <div class="bg-[#1E293B] border border-red-500/45 p-3.5 rounded-2xl rounded-tl-sm shadow-md space-y-1.5 text-xs sm:text-sm text-[#F8FAFC]">
            <p class="font-bold text-red-400">❌ Código incorreto.</p>
            <p class="text-xs text-slate-300">Tente digitar novamente ou envie <strong>"cancelar"</strong> para voltar ao menu.</p>
          </div>
        `);
        renderizarChipsInferiores([
          { acao: "cancelar_divulgacao", label: "❌ Cancelar" }
        ]);
        setTimeout(() => botUserInput?.focus(), 80);
      }
    }, 220);
    return;
  }

  // Detecção de intenção para o Guia Passo a Passo de Publicação (checado antes de 'publicar'/'publicacao')
  if (window.AlleGuiaPublicacao && window.AlleGuiaPublicacao.ehGatilhoGuia(texto)) {
    executarOpcaoBot("fluxo_guia_publicacao", texto);
    return;
  }

  // Passo 1 — Detecção de intenção para abrir o Painel de Divulgação / Publicações
  if (ehGatilhoDivulgacao(texto)) {
    adicionarMsgUsuario(texto);
    mostrarDigitando();
    setTimeout(() => {
      removerDigitando();
      iniciarFluxoCodigoDivulgacao();
    }, 220);
    return;
  }

  // Detecção de intenção para Lista de Favoritos
  if (norm.includes("favorito") || norm.includes("minha lista") || norm.includes("lista de desejos")) {
    executarOpcaoBot("fluxo_favoritos", texto);
    return;
  }

  // Roteamento natural de outras mensagens livres para os fluxos existentes
  if (norm.includes("cupom") || norm.includes("desconto")) {
    executarOpcaoBot("fluxo_cupom", texto);
    return;
  }
  if (norm.includes("social")) {
    executarOpcaoBot("fluxo_social", texto);
    return;
  }
  if (norm.includes("ilimitada") || norm.includes("vitalicia") || norm.includes("assinatura")) {
    executarOpcaoBot("fluxo_ilimitada", texto);
    return;
  }
  if (norm.includes("edital") || norm.includes("ses") || norm.includes("inss") || norm.includes("prf") || norm.includes("oab") || norm.includes("pcdf") || norm.includes("df")) {
    executarOpcaoBot("fluxo_edital", texto);
    return;
  }
  if (norm.includes("zap") || norm.includes("whatsapp") || norm.includes("atendimento")) {
    executarOpcaoBot("fluxo_whatsapp", texto);
    return;
  }

  adicionarMsgUsuario(texto);
  mostrarDigitando();
  setTimeout(() => {
    removerDigitando();
    adicionarMsgBot(`
      <div class="bg-[#1E293B] border border-slate-700/80 p-3.5 rounded-2xl rounded-tl-sm shadow-md text-xs sm:text-sm text-slate-200 leading-relaxed">
        Escolha uma das opções rápidas abaixo para eu te direcionar certinho no <strong class="text-[#10B981]">Gran Cursos</strong> ou chamar o Alle no WhatsApp 👇
      </div>
    `);
    renderizarChipsInferiores(OPCOES_INICIAIS);
  }, 220);
}

function botEscaparHtml(str) {
  return String(str || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function botRegistrar(acao, detalhe) {
  if (typeof registrarClique === "function") {
    registrarClique(acao, detalhe);
  }
}

function botAbrirWhatsApp(mensagem, tag = "alle_bot_wa") {
  botRegistrar("whatsapp", tag);
  if (typeof abrirContatoAlleSeguro === "function") {
    abrirContatoAlleSeguro(mensagem);
    return;
  }
  if (typeof abrirZapAdmin === "function") {
    abrirZapAdmin();
  }
}
window.botAbrirWhatsApp = botAbrirWhatsApp;

function botCopiarCupom(btnEl) {
  botRegistrar("bot_cupom", ALLE_BOT_CUPOM);
  const feedback = () => {
    if (!btnEl) return;
    const original = btnEl.dataset.originalHtml || btnEl.innerHTML;
    btnEl.dataset.originalHtml = original;
    btnEl.innerHTML = "✅ Copiado!";
    clearTimeout(btnEl._t);
    btnEl._t = setTimeout(() => {
      btnEl.innerHTML = original;
    }, 2000);
  };

  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(ALLE_BOT_CUPOM).then(feedback).catch(feedback);
  } else {
    const tmp = document.createElement("textarea");
    tmp.value = ALLE_BOT_CUPOM;
    tmp.style.position = "fixed";
    tmp.style.opacity = "0";
    document.body.appendChild(tmp);
    tmp.select();
    try { document.execCommand("copy"); } catch (_) {}
    document.body.removeChild(tmp);
    feedback();
  }
}
window.botCopiarCupom = botCopiarCupom;

function rolarChat(elementoAlvo) {
  if (!chat) return;
  requestAnimationFrame(() => {
    const alvo = elementoAlvo || chat.lastElementChild;
    if (alvo && typeof alvo.scrollIntoView === "function") {
      alvo.scrollIntoView({ behavior: "smooth", block: "start" });
    } else {
      chat.scrollTop = 0;
    }
  });
}

function renderizarChipsInferiores(chips) {
  if (!botQuickChips) return;
  if (!Array.isArray(chips) || chips.length === 0) {
    botQuickChips.innerHTML = "";
    return;
  }
  botQuickChips.innerHTML = chips.map((c) => {
    const destaque = c.destaque
      ? "bg-[#10B981]/15 hover:bg-[#10B981] text-emerald-300 hover:text-white border-[#10B981]/45"
      : "bg-[#1E293B] hover:bg-[#EAB308] text-[#F8FAFC] hover:text-slate-950 border-slate-700 hover:border-[#EAB308]";
    return `
      <button type="button" onclick="executarOpcaoBot('${botEscaparHtml(c.acao)}', '${botEscaparHtml(c.label)}')"
        class="text-left text-[11.5px] font-bold px-3 py-2 rounded-xl border transition shadow-sm ${destaque}">
        ${botEscaparHtml(c.label)}
      </button>
    `;
  }).join("");
}

function adicionarMsgUsuario(texto) {
  if (!chat) return;
  const div = document.createElement("div");
  div.className = "flex justify-end animate-fade-up";
  div.innerHTML = `
    <div class="max-w-[85%] bg-[#EAB308] text-[#0F172A] font-extrabold text-xs sm:text-sm px-3.5 py-2.5 rounded-2xl rounded-tr-sm shadow">
      ${botEscaparHtml(texto)}
    </div>
  `;
  chat.appendChild(div);
  rolarChat(div);
}

function mostrarDigitando() {
  if (!chat) return;
  removerDigitando();
  const div = document.createElement("div");
  div.id = "typingIndicator";
  div.className = "flex items-start gap-2.5 animate-fade-up";
  div.innerHTML = `
    <img src="${ALLE_BOT_AVATAR}" alt="Alle Bot" class="w-8 h-8 rounded-full object-cover border border-[#EAB308]/50 shrink-0 mt-0.5 shadow" />
    <div class="bg-[#1E293B] border border-slate-700/80 px-4 py-3 rounded-2xl rounded-tl-sm shadow-sm flex gap-1.5">
      <span class="w-2 h-2 rounded-full bg-[#10B981] animate-bounce"></span>
      <span class="w-2 h-2 rounded-full bg-[#10B981] animate-bounce" style="animation-delay: 0.15s"></span>
      <span class="w-2 h-2 rounded-full bg-[#10B981] animate-bounce" style="animation-delay: 0.3s"></span>
    </div>
  `;
  chat.appendChild(div);
  rolarChat(div);
}

function removerDigitando() {
  document.getElementById("typingIndicator")?.remove();
}

function adicionarMsgBot(htmlConteudo) {
  if (!chat) return;
  const div = document.createElement("div");
  div.className = "flex items-start gap-2.5 animate-fade-up";
  div.innerHTML = `
    <img src="${ALLE_BOT_AVATAR}" alt="Alle Bot" class="w-8 h-8 rounded-full object-cover border border-[#EAB308]/50 shrink-0 mt-0.5 shadow" />
    <div class="max-w-[88%] w-full space-y-2.5">
      ${htmlConteudo}
    </div>
  `;
  chat.appendChild(div);
  if (typeof atualizarIcones === "function") atualizarIcones();
  rolarChat(div);
}

const OPCOES_INICIAIS = [
  { acao: "fluxo_ilimitada", label: "⭐ Quero estudar para mais de 1 concurso (Assinatura Ilimitada 11)" },
  { acao: "fluxo_edital", label: "🎯 Quero um edital específico (DF ou Nacional)" },
  { acao: "fluxo_social", label: "🤝 Quero saber sobre a Assinatura Social" },
  { acao: "fluxo_cupom", label: "🎟️ Como usar o cupom e garantir o desconto?" },
  { acao: "fluxo_favoritos", label: "💛 Minha Lista / Favoritos" },
  { acao: "fluxo_guia_publicacao", label: "🤖 Como publicar" },
  { acao: "fluxo_whatsapp", label: "💬 Falar direto com o Alle no WhatsApp", destaque: true }
];

function iniciarSaudacaoBot() {
  if (!chat) return;
  chat.innerHTML = "";
  chat.scrollTop = 0;
  adicionarMsgBot(`
    <div class="bg-[#1E293B] border border-slate-700/80 p-4 rounded-2xl rounded-tl-sm shadow-md space-y-2 text-xs sm:text-sm text-[#F8FAFC] leading-relaxed">
      <p>Olá! Sou o <strong class="text-[#EAB308]">Alle Bot</strong> 🤖 Vou te ajudar a escolher o melhor caminho no <strong class="text-[#10B981]">Gran Cursos</strong> sem perder tempo.</p>
      <p class="font-bold text-white">Qual é o seu momento hoje?</p>
    </div>
  `);
  renderizarChipsInferiores(OPCOES_INICIAIS);
}

function blocoUpsellIlimitadaHtml() {
  return `
    <div class="rounded-2xl bg-[#0F172A]/85 border border-[#EAB308]/40 p-3.5 space-y-2.5 text-xs text-slate-200">
      <p class="leading-relaxed">
        <strong class="text-[#EAB308]">💡 Dica:</strong> se o curso avulso passar de <strong>R$ 400</strong>, vale comparar com a <strong>Assinatura Ilimitada 11</strong> — por um valor próximo você libera todos os editais.
      </p>
      <a href="${ALLE_BOT_LINK_ILIMITADA}" target="_blank" rel="noopener noreferrer"
        onclick="botRegistrar('bot_upsell_ilimitada', 'fluxo_edital')"
        class="w-full inline-flex items-center justify-center gap-1.5 bg-[#EAB308] hover:bg-amber-400 text-[#0F172A] font-black text-xs py-2.5 px-3 rounded-xl transition shadow">
        <span>⭐ Ver Ilimitada 11</span>
        <i data-lucide="external-link" class="w-3.5 h-3.5 shrink-0"></i>
      </a>
    </div>
  `;
}

function executarOpcaoBot(acao, labelUsuario) {
  botRegistrar("bot_fluxo", acao);

  if (acao === "cancelar_divulgacao") {
    atualizarModoInputBot(false);
    adicionarMsgUsuario("Cancelar");
    adicionarMsgBot(`
      <div class="bg-[#1E293B] border border-slate-700/80 p-3.5 rounded-2xl rounded-tl-sm shadow-md text-xs sm:text-sm text-slate-200">
        Acesso cancelado. Qual opção você prefere agora?
      </div>
    `);
    renderizarChipsInferiores(OPCOES_INICIAIS);
    return;
  }

  if (aguardandoCodigoDivulgacao) {
    atualizarModoInputBot(false);
  }

  if (acao === "fluxo_whatsapp") {
    adicionarMsgUsuario(labelUsuario || "💬 Falar direto com o Alle no WhatsApp");
    botAbrirWhatsApp(
      "Olá, Alle! Vim pelo Alle Bot no portal alletechstore.com.br e gostaria de ajuda para escolher meu curso ou assinatura no Gran Cursos.",
      "bot_direto_whatsapp"
    );
    return;
  }

  if (labelUsuario) adicionarMsgUsuario(labelUsuario);
  mostrarDigitando();

  setTimeout(() => {
    removerDigitando();

    // FLUXO 1 — ASSINATURA ILIMITADA 11
    if (acao === "fluxo_ilimitada") {
      adicionarMsgBot(`
        <div class="bg-[#1E293B] border border-slate-700/80 p-4 rounded-2xl rounded-tl-sm shadow-md space-y-2.5 text-xs sm:text-sm text-[#F8FAFC] leading-relaxed">
          <p>Excelente escolha! A <strong class="text-[#EAB308]">Assinatura Ilimitada 11</strong> libera <strong>+30 mil cursos</strong>, PDFs, videoaulas, banco de questões e atualização pós-edital (a partir de <strong class="text-[#10B981]">R$ 2,67/dia</strong> ou <strong>12x de R$ 79,90</strong>).</p>
          <p class="font-bold text-white">Qual perfil combina mais com você?</p>
        </div>
      `);
      renderizarChipsInferiores([
        { acao: "ilimitada_1ano", label: "📅 1 Ano (Ilimitada 11)" },
        { acao: "ilimitada_pro", label: "🚀 Pro (Máxima Performance)" },
        { acao: "ilimitada_vitalicia", label: "♾️ Vitalícia" },
        { acao: "fluxo_cupom", label: "🎟️ Como finalizar com desconto?" }
      ]);
      return;
    }

    if (acao === "ilimitada_1ano" || acao === "ilimitada_pro" || acao === "ilimitada_vitalicia") {
      const perfis = {
        ilimitada_1ano: {
          titulo: "1 Ano (Ilimitada 11)",
          texto: "É o <strong>melhor custo-benefício</strong> para focar firme em 2027, com acesso total a todos os cursos, PDFs, questões e atualizações pós-edital.",
          cta: "Garantir Assinatura Ilimitada 11"
        },
        ilimitada_pro: {
          titulo: "Pro (Máxima Performance)",
          texto: "Inclui <strong>recursos extras de mentoria e acompanhamento</strong> estratégico para acelerar sua evolução até a aprovação.",
          cta: "Ver Assinatura Pro"
        },
        ilimitada_vitalicia: {
          titulo: "Vitalícia",
          texto: "Garante <strong>acesso contínuo sem precisar renovar</strong> — ideal para quem mira múltiplos concursos ou carreira de longo prazo.",
          cta: "Ver Assinatura Vitalícia"
        }
      };
      const p = perfis[acao];
      adicionarMsgBot(`
        <div class="bg-[#1E293B] border border-slate-700/80 p-4 rounded-2xl rounded-tl-sm shadow-md space-y-3 text-xs sm:text-sm text-[#F8FAFC] leading-relaxed">
          <span class="inline-block text-[10px] font-black uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-[#EAB308]/15 text-[#EAB308] border border-[#EAB308]/40">
            ⭐ ${p.titulo}
          </span>
          <p>${p.texto}</p>
          <div class="space-y-2 pt-1">
            <a href="${ALLE_BOT_LINK_ILIMITADA}" target="_blank" rel="noopener noreferrer"
              onclick="botRegistrar('bot_cta_gran', '${acao}')"
              class="w-full inline-flex items-center justify-center gap-2 bg-[#10B981] hover:bg-emerald-500 text-white font-black text-xs py-3 px-4 rounded-xl transition shadow-md">
              <span>${p.cta}</span>
              <i data-lucide="external-link" class="w-4 h-4 shrink-0"></i>
            </a>
            <button type="button" onclick="executarOpcaoBot('fluxo_cupom', 'Como finalizar com desconto?')"
              class="w-full inline-flex items-center justify-center gap-1.5 bg-[#0F172A]/80 hover:bg-[#EAB308] text-[#EAB308] hover:text-slate-950 border border-[#EAB308]/45 font-extrabold text-xs py-2.5 px-3 rounded-xl transition">
              <span>🎟️ Como finalizar com desconto?</span>
            </button>
          </div>
        </div>
      `);
      renderizarChipsInferiores([
        { acao: "fluxo_ilimitada", label: "↩️ Ver outros perfis da Ilimitada" },
        { acao: "fluxo_cupom", label: "🎟️ Como finalizar com desconto?" },
        { acao: "fluxo_whatsapp", label: "💬 Tirar dúvida no WhatsApp", destaque: true }
      ]);
      return;
    }

    // FLUXO 2 — EDITAL ESPECÍFICO
    if (acao === "fluxo_edital") {
      adicionarMsgBot(`
        <div class="bg-[#1E293B] border border-slate-700/80 p-4 rounded-2xl rounded-tl-sm shadow-md space-y-2 text-xs sm:text-sm text-[#F8FAFC] leading-relaxed">
          <p>Boa! Escolha o grupo do seu concurso para eu te entregar o <strong class="text-[#10B981]">link verificado</strong>:</p>
        </div>
      `);
      renderizarChipsInferiores([
        { acao: "edital_df", label: "🏛️ Foco DF" },
        { acao: "edital_nacionais", label: "🇧🇷 Concursos Nacionais" },
        { acao: "edital_nao_achei", label: "🔎 Não achei meu concurso", destaque: true }
      ]);
      return;
    }

    if (acao === "edital_df" || acao === "edital_nacionais") {
      const ehDF = acao === "edital_df";
      const lista = ehDF ? ALLE_BOT_LINKS_DF : ALLE_BOT_LINKS_NACIONAIS;
      const tituloGrupo = ehDF ? "🏛️ Links Verificados — Foco DF" : "🇧🇷 Links Verificados — Concursos Nacionais";

      const linksHtml = lista.map((item) => `
        <a href="${item.url}" target="_blank" rel="noopener noreferrer"
          onclick="botRegistrar('bot_link_curso', '${botEscaparHtml(item.nome)}')"
          class="flex items-center justify-between gap-2 rounded-xl bg-[#0F172A]/85 hover:bg-[#10B981]/20 border border-slate-700 hover:border-[#10B981] px-3 py-2.5 text-xs font-bold text-[#F8FAFC] transition">
          <span>${botEscaparHtml(item.nome)}</span>
          <span class="text-[#10B981] font-black shrink-0">Acessar ↗</span>
        </a>
      `).join("");

      adicionarMsgBot(`
        <div class="bg-[#1E293B] border border-slate-700/80 p-4 rounded-2xl rounded-tl-sm shadow-md space-y-3 text-xs sm:text-sm text-[#F8FAFC]">
          <p class="font-black text-[#EAB308]">${tituloGrupo}</p>
          <div class="space-y-1.5">${linksHtml}</div>
          ${blocoUpsellIlimitadaHtml()}
        </div>
      `);
      renderizarChipsInferiores([
        { acao: ehDF ? "edital_nacionais" : "edital_df", label: ehDF ? "🇧🇷 Ver Concursos Nacionais" : "🏛️ Ver Foco DF" },
        { acao: "edital_nao_achei", label: "🔎 Não achei meu concurso" },
        { acao: "fluxo_cupom", label: "🎟️ Como usar o cupom?" }
      ]);
      return;
    }

    if (acao === "edital_nao_achei") {
      adicionarMsgBot(`
        <div class="bg-[#1E293B] border border-slate-700/80 p-4 rounded-2xl rounded-tl-sm shadow-md space-y-3 text-xs sm:text-sm text-[#F8FAFC] leading-relaxed">
          <p>Sem problema! Me diga qual é o seu edital no WhatsApp que eu busco e te envio o <strong class="text-[#10B981]">link verificado do Gran</strong> na hora.</p>
          <button type="button"
            onclick="botAbrirWhatsApp('Olá Alle! Vim pelo Alle Bot e quero o link verificado do Gran para o concurso: ', 'bot_pedir_concurso')"
            class="w-full inline-flex items-center justify-center gap-2 bg-[#10B981] hover:bg-emerald-500 text-white font-black text-xs py-3 px-4 rounded-xl transition shadow-md">
            <i data-lucide="message-circle" class="w-4 h-4 shrink-0"></i>
            <span>Pedir meu concurso no WhatsApp</span>
          </button>
          ${blocoUpsellIlimitadaHtml()}
        </div>
      `);
      renderizarChipsInferiores([
        { acao: "fluxo_ilimitada", label: "⭐ Conhecer Assinatura Ilimitada 11" },
        { acao: "fluxo_cupom", label: "🎟️ Como usar o cupom?" }
      ]);
      return;
    }

    // FLUXO 3 — ASSINATURA SOCIAL
    if (acao === "fluxo_social") {
      adicionarMsgBot(`
        <div class="bg-[#1E293B] border border-slate-700/80 p-4 rounded-2xl rounded-tl-sm shadow-md space-y-3 text-xs sm:text-sm text-[#F8FAFC] leading-relaxed">
          <span class="inline-block text-[10px] font-black uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-[#10B981]/20 text-emerald-300 border border-[#10B981]/40">
            🤝 Assinatura Social Gran
          </span>
          <p>A <strong>Assinatura Social</strong> do Gran oferece condições especiais para quem está desempregado, tem baixa renda ou se enquadra nos critérios sociais do programa. Inclusive, foi esse o caminho que ajudou na aprovação e nomeação do criador do portal!</p>
          <p>Você pode conferir os critérios atualizados e ativar direto pela página oficial:</p>
          <div class="space-y-2 pt-1">
            <a href="${ALLE_BOT_LINK_ILIMITADA}" target="_blank" rel="noopener noreferrer"
              onclick="botRegistrar('bot_social_gran', 'assinatura_social')"
              class="w-full inline-flex items-center justify-center gap-2 bg-[#10B981] hover:bg-emerald-500 text-white font-black text-xs py-3 px-4 rounded-xl transition shadow-md">
              <span>Acessar página oficial do Gran</span>
              <i data-lucide="external-link" class="w-4 h-4 shrink-0"></i>
            </a>
            <button type="button"
              onclick="botAbrirWhatsApp('Olá, Alle! Vim pelo Alle Bot e gostaria de tirar uma dúvida sobre a Assinatura Social do Gran Cursos.', 'bot_social_wa')"
              class="w-full inline-flex items-center justify-center gap-1.5 bg-transparent hover:bg-white/10 text-slate-200 hover:text-white border border-white/25 font-bold text-xs py-2.5 px-3 rounded-xl transition">
              <i data-lucide="message-circle" class="w-4 h-4 shrink-0"></i>
              <span>Tirar dúvida no WhatsApp</span>
            </button>
          </div>
        </div>
      `);
      renderizarChipsInferiores([
        { acao: "fluxo_cupom", label: "🎟️ Como finalizar com desconto?" },
        { acao: "fluxo_ilimitada", label: "⭐ Ver Assinatura Ilimitada 11" },
        { acao: "fluxo_edital", label: "🎯 Ver editais específicos" }
      ]);
      return;
    }

    // FLUXO 4 — GUIA DE CHECKOUT E CUPOM
    if (acao === "fluxo_cupom") {
      adicionarMsgBot(`
        <div class="bg-[#1E293B] border border-slate-700/80 p-4 rounded-2xl rounded-tl-sm shadow-md space-y-3 text-xs sm:text-sm text-[#F8FAFC] leading-relaxed">
          <p class="font-bold text-white">Super simples! Siga este passo a passo para garantir sua condição de parceiro:</p>
          <ol class="space-y-2 text-xs text-slate-200">
            <li><strong class="text-[#EAB308]">1️⃣</strong> Clique em qualquer link verificado aqui do portal (o rastreamento do benefício já ativa automaticamente).</li>
            <li><strong class="text-[#EAB308]">2️⃣</strong> Escolha seu plano ou curso e faça login/cadastro no site do Gran.</li>
            <li><strong class="text-[#EAB308]">3️⃣</strong> No carrinho/checkout: para cursos avulsos, pós ou graduação elegíveis, insira o cupom <code class="px-1.5 py-0.5 rounded bg-[#0F172A] text-[#EAB308] font-black">${ALLE_BOT_CUPOM}</code>.</li>
            <li><strong class="text-[#EAB308]">4️⃣</strong> <strong>Atenção:</strong> em ofertas relâmpago da Assinatura Ilimitada, o desconto já entra automático pelo link e o campo de cupom pode nem aparecer — pode finalizar tranquilo!</li>
          </ol>
          <div class="space-y-2 pt-1">
            <button type="button" onclick="botCopiarCupom(this)"
              class="w-full inline-flex items-center justify-center gap-1.5 bg-[#EAB308] hover:bg-amber-400 text-[#0F172A] font-black text-xs py-2.5 px-3 rounded-xl transition shadow">
              📋 Copiar cupom: ${ALLE_BOT_CUPOM}
            </button>
            <a href="${ALLE_BOT_LINK_ILIMITADA}" target="_blank" rel="noopener noreferrer"
              onclick="botRegistrar('bot_checkout_ilimitada', 'fluxo_cupom')"
              class="w-full inline-flex items-center justify-center gap-2 bg-[#10B981] hover:bg-emerald-500 text-white font-black text-xs py-3 px-4 rounded-xl transition shadow-md">
              <span>Ir para a Assinatura Ilimitada 11</span>
              <i data-lucide="external-link" class="w-4 h-4 shrink-0"></i>
            </a>
          </div>
        </div>
      `);
      renderizarChipsInferiores([
        { acao: "fluxo_ilimitada", label: "⭐ Ver planos da Ilimitada 11" },
        { acao: "fluxo_edital", label: "🎯 Escolher edital específico" },
        { acao: "fluxo_whatsapp", label: "💬 Falar com o Alle no WhatsApp", destaque: true }
      ]);
      return;
    }

    // FLUXO 5 — MINHA LISTA / FAVORITOS (SINCRONIZADO COM O PORTAL E O PAINEL)
    if (acao === "fluxo_favoritos") {
      let totalPortal = 0;
      let totalPainel = 0;
      try {
        const wl = JSON.parse(localStorage.getItem("alle_store_wishlist_v1") || "null");
        if (wl && Array.isArray(wl.itens)) totalPortal = wl.itens.length;
      } catch (_) {}
      try {
        const fav = JSON.parse(localStorage.getItem("alle_publicacoes_favoritos_v1") || "{}");
        if (fav && typeof fav === "object") totalPainel = Object.keys(fav).filter((k) => fav[k]).length;
      } catch (_) {}

      adicionarMsgBot(`
        <div class="bg-[#1E293B] border border-[#EAB308]/45 p-4 rounded-2xl rounded-tl-sm shadow-md space-y-3 text-xs sm:text-sm text-[#F8FAFC] leading-relaxed">
          <p class="font-bold text-[#EAB308]">💛 Sua Lista de Favoritos AlleStore</p>
          <p class="text-xs text-slate-200">
            • <strong>Minha Lista no Portal:</strong> ${totalPortal} ${totalPortal === 1 ? "item salvo" : "itens salvos"}<br/>
            • <strong>Favoritos no Painel de Publicações:</strong> ${totalPainel} ${totalPainel === 1 ? "oferta favoritada" : "ofertas favoritadas"}<br/>
            • <strong>Novidade:</strong> no Painel de Publicações, a aba <em>Favoritos / Alle Bot</em> agora permite cadastrar ofertas enviando um <strong>print direto da galeria do celular + link</strong>!
          </p>
          <div class="space-y-2 pt-1">
            <button type="button"
              onclick="fecharBot(); if (typeof abrirModalWishlist === 'function') abrirModalWishlist();"
              class="w-full inline-flex items-center justify-center gap-2 bg-[#EAB308] hover:bg-amber-400 text-[#0F172A] font-black text-xs py-2.5 px-4 rounded-xl transition shadow">
              <span>🎁 Abrir Minha Lista no Portal</span>
            </button>
          </div>
        </div>
      `);
      renderizarChipsInferiores([
        { acao: "abrir_painel_atalho", label: "📣 Abrir Painel de Publicações" },
        { acao: "fluxo_guia_publicacao", label: "🤖 Tutorial de Publicação" },
        { acao: "fluxo_whatsapp", label: "💬 Falar com o Alle no WhatsApp", destaque: true }
      ]);
      return;
    }

    // FLUXO 6 — GUIA PASSO A PASSO DE PUBLICAÇÃO (FAMÍLIA ALLESTORE)
    if (acao === "fluxo_guia_publicacao") {
      const guiaHtml = window.AlleGuiaPublicacao
        ? window.AlleGuiaPublicacao.montarHtmlGuia({ modo: "bot" })
        : `<p class="text-xs text-slate-300">Guia indisponível no momento. Recarregue a página.</p>`;

      adicionarMsgBot(`
        <div class="bg-[#1E293B] border border-[#EAB308]/40 p-3.5 rounded-2xl rounded-tl-sm shadow-md space-y-2.5 text-xs sm:text-sm text-[#F8FAFC]">
          <div>
            <p class="font-black text-[#EAB308]">🤖 Guia Passo a Passo de Publicação</p>
            <p class="text-[11.5px] text-slate-300 mt-0.5">Siga os 4 passos abaixo na ordem — pode marcar cada um conforme for fazendo!</p>
          </div>
          ${guiaHtml}
        </div>
      `);

      const roots = chat ? chat.querySelectorAll('[data-alle-guia-root="true"]') : [];
      const ultimoRoot = roots[roots.length - 1];
      if (ultimoRoot && window.AlleGuiaPublicacao) {
        window.AlleGuiaPublicacao.ligarEventosGuia(ultimoRoot);
      }

      renderizarChipsInferiores([
        { acao: "abrir_painel_atalho", label: "📣 Abrir Painel de Publicações" },
        { acao: "fluxo_whatsapp", label: "💬 Falar com o Alle no WhatsApp", destaque: true }
      ]);
      return;
    }

    // FLUXO 7 — PUBLICAÇÃO DIRETA DE OFERTA NO ALLE BOT (DISPARA GITHUB ACTION)
    if (acao === "fluxo_publicar_direto") {
      const cardHtml = window.AlleBotPublicar
        ? window.AlleBotPublicar.montarCardPublicacaoHtml()
        : `<p class="text-xs text-slate-300">Módulo de publicação indisponível. Recarregue a página.</p>`;

      adicionarMsgBot(cardHtml);
      const roots = chat ? chat.querySelectorAll('[data-bot-publicar-root="true"]') : [];
      const ultimoRoot = roots[roots.length - 1];
      if (ultimoRoot && window.AlleBotPublicar) {
        window.AlleBotPublicar.ligarEventosCardPublicacao(ultimoRoot);
      }
      renderizarChipsInferiores([
        { acao: "fluxo_guia_publicacao", label: "🤖 Ver Guia Passo a Passo" },
        { acao: "fluxo_whatsapp", label: "💬 Falar com o Alle no WhatsApp", destaque: true }
      ]);
      return;
    }

    if (acao === "abrir_painel_atalho") {
      iniciarFluxoCodigoDivulgacao();
      return;
    }

    iniciarSaudacaoBot();
  }, 260);
}
window.executarOpcaoBot = executarOpcaoBot;

function recomecarBot() {
  window.AlleGuiaPublicacao?.pararNarracao?.();
  botRegistrar("bot", "recomecar_alle_bot");
  atualizarModoInputBot(false);
  iniciarSaudacaoBot();
}
window.recomecarBot = recomecarBot;

botChatForm?.addEventListener("submit", (e) => {
  e.preventDefault();
  if (!botUserInput) return;
  const val = botUserInput.value.trim();
  if (!val) return;
  botUserInput.value = "";
  processarEntradaTextoBot(val);
});

function abrirBot() {
  botRegistrar("bot", "abriu_alle_bot");
  botDrawer?.classList.remove("hidden");
  document.body.style.overflow = "hidden";
  if (!botIniciado) {
    botIniciado = true;
    iniciarSaudacaoBot();
  }
  if (chat) {
    chat.scrollTop = 0;
  }
  setTimeout(() => botUserInput?.focus(), 120);
}
window.abrirBot = abrirBot;

function fecharBot() {
  window.AlleGuiaPublicacao?.pararNarracao?.();
  botDrawer?.classList.add("hidden");
  document.body.style.overflow = "";
}
window.fecharBot = fecharBot;

botDrawer?.addEventListener("click", (e) => {
  if (e.target === botDrawer) fecharBot();
});

document.addEventListener("keydown", (e) => {
  if (e.key === "Escape" && botDrawer && !botDrawer.classList.contains("hidden")) {
    fecharBot();
  }
});
