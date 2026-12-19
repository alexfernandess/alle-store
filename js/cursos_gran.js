/* ============================================================================
 * Educação & Concursos (Gran Cursos • Algoritmo da Aprovação) — AlleStore
 * Carrega cursos_gran.json, renderiza o Hero Bento da Assinatura Ilimitada,
 * filtros rápidos por categoria e os 9 cursos com comportamento inteligente
 * (em_breve -> WhatsApp LGPD-safe | ativo -> link_afiliado direto).
 * ============================================================================ */

let GRAN_DATA = { assinatura_ilimitada: null, cursos: [] };
let granCategoriaAtual = "Todos";
let granHeroPaginas = [];
let granHeroPaginaAtual = 0;
let granHeroTimer = null;
let granHeroPausadoHover = false;
let granHeroPausadoManual = false;

const GRAN_CATEGORIAS = ["Todos", "Foco DF", "Nacionais", "Policiais & Bancárias"];

function escaparGranHtml(str) {
  return String(str || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function sanitizarLinkGran(url) {
  const limpa = String(url || "").trim();
  return /^https:\/\//i.test(limpa) ? limpa : "";
}

function abrirWhatsAppGranSeguro(mensagem, trackingTag = "gran_cursos") {
  if (typeof registrarClique === "function") {
    registrarClique("gran_cursos_wa", trackingTag);
  }
  if (typeof abrirContatoAlleSeguro === "function") {
    abrirContatoAlleSeguro(mensagem);
  }
}

function renderizarHeroAssinaturaGran() {
  const container = document.getElementById("granAssinaturaCard");
  const item = GRAN_DATA.assinatura_ilimitada;
  if (!container || !item) return;

  const linkAtivo = item.status === "ativo" ? sanitizarLinkGran(item.link_afiliado) : "";
  const badgesHtml = (Array.isArray(item.badges_internos) ? item.badges_internos : [])
    .map(b => `<span class="inline-flex items-center text-[11px] font-bold px-3 py-1 rounded-full bg-[#0F172A]/80 border border-slate-700/80 text-slate-200">${escaparGranHtml(b)}</span>`)
    .join("");

  const acaoHtml = linkAtivo
    ? `<a href="${linkAtivo}"
         onclick="if (typeof registrarClique === 'function') registrarClique('gran_assinatura_afiliado', '${escaparGranHtml(item.id)}')"
         target="_blank" rel="noopener noreferrer"
         class="w-full lg:w-auto inline-flex items-center justify-center gap-2 bg-[#10B981] hover:bg-emerald-500 text-white font-black text-xs sm:text-sm px-6 py-3.5 rounded-xl transition shadow-lg">
         <span>Conhecer a Assinatura Ilimitada</span>
         <i data-lucide="external-link" class="w-4 h-4 shrink-0"></i>
       </a>`
    : `<div class="flex flex-col items-stretch lg:items-end gap-2 shrink-0">
         <span class="inline-flex items-center justify-center gap-1.5 text-[10px] font-black uppercase tracking-wider px-3 py-1 rounded-full bg-[#EAB308]/15 text-[#EAB308] border border-[#EAB308]/40">
           ⏳ CONDIÇÃO ESPECIAL EM BREVE
         </span>
         <button type="button" id="btnGranAssinaturaZap"
           class="w-full lg:w-auto inline-flex items-center justify-center gap-2 bg-[#10B981] hover:bg-emerald-500 text-white font-extrabold text-xs sm:text-sm px-5 py-3 rounded-xl transition shadow-lg">
           <i data-lucide="message-circle" class="w-4 h-4 shrink-0"></i>
           <span>Quero ser avisado no WhatsApp</span>
         </button>
       </div>`;

  container.innerHTML = `
    <div class="relative overflow-hidden rounded-2xl bg-gradient-to-br from-[#1E293B] via-[#1E293B] to-[#0F172A] border border-[#EAB308]/60 shadow-xl p-5 sm:p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-5">
      <div class="absolute -right-12 -top-12 w-48 h-48 bg-[#EAB308]/10 rounded-full blur-3xl pointer-events-none"></div>
      <div class="relative z-10 space-y-3 max-w-2xl">
        <span class="inline-flex items-center gap-1.5 text-[10px] font-black uppercase tracking-wider px-3 py-1 rounded-full bg-[#EAB308] text-slate-950 shadow">
          ⭐ ${escaparGranHtml(item.badge || "CARRO-CHEFE • MAIS DESEJADA")}
        </span>
        <h3 class="text-xl sm:text-2xl font-black tracking-tight text-white leading-tight">
          ${escaparGranHtml(item.titulo)}
        </h3>
        <p class="text-xs sm:text-sm text-slate-300 leading-relaxed">
          ${escaparGranHtml(item.subtitulo)}
        </p>
        ${badgesHtml ? `<div class="flex flex-wrap gap-2 pt-1">${badgesHtml}</div>` : ""}
      </div>
      <div class="relative z-10 shrink-0">
        ${acaoHtml}
      </div>
    </div>
  `;

  const btnAssinatura = document.getElementById("btnGranAssinaturaZap");
  if (btnAssinatura) {
    btnAssinatura.addEventListener("click", () => {
      abrirWhatsAppGranSeguro(
        "Olá, Alle! Quero saber das condições especiais da Assinatura Ilimitada do Gran Cursos pelo portal alletechstore.com.br.",
        "assinatura_ilimitada"
      );
    });
  }
}

function definirCategoriaGran(cat) {
  granCategoriaAtual = cat || "Todos";
  renderizarFiltrosGran();
  renderizarCardsCursosGran();
}

function renderizarFiltrosGran() {
  const el = document.getElementById("granFiltrosAbas");
  if (!el) return;

  el.innerHTML = GRAN_CATEGORIAS.map((cat) => {
    const ativo = granCategoriaAtual === cat;
    const qtd = cat === "Todos"
      ? GRAN_DATA.cursos.length
      : GRAN_DATA.cursos.filter(c => c.categoria === cat).length;
    const classes = ativo
      ? "bg-[#EAB308] text-slate-950 border-[#EAB308] shadow-sm"
      : "bg-[#1E293B] text-slate-200 border-slate-700 hover:border-[#EAB308]/60 hover:text-white";
    return `
      <button type="button"
        onclick="definirCategoriaGran('${escaparGranHtml(cat)}')"
        class="shrink-0 px-3.5 py-1.5 rounded-full text-xs font-extrabold border transition ${classes}">
        ${escaparGranHtml(cat)} (${qtd})
      </button>
    `;
  }).join("");
}

function obterCorBadgeGran(categoria) {
  if (categoria === "Foco DF") return "bg-[#EAB308]/15 text-[#EAB308] border-[#EAB308]/35";
  if (categoria === "Policiais & Bancárias") return "bg-[#10B981]/15 text-[#10B981] border-[#10B981]/35";
  return "bg-sky-500/15 text-sky-300 border-sky-400/35";
}

function renderizarCardsCursosGran() {
  const grid = document.getElementById("granCursosGrid");
  if (!grid) return;

  const lista = granCategoriaAtual === "Todos"
    ? GRAN_DATA.cursos
    : GRAN_DATA.cursos.filter(c => c.categoria === granCategoriaAtual);

  grid.innerHTML = lista.map((curso) => {
    const linkAtivo = curso.status === "ativo" ? sanitizarLinkGran(curso.link_afiliado) : "";
    const corBadge = obterCorBadgeGran(curso.categoria);

    const botaoHtml = linkAtivo
      ? `<a href="${linkAtivo}"
           onclick="if (typeof registrarClique === 'function') registrarClique('gran_curso_afiliado', '${escaparGranHtml(curso.id)}')"
           target="_blank" rel="noopener noreferrer"
           class="w-full inline-flex items-center justify-center gap-1.5 bg-[#10B981] hover:bg-emerald-500 text-white font-extrabold text-xs py-2.5 px-3 rounded-xl transition shadow-sm">
           <span>Acessar curso no Gran</span>
           <i data-lucide="external-link" class="w-3.5 h-3.5 shrink-0"></i>
         </a>`
      : `<button type="button"
           data-gran-curso-id="${escaparGranHtml(curso.id)}"
           data-gran-curso-titulo="${escaparGranHtml(curso.titulo)}"
           class="btn-gran-curso-avise w-full inline-flex items-center justify-center gap-1.5 bg-[#0F172A] hover:bg-[#10B981] text-[#10B981] hover:text-white border border-[#10B981]/45 font-extrabold text-xs py-2.5 px-3 rounded-xl transition">
           <i data-lucide="message-circle" class="w-3.5 h-3.5 shrink-0"></i>
           <span>Me avise no WhatsApp</span>
         </button>`;

    return `
      <article class="rounded-2xl bg-[#1E293B]/90 backdrop-blur border border-slate-700/80 hover:border-[#EAB308]/50 p-4 sm:p-5 flex flex-col justify-between gap-4 transition shadow-md">
        <div class="space-y-2.5">
          <div class="flex items-center justify-between gap-2 flex-wrap">
            <span class="text-[10px] font-black uppercase tracking-wider px-2.5 py-0.5 rounded-full border ${corBadge}">
              ${escaparGranHtml(curso.badge)}
            </span>
            <span class="text-[10px] font-bold text-slate-400">
              ${escaparGranHtml(curso.categoria)}
            </span>
          </div>
          <h4 class="text-sm sm:text-base font-black text-white leading-snug">
            ${escaparGranHtml(curso.titulo)}
          </h4>
          <p class="text-xs font-extrabold text-[#10B981]">
            ${escaparGranHtml(curso.destaque_preco)}
          </p>
        </div>
        <div class="pt-2 border-t border-slate-700/70">
          ${botaoHtml}
        </div>
      </article>
    `;
  }).join("");

  grid.querySelectorAll(".btn-gran-curso-avise").forEach((btn) => {
    btn.addEventListener("click", () => {
      const titulo = btn.dataset.granCursoTitulo || "Gran Cursos";
      const id = btn.dataset.granCursoId || "curso";
      abrirWhatsAppGranSeguro(
        `Olá, Alle! Tenho interesse no curso ${titulo} do Gran Cursos pelo portal alletechstore.com.br.`,
        id
      );
    });
  });

  if (typeof atualizarIcones === "function") {
    atualizarIcones();
  }
}

function vincularBotoesProvocativosGran() {
  const msgProvocativa = "Olá, Alle! Vim pela área de Educação & Concursos do portal alletechstore.com.br. Estou estudando para o concurso: ";
  ["btnGranPedirCursoZap", "btnGranHeroPedirCursoZap"].forEach((id) => {
    const btn = document.getElementById(id);
    if (btn && btn.dataset.granBound !== "1") {
      btn.dataset.granBound = "1";
      btn.addEventListener("click", () => {
        abrirWhatsAppGranSeguro(msgProvocativa, id);
      });
    }
  });
}

function montarPaginasGranHero(cursos) {
  const paginas = [];
  for (let i = 0; i < cursos.length; i += 6) {
    paginas.push(cursos.slice(i, i + 6));
  }
  return paginas;
}

function renderizarPaginaGranHero() {
  const grid = document.getElementById("granHeroMiniGrid");
  const controles = document.getElementById("granHeroControles");
  const sub = document.getElementById("granHeroSubtitulo");
  if (!grid || granHeroPaginas.length === 0) return;

  const itens = granHeroPaginas[granHeroPaginaAtual] || [];
  if (sub) {
    sub.innerHTML = `Curadoria <strong class="text-[#EAB308]">Algoritmo da Aprovação</strong> • ${GRAN_DATA.cursos.length} cursos (${granHeroPaginaAtual + 1}/${granHeroPaginas.length})`;
  }

  if (controles && granHeroPaginas.length > 1) {
    controles.innerHTML = `
      <button type="button" onclick="mudarPaginaGranHero(-1, true)" aria-label="Cursos anteriores"
        class="w-5 h-5 rounded-md bg-white/15 hover:bg-[#EAB308] hover:text-slate-950 text-white flex items-center justify-center text-xs font-black transition">‹</button>
      <div class="flex items-center gap-1 px-0.5">
        ${granHeroPaginas.map((_, idx) => `
          <button type="button" onclick="irParaPaginaGranHero(${idx}, true)" aria-label="Página ${idx + 1} de cursos"
            class="h-1.5 rounded-full transition-all ${idx === granHeroPaginaAtual ? "w-3.5 bg-[#EAB308]" : "w-1.5 bg-white/35 hover:bg-white/60"}"></button>
        `).join("")}
      </div>
      <button type="button" onclick="mudarPaginaGranHero(1, true)" aria-label="Próximos cursos"
        class="w-5 h-5 rounded-md bg-white/15 hover:bg-[#EAB308] hover:text-slate-950 text-white flex items-center justify-center text-xs font-black transition">›</button>
    `;
  }

  grid.classList.remove("animate-fade-up");
  void grid.offsetWidth;
  grid.classList.add("animate-fade-up");

  grid.innerHTML = itens.map((c) => {
    const tituloCurto = String(c.titulo || "").split("–")[0].trim();
    return `
      <a href="#educacao-concursos"
        onclick="definirCategoriaGran('${escaparGranHtml(c.categoria)}')"
        class="block rounded-xl bg-[#0F172A]/70 hover:bg-[#0F172A] border border-white/10 hover:border-[#EAB308]/55 p-2 space-y-0.5 transition">
        <span class="block font-black text-white leading-tight truncate">${escaparGranHtml(tituloCurto)}</span>
        <span class="block text-[#10B981] font-bold leading-tight truncate">${escaparGranHtml(c.destaque_preco)}</span>
      </a>
    `;
  }).join("");
}

function mudarPaginaGranHero(delta, manual = false) {
  if (granHeroPaginas.length <= 1) return;
  if (manual) {
    granHeroPausadoManual = true;
    clearInterval(granHeroTimer);
  }
  granHeroPaginaAtual = (granHeroPaginaAtual + delta + granHeroPaginas.length) % granHeroPaginas.length;
  renderizarPaginaGranHero();
}

function irParaPaginaGranHero(idx, manual = false) {
  if (granHeroPaginas.length <= 1) return;
  if (manual) {
    granHeroPausadoManual = true;
    clearInterval(granHeroTimer);
  }
  granHeroPaginaAtual = (idx + granHeroPaginas.length) % granHeroPaginas.length;
  renderizarPaginaGranHero();
}

function iniciarCarrosselGranHero() {
  granHeroPaginas = montarPaginasGranHero(GRAN_DATA.cursos);
  granHeroPaginaAtual = 0;
  granHeroPausadoManual = false;
  clearInterval(granHeroTimer);
  renderizarPaginaGranHero();

  const cardEl = document.getElementById("bentoLojasCard");
  if (cardEl && cardEl.dataset.granHoverBound !== "1") {
    cardEl.dataset.granHoverBound = "1";
    cardEl.addEventListener("mouseenter", () => { granHeroPausadoHover = true; });
    cardEl.addEventListener("mouseleave", () => { granHeroPausadoHover = false; });
  }

  if (granHeroPaginas.length > 1) {
    granHeroTimer = setInterval(() => {
      if (granHeroPausadoHover || granHeroPausadoManual) return;
      mudarPaginaGranHero(1, false);
    }, 6500);
  }
}

async function inicializarSecaoGranCursos() {
  vincularBotoesProvocativosGran();
  try {
    const resp = await fetch(`cursos_gran.json?v=${Date.now()}`);
    if (!resp.ok) throw new Error("Falha ao carregar cursos_gran.json");
    const dados = await resp.json();
    GRAN_DATA = {
      assinatura_ilimitada: dados?.assinatura_ilimitada || null,
      cursos: Array.isArray(dados?.cursos) ? dados.cursos : []
    };
    iniciarCarrosselGranHero();
    renderizarHeroAssinaturaGran();
    renderizarFiltrosGran();
    renderizarCardsCursosGran();
  } catch (err) {
    console.error("Erro ao carregar cursos do Gran:", err);
  }
}

document.addEventListener("DOMContentLoaded", inicializarSecaoGranCursos);
