/* ============================================================================
 * GUIA PASSO A PASSO DE PUBLICAÇÃO — ALLESTORE
 * Módulo centralizado usado tanto no Alle Bot (index.html) quanto no
 * Painel de Publicações (publicacoes.html). Zero duplicação de conteúdo.
 * Mobile-First • Tema Claro/Escuro • LGPD-safe (sem senhas ou telefones)
 * ============================================================================ */

(function () {
  const CHECK_STORAGE_KEY = "alle_guia_publicacao_checks_v1";

  // Cole aqui o link do YouTube não listado ou caminho local (ex.: "assets/tutorial-publicacao.mp4")
  const TUTORIAL_VIDEO_URL = "";

  // Roteiro falado limpo (sem emojis, URLs cruas ou códigos hex)
  const ROTEIRO_VOZ = {
    abertura: "Olá! Eu sou a assistente virtual do portal Alle Bot e vou te guiar pelo novo menu do painel de publicações da AlleStore: Fila do Dia, Novo Produto, Parceiros e Imóveis, Favoritos e Tutorial. Pode pausar o áudio sempre que precisar.",
    "passo-1": "Passo um: abra o Mercado Livre, a Shopee ou a Amazon usando o perfil conectado na conta da AlleStore e confira se a barra de Afiliados aparece no topo.",
    "passo-2": "Passo dois: escolha o produto, clique em Compartilhar na barra de Afiliados e copie o link curto gerado.",
    "passo-3": "Passo três: no painel, abra a aba Favoritos e Alle Bot, toque no ícone de câmera para escolher o print direto da galeria do celular e cole o link de afiliado. O Alle Bot lê o print automaticamente, identifica a categoria, monta a prévia editável com copies Ultra-Clean e libera os botões para baixar a imagem padronizada e o produtos ponto json atualizado. Se preferir preencher manualmente, use a aba Novo Produto.",
    "passo-4": "Passo quatro: na Fila do Dia, filtre por janela de horário, categoria ou status, favorite seus destaques na aba Favoritos e use Parceiros e Imóveis para divulgações sóbrias. Cada card traz pré-visualização ampliável, Copiar Imagem e Baixar Imagem. Salve novas artes em assets publicacoes e marque como enviado quando postar. Prontinho!"
  };

  const PRIORIDADE_VOZES_PTBR = [
    "google português do brasil",
    "google portugues do brasil",
    "microsoft francisca",
    "luciana"
  ];

  let vozSelecionadaCache = null;
  let narracaoSessaoId = 0;
  let narracaoEstado = "idle"; // "idle" | "speaking" | "paused"
  let narracaoRootAtivo = null;
  let narracaoPassoAtual = null;
  let filaAtiva = [];
  let currentStepIndex = 0;
  let resumeWatchdogTimer = null;

  function suportaVoz() {
    return typeof window !== "undefined" &&
      "speechSynthesis" in window &&
      typeof window.SpeechSynthesisUtterance !== "undefined";
  }

  function selecionarVozPtBr() {
    if (!suportaVoz()) return null;
    try {
      const vozes = window.speechSynthesis.getVoices() || [];
      if (!vozes.length) return vozSelecionadaCache;

      const norm = (s) => normalizarTexto(s || "");
      const vozesPtBr = vozes.filter((v) => norm(v.lang).replace("_", "-") === "pt-br");
      const vozesPt = vozesPtBr.length ? vozesPtBr : vozes.filter((v) => norm(v.lang).startsWith("pt"));

      for (const alvo of PRIORIDADE_VOZES_PTBR) {
        const achada = vozesPt.find((v) => norm(v.name).includes(norm(alvo)));
        if (achada) {
          vozSelecionadaCache = achada;
          return achada;
        }
      }

      if (vozesPt.length) {
        vozSelecionadaCache = vozesPt[0];
        return vozesPt[0];
      }
    } catch (_) {}
    return vozSelecionadaCache;
  }

  function getVozAtivaInfo() {
    const voz = selecionarVozPtBr();
    return {
      suportado: suportaVoz(),
      nome: voz ? voz.name : null,
      lang: voz ? voz.lang : "pt-BR",
      pitch: 1.0,
      rate: 1.0
    };
  }

  if (suportaVoz()) {
    selecionarVozPtBr();
    try {
      if (typeof window.speechSynthesis.addEventListener === "function") {
        window.speechSynthesis.addEventListener("voiceschanged", selecionarVozPtBr);
      } else {
        window.speechSynthesis.onvoiceschanged = selecionarVozPtBr;
      }
    } catch (_) {}
    window.addEventListener("beforeunload", () => {
      try { window.speechSynthesis.cancel(); } catch (_) {}
    });
  }

  function atualizarUiVoz(rootEl) {
    const alvo = rootEl || narracaoRootAtivo;
    if (!alvo) return;

    const btnPlay = alvo.querySelector("[data-ag-audio-toggle]");
    const btnNext = alvo.querySelector("[data-ag-audio-next]");
    const btnStop = alvo.querySelector("[data-ag-audio-stop]");
    const ativoNesteRoot = narracaoRootAtivo === alvo && narracaoEstado !== "idle";

    if (btnPlay) {
      btnPlay.classList.remove("is-paused");
      if (!ativoNesteRoot) {
        btnPlay.textContent = "🔊 Ouvir guia";
      } else if (narracaoEstado === "paused") {
        btnPlay.textContent = "▶ Continuar";
        btnPlay.classList.add("is-paused");
      } else {
        btnPlay.textContent = "⏸ Pausar";
      }
    }

    if (btnNext) {
      const temProximo = ativoNesteRoot && currentStepIndex < filaAtiva.length - 1;
      btnNext.classList.toggle("alle-guia-hidden", !temProximo);
    }

    if (btnStop) {
      btnStop.classList.toggle("alle-guia-hidden", !ativoNesteRoot);
    }

    alvo.querySelectorAll("[data-ag-step]").forEach((stepEl) => {
      const id = stepEl.dataset.agStep;
      const falandoEste = ativoNesteRoot && narracaoPassoAtual === id;
      stepEl.classList.toggle("is-speaking", falandoEste);
      const stepBtn = stepEl.querySelector("[data-ag-speak-step]");
      if (stepBtn) {
        stepBtn.classList.toggle("is-active", falandoEste);
      }
    });
  }

  function limparTodosDestaquesVoz() {
    document.querySelectorAll('[data-alle-guia-root="true"]').forEach((r) => {
      atualizarUiVoz(r);
    });
  }

  function pararNarracao() {
    clearTimeout(resumeWatchdogTimer);
    narracaoSessaoId += 1;
    narracaoEstado = "idle";
    narracaoPassoAtual = null;
    filaAtiva = [];
    currentStepIndex = 0;
    if (suportaVoz()) {
      try { window.speechSynthesis.cancel(); } catch (_) {}
    }
    limparTodosDestaquesVoz();
    narracaoRootAtivo = null;
  }

  function falarAPartirDoIndice(rootEl, idxInicial) {
    if (!suportaVoz() || !filaAtiva.length) return;
    clearTimeout(resumeWatchdogTimer);
    try { window.speechSynthesis.cancel(); } catch (_) {}

    const sessao = ++narracaoSessaoId;
    narracaoRootAtivo = rootEl;
    narracaoEstado = "speaking";

    const falarIndice = (idx) => {
      if (sessao !== narracaoSessaoId) return;
      if (idx < 0 || idx >= filaAtiva.length) {
        narracaoEstado = "idle";
        narracaoPassoAtual = null;
        filaAtiva = [];
        currentStepIndex = 0;
        atualizarUiVoz(rootEl);
        narracaoRootAtivo = null;
        return;
      }

      currentStepIndex = idx;
      const item = filaAtiva[idx];
      narracaoPassoAtual = item.stepId || null;
      atualizarUiVoz(rootEl);

      if (item.stepId && rootEl) {
        const stepEl = rootEl.querySelector(`[data-ag-step="${item.stepId}"]`);
        if (stepEl && typeof stepEl.scrollIntoView === "function") {
          stepEl.scrollIntoView({ behavior: "smooth", block: "start" });
        }
      }

      const utt = new SpeechSynthesisUtterance(item.texto);
      const voz = selecionarVozPtBr();
      if (voz) utt.voice = voz;
      utt.lang = "pt-BR";
      utt.rate = 1.0;
      utt.pitch = 1.0;

      utt.onend = () => {
        if (sessao !== narracaoSessaoId) return;
        falarIndice(idx + 1);
      };
      utt.onerror = () => {
        if (sessao !== narracaoSessaoId) return;
        pararNarracao();
      };

      try {
        window.speechSynthesis.speak(utt);
      } catch (_) {
        pararNarracao();
      }
    };

    falarIndice(idxInicial);
  }

  function falarFila(rootEl, filaItens, idxInicial = 0) {
    if (!suportaVoz() || !Array.isArray(filaItens) || !filaItens.length) return;
    pararNarracao();
    filaAtiva = filaItens.slice();
    falarAPartirDoIndice(rootEl, idxInicial);
  }

  function alternarNarracaoCompleta(rootEl) {
    if (!suportaVoz()) return;

    if (narracaoRootAtivo === rootEl && narracaoEstado === "speaking") {
      clearTimeout(resumeWatchdogTimer);
      try { window.speechSynthesis.pause(); } catch (_) {}
      narracaoEstado = "paused";
      atualizarUiVoz(rootEl);
      return;
    }

    if (narracaoRootAtivo === rootEl && narracaoEstado === "paused") {
      narracaoEstado = "speaking";
      atualizarUiVoz(rootEl);

      // Tenta retomar nativamente; se o navegador mobile não retomar, reinicia do passo atual salvo
      if (window.speechSynthesis.paused) {
        try { window.speechSynthesis.resume(); } catch (_) {}
        clearTimeout(resumeWatchdogTimer);
        resumeWatchdogTimer = setTimeout(() => {
          if (narracaoRootAtivo === rootEl && narracaoEstado === "speaking" &&
            (!window.speechSynthesis.speaking || window.speechSynthesis.paused)) {
            falarAPartirDoIndice(rootEl, currentStepIndex);
          }
        }, 350);
      } else {
        falarAPartirDoIndice(rootEl, currentStepIndex);
      }
      return;
    }

    const fila = [
      { stepId: null, texto: ROTEIRO_VOZ.abertura },
      ...PASSOS_GUIA.map((p) => ({ stepId: p.id, texto: ROTEIRO_VOZ[p.id] }))
    ];
    falarFila(rootEl, fila, 0);
  }

  function avancarProximoPasso(rootEl) {
    if (!suportaVoz() || narracaoRootAtivo !== rootEl || !filaAtiva.length) return;
    const proximo = currentStepIndex + 1;
    if (proximo < filaAtiva.length) {
      falarAPartirDoIndice(rootEl, proximo);
    } else {
      pararNarracao();
    }
  }

  function narrarPassoIsolado(rootEl, stepId) {
    if (!suportaVoz() || !ROTEIRO_VOZ[stepId]) return;
    if (narracaoRootAtivo === rootEl && narracaoEstado === "speaking" && narracaoPassoAtual === stepId) {
      pararNarracao();
      return;
    }
    falarFila(rootEl, [{ stepId, texto: ROTEIRO_VOZ[stepId] }], 0);
  }

  const GATILHOS_GUIA = [
    "passo a passo",
    "como publicar",
    "guia de publicacao",
    "guia de publicacoes",
    "tutorial",
    "ajuda",
    "como postar",
    "guia alle bot"
  ];

  const PROMPT_IMAGEM_ALLESTORE = [
    "Crie uma arte promocional limpa e moderna no padrão Bento Grid da AlleStore usando a foto/print do produto em anexo.",
    "",
    "Especificações obrigatórias:",
    "- Proporção: 4:5 (vertical para WhatsApp e Instagram)",
    "- Paleta AlleStore: fundo Deep Slate (#0F172A), card do produto em destaque (#1E293B ou fundo branco limpo para a foto), selo/preço em Trust Green (#10B981) e detalhe/desconto em Offer Gold (#EAB308), texto principal claro (#F8FAFC)",
    "- Destaque o produto centralizado e bem iluminado, sem cortar a embalagem",
    "- Inclua 1 selo curto no topo (ex.: 'ACHADO VERIFICADO' ou '% OFF') e o preço grande com excelente contraste",
    "- Rodapé discreto e elegante: alletechstore.com.br",
    "- Visual limpo, sem poluição visual e fácil de ler no celular."
  ].join("\n");

  const PASSOS_GUIA = [
    {
      id: "passo-1",
      numero: 1,
      titulo: "Entrar na conta de Afiliado",
      resumo: "Abra o marketplace desejado (Mercado Livre, Amazon, etc.) e confirme que está logada na conta principal da AlleStore.",
      dica: "No Mercado Livre, confira se a barra preta \"Afiliados\" aparece no topo da página. Use o perfil ou gerenciador de senhas salvo no navegador."
    },
    {
      id: "passo-2",
      numero: 2,
      titulo: "Copiar o link de afiliado",
      resumo: "Na página do produto escolhido, clique no botão \"Compartilhar\" (no Mercado Livre, o botão azul na barra preta de Afiliados).",
      dica: "Copie o link curto gerado (ex.: https://meli.la/...) — é ele que garante a comissão da AlleStore."
    },
    {
      id: "passo-3",
      numero: 3,
      titulo: "Cadastrar por Foto da Galeria (Alle Bot) ou + Novo Produto",
      resumo: "Na aba Favoritos / Alle Bot, toque no ícone 📷 para anexar um print direto da galeria do celular + colar o link de afiliado (sem comandos com barras). O OCR lê título, preço, desconto e categoria automaticamente, com prévia editável, Copies Ultra-Clean, download da imagem padronizada (assets/publicacoes/) e produtos.json atualizado.",
      dica: "Se o print estiver desfocado, basta ajustar os campos na hora no card de conferência — ou usar o formulário manual na aba + Novo Produto.",
      temGerador: true
    },
    {
      id: "passo-4",
      numero: 4,
      titulo: "Publicar pela Fila do Dia, Favoritos e Parceiros & Imóveis",
      resumo: "Na Fila do Dia, filtre por janela (Manhã, Almoço, Horário Nobre), categoria ou status (Pendentes, Enviados, Favoritos). Todos os cards trazem pré-visualização clicável, Copiar Imagem e Baixar Imagem; imóveis e parceiros ficam isolados na aba Parceiros & Imóveis.",
      dica: "Salve novas artes 4:5 em assets/publicacoes/, favorite os destaques com ⭐ e marque cada disparo como ✅ Enviado.",
      temPromptImagem: true
    }
  ];

  function normalizarTexto(str) {
    return String(str || "")
      .trim()
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "");
  }

  function escaparHtml(str) {
    return String(str || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function ehGatilhoGuia(texto) {
    const norm = normalizarTexto(texto);
    if (!norm) return false;
    return GATILHOS_GUIA.some((g) => norm === g || norm.includes(g));
  }

  function lerChecks() {
    try {
      return JSON.parse(sessionStorage.getItem(CHECK_STORAGE_KEY) || "{}") || {};
    } catch (_) {
      return {};
    }
  }

  function salvarChecks(obj) {
    try {
      sessionStorage.setItem(CHECK_STORAGE_KEY, JSON.stringify(obj));
    } catch (_) {}
  }

  function gerarCopies(nomeRaw, precoRaw, linkRaw) {
    const nome = String(nomeRaw || "").trim() || "Kit Gloss Labial Fran Chillicake";
    const preco = String(precoRaw || "").trim() || "R$ 29,74";
    const link = String(linkRaw || "").trim() || "https://meli.la/seu-link-aqui";

    const grupos = [
      `*${nome}*`,
      ``,
      `Por *${preco}* 🔥`,
      ``,
      `*Achei no Mercado Livre* 👇🏼`,
      `🛒 ${link}`
    ].join("\n");

    const status = `*${nome}*\nPor *${preco}* 🔥\n🛒 ${link}`;

    const comandoIA = [
      `Crie duas copies curtas no padrão AlleStore (tom acolhedor, direto e sem exagero) para o produto abaixo:`,
      `- Produto: ${nome}`,
      `- Preço / Desconto: ${preco}`,
      `- Link afiliado: ${link}`,
      ``,
      `Quero:`,
      `1) Versão para Grupos de WhatsApp (gancho curto + preço em destaque + link + aviso de preço sujeito a alteração + https://alletechstore.com.br)`,
      `2) Versão para Status / Stories (1 linha direta + link)`
    ].join("\n");

    return { grupos, status, comandoIA };
  }

  function copiarParaClipboard(texto, btnEl, textoSucesso = "✅ Copiado!") {
    const aplicarFeedback = () => {
      if (!btnEl) return;
      const original = btnEl.dataset.origLabel || btnEl.textContent;
      btnEl.dataset.origLabel = original;
      btnEl.textContent = textoSucesso;
      clearTimeout(btnEl._copyTimer);
      btnEl._copyTimer = setTimeout(() => {
        btnEl.textContent = original;
      }, 2000);
    };

    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(texto).then(aplicarFeedback).catch(aplicarFeedback);
    } else {
      const ta = document.createElement("textarea");
      ta.value = texto;
      ta.style.position = "fixed";
      ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.select();
      try { document.execCommand("copy"); } catch (_) {}
      document.body.removeChild(ta);
      aplicarFeedback();
    }
  }

  function injetarEstilosGuia() {
    if (document.getElementById("alle-guia-publicacao-styles")) return;
    const style = document.createElement("style");
    style.id = "alle-guia-publicacao-styles";
    style.textContent = `
      .alle-guia-backdrop {
        position: fixed;
        inset: 0;
        z-index: 90;
        background: rgba(15, 23, 42, 0.72);
        backdrop-filter: blur(6px);
        -webkit-backdrop-filter: blur(6px);
        display: flex;
        align-items: flex-end;
        justify-content: center;
        padding: 0;
      }
      @media (min-width: 720px) {
        .alle-guia-backdrop {
          align-items: center;
          padding: 20px;
        }
      }
      .alle-guia-backdrop.alle-guia-hidden {
        display: none !important;
      }
      .alle-guia-dialog {
        width: 100%;
        max-width: 680px;
        max-height: 90vh;
        display: flex;
        flex-direction: column;
        overflow: hidden;
        border-radius: 22px 22px 0 0;
        background: var(--surface-strong, #ffffff);
        color: var(--text, #0f172a);
        border: 1px solid var(--border, rgba(15, 23, 42, 0.12));
        box-shadow: 0 24px 60px rgba(0, 0, 0, 0.35);
        font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Inter, sans-serif;
      }
      @media (min-width: 720px) {
        .alle-guia-dialog {
          border-radius: 24px;
        }
      }
      .alle-guia-header {
        display: flex;
        align-items: flex-start;
        justify-content: space-between;
        gap: 12px;
        padding: 16px 18px;
        border-bottom: 1px solid var(--border, rgba(15, 23, 42, 0.1));
      }
      .alle-guia-header h2 {
        font-size: 16px;
        font-weight: 900;
        margin: 0;
        line-height: 1.25;
      }
      .alle-guia-header p {
        font-size: 12px;
        color: var(--muted, #475569);
        margin: 3px 0 0;
      }
      .alle-guia-close {
        cursor: pointer;
        width: 34px;
        height: 34px;
        border-radius: 10px;
        border: 1px solid var(--border, rgba(15, 23, 42, 0.12));
        background: transparent;
        color: inherit;
        font-size: 20px;
        font-weight: 700;
        line-height: 1;
        flex-shrink: 0;
      }
      .alle-guia-close:hover {
        border-color: #eab308;
        color: #eab308;
      }
      .alle-guia-body {
        overflow-y: auto;
        overscroll-behavior: contain;
        padding: 16px 18px 22px;
        display: flex;
        flex-direction: column;
        justify-content: flex-start;
        gap: 12px;
      }
      .alle-guia-video-bar {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 10px;
        flex-wrap: wrap;
        padding: 10px 12px;
        border-radius: 14px;
        border: 1px solid var(--ag-border);
        background: var(--ag-card);
      }
      .alle-guia-video-btn {
        text-decoration: none;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        gap: 7px;
        width: 100%;
        padding: 9px 14px;
        border-radius: 11px;
        background: #10b981;
        color: #ffffff;
        font-size: 12.5px;
        font-weight: 800;
        transition: opacity 0.15s ease, transform 0.15s ease;
      }
      .alle-guia-video-btn:hover {
        opacity: 0.94;
        transform: translateY(-1px);
      }
      .alle-guia-video-soon {
        font-size: 12px;
        font-weight: 700;
        color: var(--ag-muted);
        display: inline-flex;
        align-items: center;
        gap: 6px;
        margin: 0;
      }

      /* Variáveis internas do componente (adapta-se ao modo modal claro/escuro e ao modo bot) */
      .alle-guia-wrap {
        --ag-card: var(--surface, rgba(255, 255, 255, 0.92));
        --ag-card-done: rgba(16, 185, 129, 0.08);
        --ag-border: var(--border, rgba(15, 23, 42, 0.12));
        --ag-text: var(--text, #0f172a);
        --ag-muted: var(--muted, #475569);
        --ag-input-bg: var(--code-bg, #f1f5f9);
        --ag-green: #10b981;
        --ag-gold: #eab308;
        display: flex;
        flex-direction: column;
        gap: 12px;
        color: var(--ag-text);
      }
      .alle-guia-wrap.alle-guia-bot {
        --ag-card: #0f172a;
        --ag-card-done: rgba(16, 185, 129, 0.12);
        --ag-border: rgba(148, 163, 184, 0.22);
        --ag-text: #f8fafc;
        --ag-muted: #94a3b8;
        --ag-input-bg: #1e293b;
      }

      .alle-guia-progress-row {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 8px;
        flex-wrap: wrap;
        font-size: 12px;
        font-weight: 700;
        color: var(--ag-muted);
      }
      .alle-guia-pill {
        display: inline-flex;
        align-items: center;
        gap: 6px;
        padding: 4px 10px;
        border-radius: 999px;
        background: rgba(16, 185, 129, 0.15);
        color: #059669;
        font-size: 11px;
        font-weight: 800;
      }
      html.dark .alle-guia-pill,
      .alle-guia-bot .alle-guia-pill {
        color: #34d399;
      }

      .alle-guia-step {
        border: 1px solid var(--ag-border);
        background: var(--ag-card);
        border-radius: 16px;
        padding: 13px 14px;
        display: flex;
        flex-direction: column;
        gap: 10px;
        transition: border-color 0.2s ease, background-color 0.2s ease;
      }
      .alle-guia-step.is-done {
        border-color: rgba(16, 185, 129, 0.55);
        background: var(--ag-card-done);
      }
      .alle-guia-step.is-speaking {
        border-color: #eab308;
        box-shadow: 0 0 0 2px rgba(234, 179, 8, 0.25);
      }
      .alle-guia-audio-bar {
        position: sticky;
        top: 0;
        z-index: 5;
        display: flex;
        flex-direction: column;
        gap: 8px;
        padding: 10px 12px;
        border-radius: 14px;
        border: 1px solid var(--ag-border);
        background: var(--surface-strong, var(--ag-card));
        box-shadow: 0 6px 18px rgba(15, 23, 42, 0.10);
      }
      .alle-guia-audio-title {
        font-size: 12px;
        font-weight: 800;
        color: var(--ag-text);
        display: flex;
        align-items: center;
        gap: 6px;
        margin: 0;
      }
      .alle-guia-audio-controls {
        display: flex;
        align-items: center;
        gap: 8px;
        flex-wrap: wrap;
      }
      .alle-guia-bot .alle-guia-audio-bar {
        background: #0f172a;
      }
      .alle-guia-audio-btn {
        cursor: pointer;
        border: 1px solid transparent;
        border-radius: 10px;
        padding: 8px 11px;
        font-size: 12px;
        font-weight: 800;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        gap: 6px;
        transition: transform 0.15s ease, opacity 0.15s ease, background-color 0.15s ease;
      }
      .alle-guia-audio-btn:hover {
        transform: translateY(-1px);
      }
      .alle-guia-audio-play {
        flex: 1;
        min-width: 135px;
        background: #eab308;
        color: #0f172a;
      }
      .alle-guia-audio-play.is-paused {
        background: #10b981;
        color: #ffffff;
      }
      .alle-guia-audio-next {
        background: var(--ag-input-bg);
        border-color: var(--ag-border);
        color: var(--ag-text);
      }
      .alle-guia-audio-next:hover {
        border-color: #eab308;
      }
      .alle-guia-audio-stop {
        background: rgba(239, 68, 68, 0.14);
        border-color: rgba(239, 68, 68, 0.35);
        color: #dc2626;
      }
      html.dark .alle-guia-audio-stop,
      .alle-guia-bot .alle-guia-audio-stop {
        color: #fca5a5;
      }
      .alle-guia-step-top {
        display: flex;
        align-items: flex-start;
        justify-content: space-between;
        gap: 8px;
      }
      .alle-guia-step-speak {
        cursor: pointer;
        border: 1px solid var(--ag-border);
        background: var(--ag-input-bg);
        color: var(--ag-text);
        width: 30px;
        height: 30px;
        border-radius: 9px;
        font-size: 13px;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        flex-shrink: 0;
        transition: border-color 0.15s ease, background-color 0.15s ease, transform 0.15s ease;
      }
      .alle-guia-step-speak:hover,
      .alle-guia-step-speak.is-active {
        border-color: #eab308;
        background: rgba(234, 179, 8, 0.22);
        transform: translateY(-1px);
      }
      .alle-guia-hidden {
        display: none !important;
      }
      .alle-guia-step-head {
        display: flex;
        align-items: flex-start;
        gap: 10px;
        cursor: pointer;
        user-select: none;
      }
      .alle-guia-checkbox {
        width: 18px;
        height: 18px;
        margin-top: 2px;
        accent-color: #10b981;
        cursor: pointer;
        flex-shrink: 0;
      }
      .alle-guia-step-title {
        font-size: 13.5px;
        font-weight: 800;
        line-height: 1.3;
        color: var(--ag-text);
      }
      .alle-guia-step-num {
        display: inline-block;
        font-size: 10px;
        font-weight: 900;
        text-transform: uppercase;
        letter-spacing: 0.04em;
        padding: 2px 7px;
        border-radius: 999px;
        background: rgba(234, 179, 8, 0.18);
        color: #b45309;
        margin-right: 6px;
      }
      html.dark .alle-guia-step-num,
      .alle-guia-bot .alle-guia-step-num {
        color: #fde047;
      }
      .alle-guia-step-text {
        font-size: 12.5px;
        line-height: 1.45;
        color: var(--ag-text);
        margin: 0;
      }
      .alle-guia-step-tip {
        font-size: 11.5px;
        line-height: 1.45;
        color: var(--ag-muted);
        margin: 0;
      }

      .alle-guia-form {
        display: grid;
        grid-template-columns: 1fr;
        gap: 8px;
      }
      @media (min-width: 560px) {
        .alle-guia-form {
          grid-template-columns: 1fr 1fr;
        }
        .alle-guia-form .ag-span-2 {
          grid-column: 1 / -1;
        }
      }
      .alle-guia-bot .alle-guia-form {
        grid-template-columns: 1fr;
      }
      .alle-guia-bot .alle-guia-form .ag-span-2 {
        grid-column: auto;
      }

      .alle-guia-input {
        width: 100%;
        padding: 9px 11px;
        border-radius: 10px;
        border: 1px solid var(--ag-border);
        background: var(--ag-input-bg);
        color: var(--ag-text);
        font-size: 12.5px;
        font-family: inherit;
        outline: none;
      }
      .alle-guia-input:focus {
        border-color: #eab308;
      }

      .alle-guia-preview-box {
        border-radius: 12px;
        border: 1px solid var(--ag-border);
        background: var(--ag-input-bg);
        padding: 10px 11px;
        display: flex;
        flex-direction: column;
        gap: 8px;
      }
      .alle-guia-preview-label {
        font-size: 11px;
        font-weight: 800;
        color: var(--ag-muted);
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 8px;
      }
      .alle-guia-pre {
        margin: 0;
        white-space: pre-wrap;
        word-break: break-word;
        font-family: inherit;
        font-size: 12px;
        line-height: 1.45;
        color: var(--ag-text);
      }

      .alle-guia-actions {
        display: flex;
        flex-wrap: wrap;
        gap: 8px;
      }
      .alle-guia-btn {
        cursor: pointer;
        border: 1px solid var(--ag-border);
        background: var(--ag-input-bg);
        color: var(--ag-text);
        font-size: 12px;
        font-weight: 800;
        padding: 8px 12px;
        border-radius: 10px;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        gap: 6px;
        flex: 1;
        min-width: 135px;
        transition: transform 0.15s ease, opacity 0.15s ease, border-color 0.15s ease;
      }
      .alle-guia-btn:hover {
        transform: translateY(-1px);
        border-color: #eab308;
      }
      .alle-guia-btn-gold {
        background: #eab308;
        border-color: transparent;
        color: #0f172a;
      }
      .alle-guia-btn-green {
        background: #10b981;
        border-color: transparent;
        color: #ffffff;
      }
      .alle-guia-btn-reset {
        flex: 0 0 auto;
        min-width: auto;
        padding: 4px 10px;
        font-size: 11px;
      }
    `;
    document.head.appendChild(style);
  }

  function montarHtmlGuia(opcoes = {}) {
    injetarEstilosGuia();
    const modo = opcoes.modo === "bot" ? "bot" : "modal";
    const uid = `ag_${Math.random().toString(36).slice(2, 8)}`;
    const checks = lerChecks();
    const inicial = gerarCopies("", "", "");
    const concluidos = PASSOS_GUIA.filter((p) => checks[p.id]).length;

    const passosHtml = PASSOS_GUIA.map((p) => {
      const checked = !!checks[p.id];
      const blocoGerador = p.temGerador ? `
        <div class="alle-guia-form">
          <input type="text" class="alle-guia-input" data-ag-field="nome" placeholder="Nome do produto (ex.: Gloss Fran)" />
          <input type="text" class="alle-guia-input" data-ag-field="preco" placeholder="Preço / desconto (ex.: R$ 29,74 • 40% OFF)" />
          <input type="url" class="alle-guia-input ag-span-2" data-ag-field="link" placeholder="Cole o link de afiliado (ex.: https://meli.la/...)" />
        </div>

        <div class="alle-guia-preview-box">
          <div class="alle-guia-preview-label">
            <span>💬 Versão para Grupos</span>
          </div>
          <pre class="alle-guia-pre" data-ag-out="grupos">${escaparHtml(inicial.grupos)}</pre>
        </div>

        <div class="alle-guia-preview-box">
          <div class="alle-guia-preview-label">
            <span>📱 Versão para Status / Stories</span>
          </div>
          <pre class="alle-guia-pre" data-ag-out="status">${escaparHtml(inicial.status)}</pre>
        </div>

        <div class="alle-guia-actions">
          <button type="button" class="alle-guia-btn alle-guia-btn-gold" data-ag-copy="grupos">📋 Copiar Copy (Grupos)</button>
          <button type="button" class="alle-guia-btn alle-guia-btn-green" data-ag-copy="status">📱 Copiar Copy (Status)</button>
          <button type="button" class="alle-guia-btn" data-ag-copy="comandoIA">🤖 Copiar comando para IA</button>
        </div>
      ` : "";

      const blocoPromptImagem = p.temPromptImagem ? `
        <div class="alle-guia-actions">
          <button type="button" class="alle-guia-btn alle-guia-btn-gold" data-ag-copy="promptImagem">🎨 Copiar Prompt de Imagem</button>
        </div>
      ` : "";

      const btnAudioPasso = suportaVoz()
        ? `<button type="button" class="alle-guia-step-speak" data-ag-speak-step="${p.id}" title="Ouvir Passo ${p.numero}" aria-label="Ouvir Passo ${p.numero}">🔊</button>`
        : "";

      return `
        <div class="alle-guia-step ${checked ? "is-done" : ""}" data-ag-step="${p.id}">
          <div class="alle-guia-step-top">
            <label class="alle-guia-step-head">
              <input type="checkbox" class="alle-guia-checkbox" data-ag-check="${p.id}" ${checked ? "checked" : ""} />
              <span class="alle-guia-step-title">
                <span class="alle-guia-step-num">Passo ${p.numero}</span>${escaparHtml(p.titulo)}
              </span>
            </label>
            ${btnAudioPasso}
          </div>
          <p class="alle-guia-step-text">${escaparHtml(p.resumo)}</p>
          <p class="alle-guia-step-tip">💡 ${escaparHtml(p.dica)}</p>
          ${blocoGerador}
          ${blocoPromptImagem}
        </div>
      `;
    }).join("");

    const blocoAudioHtml = suportaVoz()
      ? `
        <div class="alle-guia-audio-bar" data-ag-audio-bar>
          <p class="alle-guia-audio-title">🎙️ Assistente Virtual do Portal Alle Bot</p>
          <div class="alle-guia-audio-controls">
            <button type="button" class="alle-guia-audio-btn alle-guia-audio-play" data-ag-audio-toggle>🔊 Ouvir guia</button>
            <button type="button" class="alle-guia-audio-btn alle-guia-audio-next alle-guia-hidden" data-ag-audio-next>⏭ Próximo passo</button>
            <button type="button" class="alle-guia-audio-btn alle-guia-audio-stop alle-guia-hidden" data-ag-audio-stop>⏹ Parar</button>
          </div>
        </div>
      `
      : "";

    const videoUrl = String(TUTORIAL_VIDEO_URL || "").trim();
    const blocoVideoHtml = videoUrl
      ? `
        <div class="alle-guia-video-bar">
          <a href="${escaparHtml(videoUrl)}" target="_blank" rel="noopener noreferrer" class="alle-guia-video-btn" data-ag-video-link>
            <span>▶ Assistir vídeo de publicação</span>
          </a>
        </div>
      `
      : `
        <div class="alle-guia-video-bar">
          <p class="alle-guia-video-soon">▶ Vídeo em breve — siga os 4 passos abaixo</p>
        </div>
      `;

    return `
      <div class="alle-guia-wrap ${modo === "bot" ? "alle-guia-bot" : ""}" id="${uid}" data-alle-guia-root="true">
        ${blocoAudioHtml}
        ${blocoVideoHtml}
        <div class="alle-guia-progress-row">
          <span class="alle-guia-pill" data-ag-progress>✅ ${concluidos}/${PASSOS_GUIA.length} passos concluídos</span>
          <button type="button" class="alle-guia-btn alle-guia-btn-reset" data-ag-reset>↺ Zerar passos</button>
        </div>
        ${passosHtml}
      </div>
    `;
  }

  function atualizarContador(rootEl) {
    const checks = lerChecks();
    const total = PASSOS_GUIA.length;
    const feitos = PASSOS_GUIA.filter((p) => checks[p.id]).length;
    const pill = rootEl.querySelector("[data-ag-progress]");
    if (pill) {
      pill.textContent = feitos === total
        ? `🎉 ${feitos}/${total} passos concluídos!`
        : `✅ ${feitos}/${total} passos concluídos`;
    }
  }

  function ligarEventosGuia(rootEl) {
    if (!rootEl || rootEl.dataset.agBound === "true") return;
    rootEl.dataset.agBound = "true";

    const getValores = () => {
      const nome = rootEl.querySelector('[data-ag-field="nome"]')?.value || "";
      const preco = rootEl.querySelector('[data-ag-field="preco"]')?.value || "";
      const link = rootEl.querySelector('[data-ag-field="link"]')?.value || "";
      return gerarCopies(nome, preco, link);
    };

    const atualizarPreviews = () => {
      const { grupos, status } = getValores();
      const outGrupos = rootEl.querySelector('[data-ag-out="grupos"]');
      const outStatus = rootEl.querySelector('[data-ag-out="status"]');
      if (outGrupos) outGrupos.textContent = grupos;
      if (outStatus) outStatus.textContent = status;
    };

    rootEl.addEventListener("input", (e) => {
      if (e.target.matches("[data-ag-field]")) {
        atualizarPreviews();
      }
    });

    rootEl.addEventListener("change", (e) => {
      const cb = e.target.closest("[data-ag-check]");
      if (!cb) return;
      const id = cb.dataset.agCheck;
      const checks = lerChecks();
      checks[id] = cb.checked;
      salvarChecks(checks);
      cb.closest("[data-ag-step]")?.classList.toggle("is-done", cb.checked);
      atualizarContador(rootEl);
    });

    rootEl.addEventListener("click", (e) => {
      const btnAudioToggle = e.target.closest("[data-ag-audio-toggle]");
      if (btnAudioToggle) {
        alternarNarracaoCompleta(rootEl);
        return;
      }

      const btnAudioNext = e.target.closest("[data-ag-audio-next]");
      if (btnAudioNext) {
        avancarProximoPasso(rootEl);
        return;
      }

      const btnAudioStop = e.target.closest("[data-ag-audio-stop]");
      if (btnAudioStop) {
        pararNarracao();
        return;
      }

      const btnSpeakStep = e.target.closest("[data-ag-speak-step]");
      if (btnSpeakStep) {
        narrarPassoIsolado(rootEl, btnSpeakStep.dataset.agSpeakStep);
        return;
      }

      const linkVideo = e.target.closest("[data-ag-video-link]");
      if (linkVideo) {
        pararNarracao();
        return;
      }

      const btnReset = e.target.closest("[data-ag-reset]");
      if (btnReset) {
        salvarChecks({});
        rootEl.querySelectorAll("[data-ag-check]").forEach((cb) => {
          cb.checked = false;
          cb.closest("[data-ag-step]")?.classList.remove("is-done");
        });
        atualizarContador(rootEl);
        return;
      }

      const btnCopy = e.target.closest("[data-ag-copy]");
      if (!btnCopy) return;
      const tipo = btnCopy.dataset.agCopy;
      const copies = getValores();
      if (tipo === "grupos") {
        copiarParaClipboard(copies.grupos, btnCopy, "✅ Copiado!");
      } else if (tipo === "status") {
        copiarParaClipboard(copies.status, btnCopy, "✅ Copiado!");
      } else if (tipo === "comandoIA") {
        copiarParaClipboard(copies.comandoIA, btnCopy, "✅ Comando copiado!");
      } else if (tipo === "promptImagem") {
        copiarParaClipboard(PROMPT_IMAGEM_ALLESTORE, btnCopy, "✅ Prompt copiado!");
      }
    });
  }

  function garantirModalGuia() {
    injetarEstilosGuia();
    let backdrop = document.getElementById("alleGuiaPublicacaoModal");
    if (backdrop) return backdrop;

    backdrop = document.createElement("div");
    backdrop.id = "alleGuiaPublicacaoModal";
    backdrop.className = "alle-guia-backdrop alle-guia-hidden";
    backdrop.setAttribute("role", "dialog");
    backdrop.setAttribute("aria-modal", "true");
    backdrop.setAttribute("aria-labelledby", "alleGuiaModalTitulo");

    backdrop.innerHTML = `
      <div class="alle-guia-dialog">
        <div class="alle-guia-header">
          <div>
            <h2 id="alleGuiaModalTitulo">🤖 Guia Passo a Passo de Publicação</h2>
            <p>Roteiro simples da família AlleStore — 4 passos rápidos para publicar do celular ou PC</p>
          </div>
          <button type="button" class="alle-guia-close" id="alleGuiaModalFechar" aria-label="Fechar guia">&times;</button>
        </div>
        <div class="alle-guia-body" id="alleGuiaModalBody"></div>
      </div>
    `;

    document.body.appendChild(backdrop);

    backdrop.addEventListener("click", (e) => {
      if (e.target === backdrop) fecharModalGuia();
    });
    backdrop.querySelector("#alleGuiaModalFechar")?.addEventListener("click", fecharModalGuia);

    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && !backdrop.classList.contains("alle-guia-hidden")) {
        fecharModalGuia();
      }
    });

    return backdrop;
  }

  function abrirModalGuia() {
    const backdrop = garantirModalGuia();
    const body = backdrop.querySelector("#alleGuiaModalBody");
    if (body) {
      body.innerHTML = montarHtmlGuia({ modo: "modal" });
      body.scrollTop = 0;
      const root = body.querySelector("[data-alle-guia-root]");
      ligarEventosGuia(root);
    }
    backdrop.classList.remove("alle-guia-hidden");
    document.body.style.overflow = "hidden";
    if (body) {
      requestAnimationFrame(() => {
        body.scrollTop = 0;
      });
    }
  }

  function fecharModalGuia() {
    pararNarracao();
    const backdrop = document.getElementById("alleGuiaPublicacaoModal");
    if (!backdrop) return;
    backdrop.classList.add("alle-guia-hidden");
    document.body.style.overflow = "";
  }

  window.AlleGuiaPublicacao = {
    TUTORIAL_VIDEO_URL,
    ROTEIRO_VOZ,
    GATILHOS: GATILHOS_GUIA,
    PASSOS: PASSOS_GUIA,
    PROMPT_IMAGEM: PROMPT_IMAGEM_ALLESTORE,
    suportaVoz,
    getVozAtivaInfo,
    pararNarracao,
    ehGatilhoGuia,
    gerarCopies,
    montarHtmlGuia,
    ligarEventosGuia,
    abrirModalGuia,
    fecharModalGuia
  };
})();
