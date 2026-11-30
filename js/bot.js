// ================= LÓGICA DO ALLE TECH BOT (DRAWER MULTI-LOJA) =================
const botDrawer = document.getElementById("botDrawer");
const chat = document.getElementById("chatContainer");
let botIniciado = false;

function abrirBot() {
    registrarClique("bot", "abriu_alle_bot");
    botDrawer?.classList.remove("hidden");
    document.body.style.overflow = "hidden";
    if (!botIniciado) {
        botIniciado = true;
        adicionarMsgBot(`
      <div class="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 p-4 rounded-2xl rounded-tl-sm shadow-sm space-y-2.5 text-sm">
        <p class="font-bold">Fala! Bem-vindo ao Alle Tech Bot 🤖</p>
        <p class="text-slate-600 dark:text-slate-300 text-xs leading-relaxed">Busco achados reais no Mercado Livre, Magalu, Shopee e Amazon. Digite o que procura ou toque nos atalhos abaixo!</p>
        <a href="${WA_URL}" onclick="registrarClique('whatsapp', 'bot_boas_vindas')" target="_blank" rel="noopener noreferrer"
          class="w-full inline-flex items-center justify-center gap-2 bg-green-600/15 hover:bg-green-600/25 border border-green-500/40 text-green-700 dark:text-green-400 font-bold text-xs py-2.5 px-3 rounded-xl transition">
          <i data-lucide="message-circle" class="w-4 h-4 shrink-0"></i>
          Precisa de ajuda pra escolher? Chame grátis no Zap!
        </a>
      </div>
    `);
    }
    setTimeout(() => document.getElementById("userInput")?.focus(), 150);
}

function fecharBot() {
    botDrawer?.classList.add("hidden");
    document.body.style.overflow = "";
}

botDrawer?.addEventListener("click", (e) => {
    if (e.target === botDrawer) fecharBot();
});

function rolarChat() {
    if (chat) chat.scrollTop = chat.scrollHeight;
}

function adicionarMsgUsuario(texto) {
    const div = document.createElement("div");
    div.className = "flex justify-end animate-fade-up";
    div.innerHTML = `
    <div class="max-w-[82%] bg-brand-yellow text-slate-950 font-semibold text-xs sm:text-sm px-4 py-2.5 rounded-2xl rounded-tr-sm shadow">
      ${escaparHtml(texto)}
    </div>
  `;
    chat.appendChild(div);
    rolarChat();
}

function mostrarDigitando() {
    const div = document.createElement("div");
    div.id = "typingIndicator";
    div.className = "flex items-start gap-2.5 animate-fade-up";
    div.innerHTML = `
    <div class="w-7 h-7 rounded-full bg-brand-yellow text-slate-950 font-black text-xs flex items-center justify-center shrink-0 mt-1">A</div>
    <div class="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 px-4 py-3 rounded-2xl rounded-tl-sm shadow-sm flex gap-1">
      <span class="w-2 h-2 rounded-full bg-slate-400 animate-bounce"></span>
      <span class="w-2 h-2 rounded-full bg-slate-400 animate-bounce" style="animation-delay: 0.15s"></span>
      <span class="w-2 h-2 rounded-full bg-slate-400 animate-bounce" style="animation-delay: 0.3s"></span>
    </div>
  `;
    chat.appendChild(div);
    rolarChat();
}

function removerDigitando() {
    document.getElementById("typingIndicator")?.remove();
}

function adicionarMsgBot(htmlConteudo) {
    const div = document.createElement("div");
    div.className = "flex items-start gap-2.5 animate-fade-up";
    div.innerHTML = `
    <div class="w-7 h-7 rounded-full bg-brand-yellow text-slate-950 font-black text-xs flex items-center justify-center shrink-0 mt-1 shadow">A</div>
    <div class="max-w-[88%] space-y-3 w-full">
      ${htmlConteudo}
    </div>
  `;
    chat.appendChild(div);
    atualizarIcones();
    rolarChat();
}

function criarCardBot(p) {
    const lojaInfo = obterInfoLoja(p);
    return `
    <article class="rounded-2xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 overflow-hidden shadow-md">
      <div class="relative h-36 bg-white p-3 flex items-center justify-center overflow-hidden">
        <span class="absolute top-2 left-2 z-20 text-[10px] font-extrabold px-2 py-0.5 rounded-md ${lojaInfo.badgeClass}">
          ${lojaInfo.nome}
        </span>
        <img src="${p.imagem}" alt="${escaparHtml(p.titulo)}" class="max-h-28 object-contain" />
      </div>
      <div class="p-3 space-y-2">
        <h3 class="font-bold text-xs sm:text-sm leading-snug">${escaparHtml(p.titulo)}</h3>
        <p class="text-[11px] text-slate-600 dark:text-slate-300 leading-relaxed bg-slate-100 dark:bg-slate-900/70 p-2 rounded-xl">
          <strong class="text-amber-600 dark:text-brand-yellow">Curadoria:</strong> ${escaparHtml(p.opiniao)}
        </p>
        <p class="text-[11px] font-bold text-amber-600 dark:text-brand-yellow">${escaparHtml(p.alerta || "")}</p>
        <a href="${p.link}" onclick="registrarClique('produto_bot', '${p.id}')" target="_blank" rel="noopener noreferrer"
          class="w-full inline-flex items-center justify-center gap-2 bg-green-600 hover:bg-green-500 text-white font-bold text-xs py-2.5 px-3 rounded-xl transition shadow">
          Ver oferta na ${lojaInfo.nome}
          <i data-lucide="external-link" class="w-3.5 h-3.5"></i>
        </a>
      </div>
    </article>
  `;
}

function responderBot(tipoOuTexto) {
    mostrarDigitando();
    setTimeout(() => {
        removerDigitando();
        const q = tipoOuTexto.toLowerCase();

        if (q === "whatsapp" || q.includes("zap") || q.includes("ajuda")) {
            adicionarMsgBot(`
        <div class="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 p-4 rounded-2xl rounded-tl-sm shadow-sm space-y-3 text-xs sm:text-sm">
          <p><strong>Se precisa de ajuda e não sabe o que comprar, ajudo grátis no Zap!!!</strong></p>
          <a href="${WA_URL}" onclick="registrarClique('whatsapp', 'bot_comando')" target="_blank" rel="noopener noreferrer"
            class="w-full inline-flex items-center justify-center gap-2 bg-green-600 hover:bg-green-500 text-white font-bold text-xs py-3 px-4 rounded-xl transition">
            <i data-lucide="message-circle" class="w-4 h-4"></i> Chamar no Zap agora
          </a>
        </div>
      `);
            return;
        }

        let encontrados = [];
        if (q === "todos" || q.includes("tudo")) {
            encontrados = PRODUTOS;
        } else if (["suplementos", "casa", "setup", "mobile", "esporte"].includes(q)) {
            encontrados = PRODUTOS.filter(p => p.categoria === q);
        } else {
            encontrados = PRODUTOS.filter(p =>
                p.titulo.toLowerCase().includes(q) ||
                (p.keywords && p.keywords.some(k => q.includes(k)))
            );
        }

        if (encontrados.length > 0) {
            const intro = `<div class="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 px-3.5 py-2.5 rounded-2xl rounded-tl-sm shadow-sm text-xs sm:text-sm">
        Separei <strong>${encontrados.length} ${encontrados.length === 1 ? "item" : "itens"}</strong> da nossa curadoria 👇
      </div>`;
            adicionarMsgBot(intro + encontrados.map(criarCardBot).join(""));
        } else {
            const zapPersonalizado = gerarLinkZap(tipoOuTexto);
            adicionarMsgBot(`
        <div class="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 p-4 rounded-2xl rounded-tl-sm shadow-sm space-y-3 text-xs sm:text-sm">
          <p>Ainda não coloquei <strong>"${escaparHtml(tipoOuTexto)}"</strong> na vitrine, mas posso garimpar pra você no Zap!</p>
          <a href="${zapPersonalizado}" onclick="registrarClique('whatsapp', 'bot_nao_encontrado')" target="_blank" rel="noopener noreferrer"
            class="w-full inline-flex items-center justify-center gap-2 bg-green-600 hover:bg-green-500 text-white font-bold text-xs py-2.5 px-4 rounded-xl transition">
            <i data-lucide="message-circle" class="w-4 h-4"></i> Pedir "${escaparHtml(tipoOuTexto)}" no Zap
          </a>
        </div>
      `);
        }
    }, 350);
}

function enviarComando(chave, label) {
    adicionarMsgUsuario(label);
    responderBot(chave);
}

document.getElementById("chatForm")?.addEventListener("submit", (e) => {
    e.preventDefault();
    const input = document.getElementById("userInput");
    const val = input.value.trim();
    if (!val) return;
    adicionarMsgUsuario(val);
    input.value = "";
    responderBot(val);
});