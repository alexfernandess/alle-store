/* ============================================================================
 * GUIA PASSO A PASSO DE PUBLICAÇÃO — ALLESTORE
 * Módulo centralizado usado tanto no Alle Bot (index.html) quanto no
 * Painel de Publicações (publicacoes.html). Zero duplicação de conteúdo.
 * Mobile-First • Tema Claro/Escuro • LGPD-safe (sem senhas ou telefones)
 * ============================================================================ */

(function () {
  const CHECK_STORAGE_KEY = "alle_guia_publicacao_checks_v1";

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
      titulo: "Gerar a Copy padrão AlleStore",
      resumo: "Preencha nome, preço/desconto e link abaixo para gerar na hora a mensagem de Grupos e a de Status — ou copie o comando pronto para IA.",
      dica: "Se quiser ajustar o tom, basta editar depois de colar no WhatsApp.",
      temGerador: true
    },
    {
      id: "passo-4",
      numero: 4,
      titulo: "Criar a imagem no padrão AlleStore",
      resumo: "Envie o print ou foto do produto para a IA junto com o prompt pronto abaixo (paleta Bento Grid, proporção 4:5 e rodapé alletechstore.com.br).",
      dica: "Ao terminar de postar, volte ao publicacoes.html e marque o item como ✅ Enviado para acompanhar o dia.",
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
      `✨ *ACHADO VERIFICADO ALLESTORE!*`,
      ``,
      `🛍️ *${nome}*`,
      `💰 Por *${preco}*`,
      ``,
      `👉 Garanta aqui: ${link}`,
      ``,
      `⚠️ _Preço e estoque sujeitos a alteração pela loja._`,
      `🌐 Mais achados em: https://alletechstore.com.br`
    ].join("\n");

    const status = `✨ *${nome}* por *${preco}*! Garanta no link verificado 👉 ${link}`;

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
        padding: 16px 18px 22px;
        display: flex;
        flex-direction: column;
        gap: 12px;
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

      return `
        <div class="alle-guia-step ${checked ? "is-done" : ""}" data-ag-step="${p.id}">
          <label class="alle-guia-step-head">
            <input type="checkbox" class="alle-guia-checkbox" data-ag-check="${p.id}" ${checked ? "checked" : ""} />
            <span class="alle-guia-step-title">
              <span class="alle-guia-step-num">Passo ${p.numero}</span>${escaparHtml(p.titulo)}
            </span>
          </label>
          <p class="alle-guia-step-text">${escaparHtml(p.resumo)}</p>
          <p class="alle-guia-step-tip">💡 ${escaparHtml(p.dica)}</p>
          ${blocoGerador}
          ${blocoPromptImagem}
        </div>
      `;
    }).join("");

    return `
      <div class="alle-guia-wrap ${modo === "bot" ? "alle-guia-bot" : ""}" id="${uid}" data-alle-guia-root="true">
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
      const root = body.querySelector("[data-alle-guia-root]");
      ligarEventosGuia(root);
    }
    backdrop.classList.remove("alle-guia-hidden");
    document.body.style.overflow = "hidden";
  }

  function fecharModalGuia() {
    const backdrop = document.getElementById("alleGuiaPublicacaoModal");
    if (!backdrop) return;
    backdrop.classList.add("alle-guia-hidden");
    document.body.style.overflow = "";
  }

  window.AlleGuiaPublicacao = {
    GATILHOS: GATILHOS_GUIA,
    PASSOS: PASSOS_GUIA,
    PROMPT_IMAGEM: PROMPT_IMAGEM_ALLESTORE,
    ehGatilhoGuia,
    gerarCopies,
    montarHtmlGuia,
    ligarEventosGuia,
    abrirModalGuia,
    fecharModalGuia
  };
})();
