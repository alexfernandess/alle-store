// ================= REDE DE AMIGOS — ANÚNCIOS VERIFICADOS (ZERO-BUILD) =================
// Número do administrador codificado em Base64 (nunca armazenar telefone em texto plano)
const ADMIN_WHATSAPP_B64 = "NTU2MTk4MTcwMDAwNQ==";
const MENSAGEM_CAPTACAO_PADRAO = "Olá Alex! Vi a seção Rede de Amigos na Alle Store e quero saber como divulgar um anúncio verificado.";

function escaparTextoAnuncio(str) {
  return String(str || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function sanitizarImagemAnuncio(url) {
  const limpa = String(url || "").trim();
  if (/^(https?:\/\/|\/|\.\/|img\/|assets\/)/i.test(limpa)) return limpa;
  return "https://via.placeholder.com/800x500?text=Alle+Store";
}

function mostrarAvisoRedeAmigos(texto) {
  let toast = document.getElementById("redeAmigosToast");
  if (!toast) {
    toast = document.createElement("div");
    toast.id = "redeAmigosToast";
    toast.className = "fixed bottom-6 left-1/2 -translate-x-1/2 z-50 px-4 py-2.5 rounded-xl bg-slate-900 text-white text-xs font-bold shadow-2xl border border-slate-700 transition-opacity duration-200";
    document.body.appendChild(toast);
  }
  toast.textContent = texto;
  toast.classList.remove("hidden", "opacity-0");
  clearTimeout(mostrarAvisoRedeAmigos._t);
  mostrarAvisoRedeAmigos._t = setTimeout(() => {
    toast.classList.add("opacity-0");
    setTimeout(() => toast.classList.add("hidden"), 220);
  }, 3000);
}

// Decodifica o WhatsApp Base64 apenas no clique do usuário (sem expor telefone em href estático)
function abrirWhatsAppCodificado(b64, mensagem) {
  if (!b64 || b64 === "SEU_ADMIN_WHATSAPP_B64") {
    const sec = document.getElementById("rede-amigos");
    if (sec) sec.scrollIntoView({ behavior: "smooth" });
    mostrarAvisoRedeAmigos("Contato em atualização. Tente novamente em instantes.");
    return;
  }

  try {
    const numero = atob(String(b64).trim()).replace(/\D/g, "");
    if (!numero || numero.length < 10) {
      throw new Error("Número inválido");
    }
    const url = `https://api.whatsapp.com/send?phone=${numero}&text=${encodeURIComponent(mensagem || "")}`;
    if (typeof registrarClique === "function") {
      registrarClique("rede_amigos_whatsapp", "clique_contato");
    }
    window.open(url, "_blank", "noopener,noreferrer");
  } catch (err) {
    const sec = document.getElementById("rede-amigos");
    if (sec) sec.scrollIntoView({ behavior: "smooth" });
    mostrarAvisoRedeAmigos("Não foi possível abrir o WhatsApp agora.");
  }
}

function atualizarIconesSeguro() {
  if (window.lucide && typeof window.lucide.createIcons === "function") {
    window.lucide.createIcons();
  }
}

// ================= RENDERIZAÇÃO DO HERO VERTICAL (BENTO GRID COM GUIAS + ROTAÇÃO INTELIGENTE) + SEÇÃO #rede-amigos =================
let anuncioDestaqueHero = null;
let abaHeroRedeAmigos = "anuncios";
let heroAnunciosLista = [];
let heroAnuncioIndice = 0;
let heroSlidesUnificados = [];
let heroSlideAtual = 0;
let heroAnuncioTimer = null;
let heroAnuncioPausado = false;
let heroAnuncioPausadoManual = false;

function obterSlidesAbaAtivaHero() {
  const tipoAlvo = abaHeroRedeAmigos === "parceiros" ? "parceiro" : "anuncio";
  return heroSlidesUnificados.filter(s => s.tipo === tipoAlvo);
}

function renderizarControlesTopoHero() {
  const navEl = document.getElementById("heroOportunidadesNav");
  if (!navEl) return;
  const listaAba = obterSlidesAbaAtivaHero();
  const total = listaAba.length;
  if (total <= 1) {
    navEl.innerHTML = "";
    return;
  }
  const slideAtualObj = heroSlidesUnificados[heroSlideAtual];
  let idxNaAba = listaAba.findIndex(s => slideAtualObj && s.tipo === slideAtualObj.tipo && s.dados.id === slideAtualObj.dados.id);
  if (idxNaAba < 0) idxNaAba = 0;

  navEl.innerHTML = `
    <span class="text-[10px] font-bold text-slate-300 mr-1">${idxNaAba + 1}/${total}</span>
    <button type="button" onclick="alternarSlideHeroUnificado(-1, true)" aria-label="Item anterior"
      class="w-6 h-6 rounded-md bg-white/15 hover:bg-brand-yellow hover:text-slate-950 text-white flex items-center justify-center text-xs font-black transition">‹</button>
    <div class="flex items-center gap-1 px-0.5">
      ${listaAba.map((_, idx) => `
        <button type="button" onclick="irParaItemAbaAtivaHero(${idx})" aria-label="Ver item ${idx + 1}"
          class="h-1.5 rounded-full transition-all ${idx === idxNaAba ? "w-3.5 bg-brand-yellow" : "w-1.5 bg-white/35 hover:bg-white/60"}"></button>
      `).join("")}
    </div>
    <button type="button" onclick="alternarSlideHeroUnificado(1, true)" aria-label="Próximo item"
      class="w-6 h-6 rounded-md bg-white/15 hover:bg-brand-yellow hover:text-slate-950 text-white flex items-center justify-center text-xs font-black transition">›</button>
  `;
}

function irParaItemAbaAtivaHero(idxNaAba) {
  const listaAba = obterSlidesAbaAtivaHero();
  if (listaAba.length === 0) return;
  const alvo = listaAba[(idxNaAba + listaAba.length) % listaAba.length];
  const idxGlobal = heroSlidesUnificados.findIndex(s => s.tipo === alvo.tipo && s.dados.id === alvo.dados.id);
  if (idxGlobal >= 0) exibirSlideHeroUnificado(idxGlobal);
}

function exibirSlideHeroUnificado(idx) {
  if (heroSlidesUnificados.length === 0) return;
  heroSlideAtual = (idx + heroSlidesUnificados.length) % heroSlidesUnificados.length;
  const slide = heroSlidesUnificados[heroSlideAtual];
  if (slide.tipo === "parceiro") {
    abaHeroRedeAmigos = "parceiros";
    atualizarEstiloAbasHero();
    renderizarHeroParceiro(slide.dados);
  } else {
    abaHeroRedeAmigos = "anuncios";
    heroAnuncioIndice = heroAnunciosLista.findIndex(a => a.id === slide.dados.id);
    if (heroAnuncioIndice < 0) heroAnuncioIndice = 0;
    atualizarEstiloAbasHero();
    renderizarHeroRedeAmigos(slide.dados);
  }
  renderizarControlesTopoHero();
}

function alternarSlideHeroUnificado(delta, interacaoManual = false) {
  const listaAba = obterSlidesAbaAtivaHero();
  if (listaAba.length <= 1) return;
  if (interacaoManual) {
    heroAnuncioPausadoManual = true;
    clearInterval(heroAnuncioTimer);
  }
  const slideAtualObj = heroSlidesUnificados[heroSlideAtual];
  let idxNaAba = listaAba.findIndex(s => slideAtualObj && s.tipo === slideAtualObj.tipo && s.dados.id === slideAtualObj.dados.id);
  if (idxNaAba < 0) idxNaAba = 0;
  irParaItemAbaAtivaHero(idxNaAba + delta);
}

function irParaSlideHeroUnificado(idx, interacaoManual = false) {
  if (heroSlidesUnificados.length <= 1) return;
  if (interacaoManual) {
    heroAnuncioPausadoManual = true;
    clearInterval(heroAnuncioTimer);
  }
  exibirSlideHeroUnificado(idx);
}

function atualizarEstiloAbasHero() {
  const tabAnuncios = document.getElementById("heroTabAnuncios");
  const tabParceiros = document.getElementById("heroTabParceiros");
  const ativaClass = "hero-rede-tab inline-flex items-center justify-center gap-1 text-center whitespace-nowrap text-[11px] leading-none font-extrabold py-2 px-2 rounded-lg bg-brand-yellow text-slate-950 shadow";
  const inativaClass = "hero-rede-tab inline-flex items-center justify-center gap-1 text-center whitespace-nowrap text-[11px] leading-none font-bold py-2 px-2 rounded-lg text-emerald-100/85 hover:text-white hover:bg-white/10";

  if (tabAnuncios) {
    tabAnuncios.className = abaHeroRedeAmigos === "anuncios" ? ativaClass : inativaClass;
    tabAnuncios.setAttribute("aria-selected", abaHeroRedeAmigos === "anuncios" ? "true" : "false");
  }
  if (tabParceiros) {
    tabParceiros.className = abaHeroRedeAmigos === "parceiros" ? ativaClass : inativaClass;
    tabParceiros.setAttribute("aria-selected", abaHeroRedeAmigos === "parceiros" ? "true" : "false");
  }
}

function trocarAbaHeroRedeAmigos(aba, interacaoManual = true) {
  if (interacaoManual) {
    heroAnuncioPausadoManual = true;
    clearInterval(heroAnuncioTimer);
  }
  abaHeroRedeAmigos = aba === "parceiros" ? "parceiros" : "anuncios";
  atualizarEstiloAbasHero();
  if (abaHeroRedeAmigos === "parceiros") {
    const idxSlide = heroSlidesUnificados.findIndex(s => s.tipo === "parceiro");
    if (idxSlide >= 0) {
      heroSlideAtual = idxSlide;
      renderizarHeroParceiro(heroSlidesUnificados[idxSlide].dados);
    } else {
      const primeiroParceiro = parceirosVerificados.find(p => p && p.ativo) || null;
      renderizarHeroParceiro(primeiroParceiro);
    }
  } else {
    const idxSlide = heroSlidesUnificados.findIndex(s => s.tipo === "anuncio");
    if (idxSlide >= 0) {
      heroSlideAtual = idxSlide;
      heroAnuncioIndice = 0;
      renderizarHeroRedeAmigos(heroSlidesUnificados[idxSlide].dados);
    } else {
      renderizarHeroRedeAmigos(anuncioDestaqueHero);
    }
  }
  renderizarControlesTopoHero();
}

function renderizarHeroParceiro(parceiro) {
  const heroEl = document.getElementById("heroRedeAmigosConteudo");
  if (!heroEl) return;

  if (!parceiro) {
    heroEl.innerHTML = `
      <div class="rounded-xl bg-white/10 border border-white/15 p-5 text-center space-y-2">
        <p class="text-xs font-bold text-white">Em breve novos parceiros verificados.</p>
      </div>
    `;
    return;
  }

  if (parceiro.layoutUnificado) {
    const servicosCapsulas = (Array.isArray(parceiro.destaques) ? parceiro.destaques : [])
      .slice(0, 2)
      .map(d => `<span class="text-[10px] font-bold px-2 py-0.5 rounded-full bg-white/10 border border-white/15 text-slate-200 truncate max-w-full">✓ ${escaparTextoAnuncio(d)}</span>`)
      .join("");
    const detalheParceiroUrl = `anuncio.html?parceiro=${encodeURIComponent(parceiro.id)}`;

    heroEl.innerHTML = `
      <div class="bento-fade-suave flex flex-col justify-between gap-2.5 flex-1">
        <div class="space-y-2">
          <a href="${detalheParceiroUrl}" class="block relative rounded-xl overflow-hidden h-32 bg-gradient-to-br from-slate-900 via-emerald-950 to-slate-900 border border-white/15 flex flex-col items-center justify-center gap-1 p-3 text-center group">
            <div class="w-10 h-10 rounded-xl bg-emerald-400/20 border border-emerald-400/40 flex items-center justify-center">
              <i data-lucide="laptop" class="w-5 h-5 text-emerald-300"></i>
            </div>
            <span class="text-xs font-black uppercase tracking-wide text-white">${escaparTextoAnuncio(parceiro.marcaBanner || parceiro.nome)}</span>
            <span class="text-[10px] font-semibold text-emerald-200/90 line-clamp-1">${escaparTextoAnuncio(parceiro.servico)}</span>
          </a>

          <div class="space-y-1">
            <h3 class="text-sm font-black tracking-tight text-white leading-tight line-clamp-1">${escaparTextoAnuncio(parceiro.marcaBanner || parceiro.nome)}</h3>
            <p class="text-[11px] font-bold text-[#EAB308] line-clamp-1">${escaparTextoAnuncio(parceiro.servico)}</p>
          </div>

          ${servicosCapsulas ? `<div class="flex flex-wrap gap-1">${servicosCapsulas}</div>` : ""}
        </div>

        <div class="flex items-center gap-1.5 pt-1 mt-auto">
          <a href="${detalheParceiroUrl}"
            class="flex-1 inline-flex items-center justify-center bg-transparent hover:bg-white/10 text-slate-200 hover:text-white border border-white/25 font-bold text-[11px] py-2 px-2 rounded-xl transition">
            Detalhes
          </a>
          ${parceiro.whatsappBase64 ? `
            <button type="button"
              data-parceiro-wa-b64="${escaparTextoAnuncio(parceiro.whatsappBase64)}"
              data-parceiro-nome="${escaparTextoAnuncio(parceiro.nome)}"
              data-parceiro-cupom="${escaparTextoAnuncio(parceiro.cupom || "")}"
              data-parceiro-msg="${encodeURIComponent(parceiro.whatsappMensagem || "")}"
              class="btn-wa-parceiro flex-1 inline-flex items-center justify-center gap-1 bg-[#10B981] hover:bg-emerald-500 text-white font-extrabold text-[11px] py-2 px-2 rounded-xl transition shadow-sm">
              <span>Interesse</span>
            </button>
          ` : ""}
          <button type="button"
            onclick="indicarParceiroPorId('${escaparTextoAnuncio(parceiro.id)}')"
            title="Compartilhar no WhatsApp"
            aria-label="Compartilhar ${escaparTextoAnuncio(parceiro.nome)} no WhatsApp"
            class="shrink-0 w-9 h-9 inline-flex items-center justify-center rounded-xl bg-white/5 hover:bg-[#10B981]/20 text-slate-300 hover:text-[#10B981] border border-white/15 transition">
            <i data-lucide="share-2" class="w-3.5 h-3.5"></i>
          </button>
        </div>
      </div>
    `;

    vincularBotoesWhatsAppParceiro(heroEl);
    heroEl.querySelectorAll(".btn-copiar-cupom-hero").forEach(btn => {
      btn.addEventListener("click", () => copiarCupomParceiro(btn.dataset.copiarCupom || "", btn));
    });
    atualizarIconesSeguro();
    return;
  }

  const temFoto = Boolean(parceiro.foto);
  const fotoSegura = temFoto ? sanitizarImagemAnuncio(parceiro.foto) : "";
  const fotoPos = escaparTextoAnuncio(parceiro.fotoPosicao || "object-[center_35%]");
  const iniciais = escaparTextoAnuncio(obterIniciaisParceiro(parceiro.nome));
  const temInstagram = Boolean(parceiro.instagramUrl && /^https:\/\/(www\.)?instagram\.com\//i.test(parceiro.instagramUrl));
  const instaSeguro = temInstagram ? parceiro.instagramUrl : "";
  const temCupom = Boolean(parceiro.cupom);
  const fotoFitCard = escaparTextoAnuncio(parceiro.fotoFit || `object-cover ${fotoPos}`);
  const destaquesCardHtml = (Array.isArray(parceiro.destaques) ? parceiro.destaques : [])
    .slice(0, 3)
    .map(d => `<span class="text-[11px] font-bold px-2.5 py-1 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700">✓ ${escaparTextoAnuncio(d)}</span>`)
    .join("");
  const labelBtnWaCard = escaparTextoAnuncio(parceiro.whatsappBtnLabel || "Falar no WhatsApp");
  const gridExtrasCard = (temInstagram && temCupom) ? "grid-cols-2" : "grid-cols-1";
  const badgeSup = escaparTextoAnuncio(parceiro.badgeSuperior || `🛡️ ${parceiro.categoria || "Parceiro Verificado"}`);
  const badgeInf = escaparTextoAnuncio(parceiro.badgeInferior || `🌎 ${parceiro.abrangencia || "ONLINE"}`);
  const fotoFitHero = escaparTextoAnuncio(parceiro.fotoFit || `object-cover ${fotoPos}`);
  const mediaInner = temFoto
    ? `<div class="hidden w-full h-full flex items-center justify-center text-3xl font-black text-brand-yellow">${iniciais}</div>
        <span class="absolute top-2.5 left-2.5 z-10 text-[10px] font-black uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-emerald-600 text-white shadow">
          ${badgeSup}
        </span>
        <span class="absolute bottom-2 right-2 z-10 text-[10px] font-extrabold px-2 py-0.5 rounded-full bg-slate-950/80 text-brand-yellow backdrop-blur">
          ${badgeInf}
        </span>
        <img src="${fotoSegura}" alt="${escaparTextoAnuncio(parceiro.nome)}"
          onerror="this.classList.add('hidden'); this.previousElementSibling.previousElementSibling.previousElementSibling.classList.remove('hidden');"
          class="w-full h-full ${fotoFitHero} group-hover:scale-105 transition duration-500" />`
    : `<div class="w-full h-full bg-gradient-to-br from-slate-900 via-emerald-950 to-sky-950 flex flex-col items-center justify-center gap-1.5 px-4 text-center">
          <div class="w-14 h-14 rounded-2xl bg-brand-yellow/15 border border-brand-yellow/40 flex items-center justify-center text-2xl shadow-lg">${escaparTextoAnuncio(parceiro.iconeBanner || "🛡️")}</div>
          <p class="text-sm font-black tracking-wide uppercase text-white">${escaparTextoAnuncio(parceiro.marcaBanner || parceiro.nome)}</p>
          <p class="text-[11px] font-semibold text-emerald-200/90">${escaparTextoAnuncio(parceiro.servico)}</p>
        </div>
        <span class="absolute top-2.5 left-2.5 z-10 text-[10px] font-black uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-emerald-600 text-white shadow">
          ${badgeSup}
        </span>
        <span class="absolute bottom-2 right-2 z-10 text-[10px] font-extrabold px-2 py-0.5 rounded-full bg-slate-950/80 text-brand-yellow backdrop-blur">
          ${badgeInf}
        </span>`;

  const destaquesHeroHtml = (Array.isArray(parceiro.destaques) ? parceiro.destaques : [])
    .map(d => `<span class="text-[10px] font-bold px-2 py-0.5 rounded-full bg-white/15 border border-white/20 text-emerald-50">✓ ${escaparTextoAnuncio(d)}</span>`)
    .join("");
  const labelBtnWaHero = escaparTextoAnuncio(parceiro.whatsappBtnLabel || "Falar no WhatsApp");
  const gridExtrasHero = (temInstagram && temCupom) ? "grid-cols-2" : "grid-cols-1";

  const destaquesHeroCurtoHtml = (Array.isArray(parceiro.destaques) ? parceiro.destaques.slice(0, 2) : [])
    .map(d => `<span class="text-[10px] font-bold px-2 py-0.5 rounded-full bg-white/10 border border-white/15 text-slate-200 truncate max-w-full">✓ ${escaparTextoAnuncio(d)}</span>`)
    .join("");
  const detalheParceiroUrl = `anuncio.html?parceiro=${encodeURIComponent(parceiro.id)}`;
  const heroMediaHeight = "h-32 bg-slate-900/60";
  heroEl.innerHTML = `
    <div class="bento-fade-suave flex flex-col justify-between gap-2.5 flex-1">
      <div class="space-y-2">
        <a href="${detalheParceiroUrl}" class="block relative rounded-xl overflow-hidden ${heroMediaHeight} border border-white/15 group">${mediaInner}</a>

        <div class="space-y-1">
          <h3 class="text-sm font-black tracking-tight text-[#F8FAFC] leading-tight line-clamp-1">
            ${escaparTextoAnuncio(parceiro.nome)}
          </h3>
          <p class="text-[11px] font-bold text-[#EAB308] line-clamp-1">${escaparTextoAnuncio(parceiro.servico)}</p>
        </div>

        ${destaquesHeroCurtoHtml ? `<div class="flex flex-wrap gap-1">${destaquesHeroCurtoHtml}</div>` : ""}
      </div>

      <div class="flex items-center gap-1.5 pt-1 mt-auto">
        <a href="${detalheParceiroUrl}"
          class="flex-1 inline-flex items-center justify-center bg-transparent hover:bg-white/10 text-slate-200 hover:text-white border border-white/25 font-bold text-[11px] py-2 px-2 rounded-xl transition">
          Detalhes
        </a>
        ${parceiro.whatsappBase64 ? `
          <button type="button"
            data-parceiro-wa-b64="${escaparTextoAnuncio(parceiro.whatsappBase64)}"
            data-parceiro-nome="${escaparTextoAnuncio(parceiro.nome)}"
            data-parceiro-cupom="${escaparTextoAnuncio(parceiro.cupom || "")}"
            data-parceiro-msg="${encodeURIComponent(parceiro.whatsappMensagem || "")}"
            class="btn-wa-parceiro flex-1 inline-flex items-center justify-center gap-1 bg-[#10B981] hover:bg-emerald-500 text-white font-extrabold text-[11px] py-2 px-2 rounded-xl transition shadow-sm">
            <span>Interesse</span>
          </button>
        ` : ""}
        <button type="button"
          onclick="indicarParceiroPorId('${escaparTextoAnuncio(parceiro.id)}')"
          title="Compartilhar no WhatsApp"
          aria-label="Compartilhar ${escaparTextoAnuncio(parceiro.nome)} no WhatsApp"
          class="shrink-0 w-9 h-9 inline-flex items-center justify-center rounded-xl bg-white/5 hover:bg-[#10B981]/20 text-slate-300 hover:text-[#10B981] border border-white/15 transition">
          <i data-lucide="share-2" class="w-3.5 h-3.5"></i>
        </button>
      </div>
    </div>
  `;

  vincularBotoesWhatsAppParceiro(heroEl);
  heroEl.querySelectorAll(".btn-copiar-cupom-hero").forEach(btn => {
    btn.addEventListener("click", () => copiarCupomParceiro(btn.dataset.copiarCupom || "", btn));
  });
  atualizarIconesSeguro();
}

function iniciarRotacaoHeroRedeAmigos(ativos) {
  const ordemAnuncios = [
    "veiculo-onix-turbo-lt",
    "bike-infantil-houston-aro-16-azul"
  ];
  const listaBruta = Array.isArray(ativos) ? ativos : [];
  heroAnunciosLista = [...listaBruta].sort((a, b) => {
    const ia = ordemAnuncios.indexOf(a.id);
    const ib = ordemAnuncios.indexOf(b.id);
    return (ia === -1 ? 99 : ia) - (ib === -1 ? 99 : ib);
  });

  const parceirosAtivos = parceirosVerificados.filter(p => p && p.ativo);
  const buscarAnuncio = (id) => heroAnunciosLista.find(a => a.id === id);
  const buscarParceiro = (id) => parceirosAtivos.find(p => p.id === id);

  // Ordem estratégica por aba:
  // Veículos & Bens: Onix 2023 | Bike Infantil Houston Aro 16
  // Parceiros: Capital das Chaves 24h | MH Lan House / InfoStore | Evogard Proteção Veicular | Kelvis Lima
  const slidesPrioritarios = [
    { tipo: "anuncio", dados: buscarAnuncio("veiculo-onix-turbo-lt") },
    { tipo: "anuncio", dados: buscarAnuncio("bike-infantil-houston-aro-16-azul") },
    { tipo: "parceiro", dados: buscarParceiro("capital-das-chaves-chaveiro-df") },
    { tipo: "parceiro", dados: buscarParceiro("mh-infostore") },
    { tipo: "parceiro", dados: buscarParceiro("gustavo-veloso-evogard-protecao-veicular") },
    { tipo: "parceiro", dados: buscarParceiro("kelvis-lima-consultoria-fitness") }
  ].filter(s => Boolean(s.dados));

  const idsIncluidos = new Set(slidesPrioritarios.map(s => `${s.tipo}:${s.dados.id}`));
  const slidesExtras = [
    ...heroAnunciosLista.map(a => ({ tipo: "anuncio", dados: a })),
    ...parceirosAtivos.map(p => ({ tipo: "parceiro", dados: p }))
  ].filter(s => !idsIncluidos.has(`${s.tipo}:${s.dados.id}`));

  heroSlidesUnificados = [...slidesPrioritarios, ...slidesExtras];
  heroAnuncioIndice = 0;
  heroSlideAtual = 0;
  heroAnuncioPausadoManual = false;
  clearInterval(heroAnuncioTimer);

  if (heroAnunciosLista.length > 0) {
    anuncioDestaqueHero = heroAnunciosLista[0];
  }

  if (heroSlidesUnificados.length === 0) {
    renderizarHeroRedeAmigos(null);
    renderizarControlesTopoHero();
    return;
  }

  // Abre sempre no Slide 1 (Chevrolet Onix 2023)
  exibirSlideHeroUnificado(0);

  // Atualiza o slot reservado de Anúncios & Parceiros no 1º card Bento 2x2
  if (typeof window.renderizarPaginaBento2x2 === "function") {
    window.renderizarPaginaBento2x2();
  }

  if (heroSlidesUnificados.length > 1) {
    const cardEl = document.getElementById("heroRedeAmigosCard") || document.getElementById("heroRedeAmigosConteudo");
    if (cardEl && cardEl.dataset.hoverBound !== "1") {
      cardEl.dataset.hoverBound = "1";
      cardEl.addEventListener("mouseenter", () => { heroAnuncioPausado = true; });
      cardEl.addEventListener("mouseleave", () => { heroAnuncioPausado = false; });

      // Suporte nativo a swipe horizontal no mobile/touch
      let touchStartX = 0;
      let touchStartY = 0;
      cardEl.addEventListener("touchstart", (e) => {
        if (!e.touches || e.touches.length !== 1) return;
        touchStartX = e.touches[0].clientX;
        touchStartY = e.touches[0].clientY;
      }, { passive: true });
      cardEl.addEventListener("touchend", (e) => {
        if (!e.changedTouches || e.changedTouches.length !== 1) return;
        const dx = e.changedTouches[0].clientX - touchStartX;
        const dy = e.changedTouches[0].clientY - touchStartY;
        if (Math.abs(dx) >= 45 && Math.abs(dx) > Math.abs(dy)) {
          alternarSlideHeroUnificado(dx < 0 ? 1 : -1, true);
        }
      }, { passive: true });
    }
    // Autoplay desativado: troca apenas por interação manual do usuário (abas, setas ou swipe)
  }
}

function alternarHeroRedeAmigos(delta) {
  if (heroAnunciosLista.length <= 1) return;
  heroAnuncioIndice = (heroAnuncioIndice + delta + heroAnunciosLista.length) % heroAnunciosLista.length;
  renderizarHeroRedeAmigos(heroAnunciosLista[heroAnuncioIndice]);
}

function irParaHeroRedeAmigos(idx) {
  if (heroAnunciosLista.length <= 1) return;
  heroAnuncioIndice = (idx + heroAnunciosLista.length) % heroAnunciosLista.length;
  renderizarHeroRedeAmigos(heroAnunciosLista[heroAnuncioIndice]);
}

function renderizarHeroRedeAmigos(item) {
  anuncioDestaqueHero = item;
  const heroEl = document.getElementById("heroRedeAmigosConteudo");
  if (!heroEl) return;

  if (!item) {
    heroEl.innerHTML = `
      <div class="rounded-xl bg-white/10 border border-white/15 p-5 text-center space-y-2">
        <p class="text-xs font-bold text-white">Em breve novos anúncios verificados.</p>
        <p class="text-[11px] text-emerald-100/80">Tem um carro, imóvel ou item de valor para anunciar?</p>
      </div>
    `;
    return;
  }

  const imgCapa = sanitizarImagemAnuncio(item.imagem_capa);
  const temVideoDestaque = Boolean(item.video && item.video.url && item.video.destaque !== false);
  const videoHeroUrl = temVideoDestaque ? sanitizarImagemAnuncio(item.video.url) : "";
  const videoHeroPoster = temVideoDestaque ? sanitizarImagemAnuncio(item.video.poster || item.imagem_capa) : "";
  const fotoPosicao = escaparTextoAnuncio(item.foto_posicao || "");
  const midiaHeroHtml = temVideoDestaque
    ? `<video autoplay muted loop playsinline preload="metadata" poster="${videoHeroPoster}"
          class="w-full h-32 object-cover ${fotoPosicao} bg-black">
          <source src="${videoHeroUrl}" type="video/mp4" />
        </video>
        <span class="absolute bottom-1.5 right-1.5 z-10 text-[9.5px] font-extrabold px-2 py-0.5 rounded-full bg-slate-950/80 text-brand-yellow backdrop-blur">
          🎬 Vídeo
        </span>`
    : `<img src="${imgCapa}" alt="${escaparTextoAnuncio(item.titulo)}"
          class="w-full h-32 object-cover ${fotoPosicao} group-hover:scale-105 transition duration-500" />`;
  const detalheUrl = `anuncio.html?id=${encodeURIComponent(item.id)}`;
  const chipsHtml = (Array.isArray(item.destaques) ? item.destaques : [])
    .slice(0, 2)
    .map(d => `<span class="text-[10px] font-bold px-2 py-0.5 rounded-full bg-white/12 border border-white/15 text-emerald-50">${escaparTextoAnuncio(d)}</span>`)
    .join("");

  heroEl.innerHTML = `
    <div class="bento-fade-suave flex flex-col justify-between gap-2.5 flex-1">
      <div class="space-y-2">
        <a href="${detalheUrl}" class="block relative rounded-xl overflow-hidden bg-slate-900/60 border border-white/15 group">
          ${item.badge_topo ? `
            <span class="absolute top-2 left-2 z-10 text-[9.5px] font-black uppercase tracking-wider px-2 py-0.5 rounded-full bg-brand-yellow text-slate-950 shadow">
              ${escaparTextoAnuncio(item.badge_topo)}
            </span>
          ` : ""}
          ${midiaHeroHtml}
        </a>

        <div class="space-y-1">
          <h3 class="text-sm font-black tracking-tight text-white leading-tight line-clamp-1">
            ${escaparTextoAnuncio(item.titulo)}
          </h3>
          <div class="flex items-baseline gap-1.5 flex-wrap">
            ${item.preco_de ? `<span class="text-[10px] font-bold text-slate-400 line-through">${escaparTextoAnuncio(item.preco_de)}</span>` : ""}
            <p class="text-lg font-black tracking-tight text-[#EAB308] leading-none">
              ${escaparTextoAnuncio(item.preco)}
            </p>
          </div>
        </div>

        ${chipsHtml ? `<div class="flex flex-wrap gap-1">${chipsHtml}</div>` : ""}
      </div>

      <div class="flex items-center gap-1.5 pt-1 mt-auto">
        <a href="${detalheUrl}"
          class="flex-1 inline-flex items-center justify-center bg-transparent hover:bg-white/10 text-slate-200 hover:text-white border border-white/25 font-bold text-[11px] py-2 px-2 rounded-xl transition">
          Detalhes
        </a>
        <button type="button"
          data-wa-b64="${escaparTextoAnuncio(item.whatsapp_b64)}"
          data-wa-msg="${encodeURIComponent(item.whatsapp_mensagem || "")}"
          class="btn-wa-codificado flex-1 inline-flex items-center justify-center gap-1 bg-[#10B981] hover:bg-emerald-500 text-white font-extrabold text-[11px] py-2 px-2 rounded-xl transition shadow-sm">
          <span>Interesse</span>
        </button>
        <button type="button"
          onclick="indicarAnuncioPorId('${escaparTextoAnuncio(item.id)}')"
          title="Compartilhar no WhatsApp"
          aria-label="Compartilhar ${escaparTextoAnuncio(item.titulo)} no WhatsApp"
          class="shrink-0 w-9 h-9 inline-flex items-center justify-center rounded-xl bg-white/5 hover:bg-[#10B981]/20 text-slate-300 hover:text-[#10B981] border border-white/15 transition">
          <i data-lucide="share-2" class="w-3.5 h-3.5"></i>
        </button>
      </div>
    </div>
  `;

  vincularBotoesWhatsAppCodificados(heroEl);
  atualizarIconesSeguro();
}

async function carregarAnunciosHome() {
  const grid = document.getElementById("anunciosGrid");
  const heroEl = document.getElementById("heroRedeAmigosConteudo");

  // Vincula o mini-card fixo "Anuncie aqui" da faixa horizontal do Bento Grid
  const miniCardBtn = document.getElementById("miniCardQueroAnunciar");
  if (miniCardBtn && miniCardBtn.dataset.waBound !== "1") {
    miniCardBtn.dataset.waBound = "1";
    miniCardBtn.addEventListener("click", () => {
      abrirWhatsAppCodificado(ADMIN_WHATSAPP_B64, MENSAGEM_CAPTACAO_PADRAO);
    });
  }

  if (!grid && !heroEl) return;

  try {
    const resp = await fetch(`anuncios.json?v=${Date.now()}`);
    if (!resp.ok) throw new Error("Falha ao carregar anuncios.json");
    const lista = await resp.json();
    const ativos = Array.isArray(lista) ? lista.filter(item => item && item.ativo) : [];
    _anunciosAtivosCache = ativos;

    iniciarRotacaoHeroRedeAmigos(ativos);
    if (!grid) return;

    const cardsAnuncios = ativos.map(item => {
      const destaquesHtml = (Array.isArray(item.destaques) ? item.destaques : [])
        .map(d => `<span class="text-[11px] font-bold px-2.5 py-1 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700">${escaparTextoAnuncio(d)}</span>`)
        .join("");

      const imgCapa = sanitizarImagemAnuncio(item.imagem_capa);
      const temVideoCard = Boolean(item.video && item.video.url && item.video.destaque !== false);
      const videoCardUrl = temVideoCard ? sanitizarImagemAnuncio(item.video.url) : "";
      const videoCardPoster = temVideoCard ? sanitizarImagemAnuncio(item.video.poster || item.imagem_capa) : "";
      const fotoPosicaoCard = escaparTextoAnuncio(item.foto_posicao || "");
      const midiaCardHtml = temVideoCard
        ? `<video autoplay muted loop playsinline preload="metadata" poster="${videoCardPoster}"
                class="w-full h-full object-cover ${fotoPosicaoCard} bg-black">
                <source src="${videoCardUrl}" type="video/mp4" />
              </video>
              <span class="absolute bottom-2.5 right-2.5 z-10 text-[10px] font-extrabold px-2.5 py-0.5 rounded-full bg-slate-950/80 text-brand-yellow backdrop-blur">
                🎬 Vídeo em destaque
              </span>`
        : `<img src="${imgCapa}" alt="${escaparTextoAnuncio(item.titulo)}" loading="lazy"
                class="w-full h-full object-cover ${fotoPosicaoCard} group-hover:scale-105 transition duration-500" />`;
      const detalheUrl = `anuncio.html?id=${encodeURIComponent(item.id)}`;

      return `
        <article class="group flex flex-col justify-between rounded-3xl glass bg-white/85 dark:bg-brand-card/85 border border-slate-200 dark:border-slate-800 overflow-hidden shadow-lg hover:shadow-2xl hover:border-emerald-500/50 transition duration-300">
          <div>
            <a href="${detalheUrl}" class="block relative h-56 bg-slate-200 dark:bg-slate-900 overflow-hidden">
              ${item.badge_topo ? `
                <span class="absolute top-3 left-3 z-10 text-[10px] font-black uppercase tracking-wider px-2.5 py-1 rounded-full bg-brand-yellow text-slate-950 shadow">
                  ${escaparTextoAnuncio(item.badge_topo)}
                </span>
              ` : ""}
              ${item.categoria ? `
                <span class="absolute top-3 right-3 z-10 text-[10px] font-bold px-2.5 py-1 rounded-full bg-slate-900/80 text-white backdrop-blur">
                  ${escaparTextoAnuncio(item.categoria)}
                </span>
              ` : ""}
              ${midiaCardHtml}
            </a>

            <div class="p-5 space-y-3">
              <div class="inline-flex items-center gap-1.5 text-[11px] font-bold text-emerald-700 dark:text-emerald-400 bg-emerald-500/10 border border-emerald-500/25 px-2.5 py-1 rounded-full">
                ${escaparTextoAnuncio(item.selo_confianca || "🛡️ Procedência Verificada • Rede de Amigos")}
              </div>

              <div>
                <h3 class="text-lg font-black tracking-tight text-slate-900 dark:text-white leading-tight">
                  ${escaparTextoAnuncio(item.titulo)}
                </h3>
                ${item.subtitulo ? `<p class="text-xs font-semibold text-slate-500 dark:text-slate-400 mt-0.5">${escaparTextoAnuncio(item.subtitulo)}</p>` : ""}
              </div>

              <div class="flex items-baseline gap-2 flex-wrap">
                ${item.preco_de ? `<span class="text-xs font-bold text-slate-400 line-through">${escaparTextoAnuncio(item.preco_de)}</span>` : ""}
                <span class="text-2xl font-black tracking-tight text-emerald-600 dark:text-emerald-400">
                  ${escaparTextoAnuncio(item.preco)}
                </span>
              </div>

              ${destaquesHtml ? `<div class="flex flex-wrap gap-1.5">${destaquesHtml}</div>` : ""}

              <p class="text-xs text-slate-600 dark:text-slate-300 leading-relaxed line-clamp-3">
                ${escaparTextoAnuncio(item.descricao)}
              </p>

              ${item.id === "veiculo-onix-turbo-lt" ? `
                <button type="button" onclick="irParaEvogardOnix()"
                  class="w-full text-left flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-amber-500/10 hover:bg-amber-500/20 border border-amber-500/35 text-[11px] font-bold text-amber-900 dark:text-amber-200 transition">
                  <span>🛡️ Simule a Proteção Veicular Evogard para este Onix com cupom <strong>ALLESTORE</strong></span>
                  <span class="shrink-0 font-black">→</span>
                </button>
              ` : ""}
            </div>
          </div>

          <div class="px-5 pb-5 pt-1 space-y-2">
            <a href="${detalheUrl}"
              class="w-full inline-flex items-center justify-center gap-1.5 bg-slate-900 dark:bg-brand-yellow hover:bg-slate-800 dark:hover:bg-yellow-300 text-white dark:text-slate-950 font-extrabold text-xs py-2.5 px-3.5 rounded-xl transition shadow">
              <i data-lucide="images" class="w-4 h-4"></i>
              <span>Ver Galeria e Detalhes</span>
            </a>
            <div class="grid grid-cols-2 gap-2">
              <button type="button"
                data-wa-b64="${escaparTextoAnuncio(item.whatsapp_b64)}"
                data-wa-msg="${encodeURIComponent(item.whatsapp_mensagem || "")}"
                class="btn-wa-codificado inline-flex items-center justify-center gap-1.5 bg-green-600 hover:bg-green-500 text-white font-extrabold text-xs py-2.5 px-3 rounded-xl transition shadow">
                <i data-lucide="message-circle" class="w-4 h-4"></i>
                <span>Tenho Interesse</span>
              </button>
              <button type="button"
                onclick="indicarAnuncioPorId('${escaparTextoAnuncio(item.id)}')"
                class="inline-flex items-center justify-center gap-1.5 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-900 dark:text-slate-100 border border-slate-300 dark:border-slate-700 font-extrabold text-xs py-2.5 px-3 rounded-xl transition">
                <i data-lucide="share-2" class="w-3.5 h-3.5"></i>
                <span>Indicar no Zap</span>
              </button>
            </div>
          </div>
        </article>
      `;
    }).join("");

    const cardCaptacao = `
      <article class="flex flex-col justify-between rounded-3xl glass bg-white/60 dark:bg-brand-card/50 border-2 border-dashed border-slate-300 dark:border-slate-700 p-6 text-center shadow-sm hover:border-amber-500/60 transition">
        <div class="space-y-3 my-auto py-4">
          <div class="w-12 h-12 mx-auto rounded-2xl bg-amber-500/15 text-amber-600 dark:text-brand-yellow flex items-center justify-center">
            <i data-lucide="shield-check" class="w-6 h-6"></i>
          </div>
          <span class="inline-block text-[10px] font-extrabold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-amber-500/15 text-amber-700 dark:text-brand-yellow">
            Espaço para Amigos
          </span>
          <h3 class="text-lg font-black tracking-tight text-slate-900 dark:text-white leading-snug">
            Quer vender seu carro, imóvel ou item de valor com segurança?
          </h3>
          <p class="text-xs text-slate-600 dark:text-slate-300 leading-relaxed max-w-xs mx-auto">
            Divulgue na Rede de Amigos da Alle Store com galeria dedicada e alcance qualificado.
          </p>
        </div>

        <div class="pt-3">
          <button type="button"
            data-wa-b64="${ADMIN_WHATSAPP_B64}"
            data-wa-msg="${encodeURIComponent(MENSAGEM_CAPTACAO_PADRAO)}"
            class="btn-wa-codificado w-full inline-flex items-center justify-center gap-2 bg-brand-yellow hover:bg-yellow-300 text-slate-950 font-extrabold text-xs py-3 px-4 rounded-xl transition shadow-md">
            <i data-lucide="megaphone" class="w-4 h-4"></i>
            <span>Quero Anunciar</span>
          </button>
        </div>
      </article>
    `;

    grid.innerHTML = cardsAnuncios + cardCaptacao;
    vincularBotoesWhatsAppCodificados(grid);
    atualizarIconesSeguro();
  } catch (err) {
    console.error("Erro ao carregar Rede de Amigos:", err);
  }
}

function vincularBotoesWhatsAppCodificados(root = document) {
  root.querySelectorAll(".btn-wa-codificado").forEach(btn => {
    if (btn.dataset.waBound === "1") return;
    btn.dataset.waBound = "1";
    btn.addEventListener("click", () => {
      const b64 = btn.dataset.waB64 || "";
      const msg = decodeURIComponent(btn.dataset.waMsg || "");
      abrirWhatsAppCodificado(b64, msg);
    });
  });
}

// ================= PÁGINA DE DETALHES + LIGHTBOX (anuncio.html) =================
let galeriaAtual = [];
let lightboxIndice = 0;

function abrirLightbox(idx) {
  const modal = document.getElementById("lightboxModal");
  if (!modal || galeriaAtual.length === 0) return;
  lightboxIndice = (idx + galeriaAtual.length) % galeriaAtual.length;
  atualizarLightbox();
  modal.classList.remove("hidden");
  document.body.style.overflow = "hidden";
}

function fecharLightbox() {
  const modal = document.getElementById("lightboxModal");
  if (!modal) return;
  modal.classList.add("hidden");
  document.body.style.overflow = "";
}

function navegarLightbox(delta) {
  if (galeriaAtual.length === 0) return;
  lightboxIndice = (lightboxIndice + delta + galeriaAtual.length) % galeriaAtual.length;
  atualizarLightbox();
}

function atualizarLightbox() {
  const foto = galeriaAtual[lightboxIndice];
  if (!foto) return;
  const imgEl = document.getElementById("lightboxImg");
  const capEl = document.getElementById("lightboxCaption");
  const countEl = document.getElementById("lightboxCounter");
  if (imgEl) {
    imgEl.src = sanitizarImagemAnuncio(foto.url);
    imgEl.alt = foto.legenda || "Foto do anúncio";
  }
  if (capEl) capEl.textContent = foto.legenda || "";
  if (countEl) countEl.textContent = `${lightboxIndice + 1} / ${galeriaAtual.length}`;
}

// ================= PALCO INTERATIVO (VÍDEO + PLAY + FOTOS) & TRÂNSITO ENTRE VERIFICADOS (anuncio.html) =================
let _palcoMidiasDetalhe = [];
let _palcoMidiaIdx = 0;

function construirBarraTransitoDetalhe(tipoAtual, idAtual, anunciosAtivos) {
  const listaAnuncios = (Array.isArray(anunciosAtivos) ? anunciosAtivos : [])
    .filter(a => a && a.ativo)
    .map(a => ({
      tipo: "anuncio",
      id: a.id,
      nome: a.titulo.length > 26 ? a.titulo.slice(0, 24).trim() + "…" : a.titulo,
      icone: a.id.includes("bike") ? "🚲" : "🚗",
      url: `anuncio.html?id=${encodeURIComponent(a.id)}`
    }));

  const listaParceiros = parceirosVerificados
    .filter(p => p && p.ativo)
    .map(p => ({
      tipo: "parceiro",
      id: p.id,
      nome: (p.marcaBanner || p.nome).split("—")[0].trim(),
      icone: p.iconeBanner || "🤝",
      url: `anuncio.html?parceiro=${encodeURIComponent(p.id)}`
    }));

  const todos = [...listaAnuncios, ...listaParceiros];
  if (todos.length <= 1) return "";

  let idxAtual = todos.findIndex(x => x.tipo === tipoAtual && x.id === idAtual);
  if (idxAtual < 0) idxAtual = 0;
  const anterior = todos[(idxAtual - 1 + todos.length) % todos.length];
  const proximo = todos[(idxAtual + 1) % todos.length];

  const pillsHtml = todos.map((item, idx) => {
    const ativo = idx === idxAtual;
    return `
      <a href="${item.url}"
        class="shrink-0 inline-flex items-center gap-1.5 text-xs font-extrabold px-3 py-1.5 rounded-full border transition ${
          ativo
            ? "bg-brand-yellow text-slate-950 border-brand-yellow shadow-sm"
            : "bg-slate-100 dark:bg-slate-800/90 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700"
        }">
        <span>${item.icone}</span>
        <span>${escaparTextoAnuncio(item.nome)}</span>
      </a>
    `;
  }).join("");

  return `
    <nav aria-label="Navegar entre produtos e serviços verificados"
      class="rounded-2xl glass bg-white/90 dark:bg-brand-card/90 border border-slate-200 dark:border-slate-800 p-3 shadow-md flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
      <div class="flex items-center gap-2 overflow-x-auto no-scrollbar pb-0.5 sm:pb-0">
        ${pillsHtml}
      </div>
      <div class="flex items-center justify-between sm:justify-end gap-2 shrink-0 pt-1 sm:pt-0 border-t sm:border-t-0 border-slate-200 dark:border-slate-800">
        <a href="${anterior.url}" title="Anterior: ${escaparTextoAnuncio(anterior.nome)}"
          class="inline-flex items-center gap-1 text-xs font-extrabold px-3 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-brand-yellow hover:text-slate-950 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 transition">
          <span>‹</span>
          <span>Anterior</span>
        </a>
        <span class="text-[11px] font-bold text-slate-500 dark:text-slate-400">${idxAtual + 1}/${todos.length}</span>
        <a href="${proximo.url}" title="Próximo: ${escaparTextoAnuncio(proximo.nome)}"
          class="inline-flex items-center gap-1 text-xs font-extrabold px-3 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-brand-yellow hover:text-slate-950 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 transition">
          <span>Próximo</span>
          <span>›</span>
        </a>
      </div>
    </nav>
  `;
}

function renderizarPalcoMidiaDetalhe() {
  const palco = document.getElementById("detalhePalcoMidia");
  if (!palco || _palcoMidiasDetalhe.length === 0) return;

  const atual = _palcoMidiasDetalhe[_palcoMidiaIdx];
  const total = _palcoMidiasDetalhe.length;
  const temVideo = _palcoMidiasDetalhe.some(m => m.tipo === "video");
  const idxVideo = _palcoMidiasDetalhe.findIndex(m => m.tipo === "video");
  const idxPrimeiraFoto = _palcoMidiasDetalhe.findIndex(m => m.tipo === "foto");
  const totalFotos = _palcoMidiasDetalhe.filter(m => m.tipo === "foto").length;
  const badgeTopo = palco.dataset.badgeTopo || "";

  const midiaHtml = atual.tipo === "video"
    ? `<video id="detalhePalcoVideo" controls playsinline preload="metadata" poster="${sanitizarImagemAnuncio(atual.poster)}"
         class="w-full h-full max-h-[540px] object-contain bg-black">
         <source src="${sanitizarImagemAnuncio(atual.url)}" type="video/mp4" />
         Seu navegador não suporta a reprodução de vídeo HTML5.
       </video>
       <button id="btnPlayPausePalco" type="button" onclick="alternarPlayVideoPalco()" aria-label="Reproduzir ou pausar vídeo"
         class="absolute inset-0 m-auto w-16 h-16 rounded-full bg-brand-yellow/95 hover:bg-yellow-300 text-slate-950 flex items-center justify-center shadow-2xl ring-4 ring-black/40 hover:scale-105 transition z-10">
         <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" class="w-8 h-8 ml-1"><path d="M8 5v14l11-7z"/></svg>
       </button>`
    : `<img src="${sanitizarImagemAnuncio(atual.url)}" alt="${escaparTextoAnuncio(atual.legenda || "Imagem")}"
         onclick="if(typeof abrirLightbox==='function' && ${atual.lightboxIdx >= 0}){abrirLightbox(${atual.lightboxIdx});}"
         class="w-full h-full max-h-[540px] ${atual.fitClass || "object-cover"} cursor-pointer transition duration-300" />`;

  const setasHtml = total > 1 ? `
    <button type="button" onclick="mudarMidiaPalcoDetalhe(-1)" aria-label="Mídia anterior"
      class="absolute left-3 top-1/2 -translate-y-1/2 z-20 w-10 h-10 rounded-full bg-slate-950/75 hover:bg-brand-yellow text-white hover:text-slate-950 border border-white/20 flex items-center justify-center text-xl font-black shadow-lg backdrop-blur transition">
      ‹
    </button>
    <button type="button" onclick="mudarMidiaPalcoDetalhe(1)" aria-label="Próxima mídia"
      class="absolute right-3 top-1/2 -translate-y-1/2 z-20 w-10 h-10 rounded-full bg-slate-950/75 hover:bg-brand-yellow text-white hover:text-slate-950 border border-white/20 flex items-center justify-center text-xl font-black shadow-lg backdrop-blur transition">
      ›
    </button>
  ` : "";

  const barraAlternadorHtml = total > 1 ? `
    <div class="absolute bottom-3 left-3 right-3 z-20 flex items-center justify-between gap-2 pointer-events-none">
      <div class="inline-flex items-center gap-1.5 p-1 rounded-full bg-slate-950/80 border border-white/15 backdrop-blur pointer-events-auto shadow-lg">
        ${temVideo ? `
          <button type="button" onclick="irParaMidiaPalcoDetalhe(${idxVideo})"
            class="inline-flex items-center gap-1 text-[11px] font-extrabold px-2.5 py-1 rounded-full transition ${
              atual.tipo === "video" ? "bg-brand-yellow text-slate-950" : "text-white hover:bg-white/15"
            }">
            <span>▶</span>
            <span>Vídeo</span>
          </button>
        ` : ""}
        ${idxPrimeiraFoto >= 0 ? `
          <button type="button" onclick="irParaMidiaPalcoDetalhe(${atual.tipo === "foto" ? ((_palcoMidiaIdx + 1) % total === idxVideo ? idxPrimeiraFoto : (_palcoMidiaIdx + 1) % total) : idxPrimeiraFoto})"
            class="inline-flex items-center gap-1 text-[11px] font-extrabold px-2.5 py-1 rounded-full transition ${
              atual.tipo === "foto" ? "bg-brand-yellow text-slate-950" : "text-white hover:bg-white/15"
            }">
            <span>📸</span>
            <span>Fotos (${totalFotos})</span>
          </button>
        ` : ""}
      </div>
      <span class="text-[11px] font-extrabold px-2.5 py-1 rounded-full bg-slate-950/80 text-white border border-white/15 backdrop-blur">
        ${_palcoMidiaIdx + 1}/${total}
      </span>
    </div>
  ` : "";

  palco.innerHTML = `
    ${badgeTopo ? `
      <span class="absolute top-4 left-4 z-20 text-xs font-black uppercase tracking-wider px-3 py-1 rounded-full bg-brand-yellow text-slate-950 shadow-lg">
        ${escaparTextoAnuncio(badgeTopo)}
      </span>
    ` : ""}
    ${midiaHtml}
    ${setasHtml}
    ${barraAlternadorHtml}
  `;

  const videoEl = document.getElementById("detalhePalcoVideo");
  const playBtn = document.getElementById("btnPlayPausePalco");
  if (videoEl && playBtn) {
    videoEl.addEventListener("play", () => playBtn.classList.add("hidden"));
    videoEl.addEventListener("pause", () => playBtn.classList.remove("hidden"));
    videoEl.addEventListener("ended", () => playBtn.classList.remove("hidden"));
  }
}

function alternarPlayVideoPalco() {
  const videoEl = document.getElementById("detalhePalcoVideo");
  if (!videoEl) return;
  if (videoEl.paused) {
    videoEl.play().catch(() => {});
  } else {
    videoEl.pause();
  }
}
window.alternarPlayVideoPalco = alternarPlayVideoPalco;

function mudarMidiaPalcoDetalhe(delta) {
  if (_palcoMidiasDetalhe.length <= 1) return;
  _palcoMidiaIdx = (_palcoMidiaIdx + delta + _palcoMidiasDetalhe.length) % _palcoMidiasDetalhe.length;
  renderizarPalcoMidiaDetalhe();
}
window.mudarMidiaPalcoDetalhe = mudarMidiaPalcoDetalhe;

function irParaMidiaPalcoDetalhe(idx) {
  if (_palcoMidiasDetalhe.length === 0) return;
  _palcoMidiaIdx = (idx + _palcoMidiasDetalhe.length) % _palcoMidiasDetalhe.length;
  renderizarPalcoMidiaDetalhe();
}
window.irParaMidiaPalcoDetalhe = irParaMidiaPalcoDetalhe;

async function renderizarDetalheParceiro(parceiroId, container) {
  const parceiro = parceirosVerificados.find(p => p && p.id === parceiroId && p.ativo);
  if (!parceiro) {
    document.title = "Serviço não encontrado • Alle Store";
    container.innerHTML = `
      <section class="rounded-3xl glass bg-white/90 dark:bg-brand-card/90 border border-slate-200 dark:border-slate-800 p-10 text-center max-w-xl mx-auto space-y-4 shadow-xl">
        <div class="w-14 h-14 mx-auto rounded-2xl bg-amber-500/15 text-amber-600 dark:text-brand-yellow flex items-center justify-center">
          <i data-lucide="search-x" class="w-7 h-7"></i>
        </div>
        <h1 class="text-2xl font-black tracking-tight">Serviço não encontrado</h1>
        <p class="text-sm text-slate-600 dark:text-slate-300">
          Este serviço pode ter sido atualizado ou removido. Confira nossos Parceiros de Confiança na página inicial!
        </p>
        <a href="index.html#hub-parceiros"
          class="inline-flex items-center justify-center gap-2 bg-brand-yellow hover:bg-yellow-300 text-slate-950 font-extrabold text-sm px-6 py-3 rounded-xl transition shadow">
          ← Voltar para a Alle Store
        </a>
      </section>
    `;
    atualizarIconesSeguro();
    return;
  }

  document.title = `${parceiro.nome} • ${parceiro.servico} | Alle Store`;
  const fotoSegura = parceiro.foto ? sanitizarImagemAnuncio(parceiro.foto) : "";
  const temInstagram = Boolean(parceiro.instagramUrl && /^https:\/\/(www\.)?instagram\.com\//i.test(parceiro.instagramUrl));
  const temCupom = Boolean(parceiro.cupom);
  const labelBtnWa = escaparTextoAnuncio(parceiro.whatsappBtnLabel || "Falar no WhatsApp");

  const destaquesHtml = (Array.isArray(parceiro.destaques) ? parceiro.destaques : [])
    .map(d => `
      <span class="inline-flex items-center gap-1.5 text-xs font-extrabold px-3 py-1.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-100 border border-slate-200 dark:border-slate-700">
        <i data-lucide="check-circle-2" class="w-3.5 h-3.5 text-emerald-500"></i>
        ${escaparTextoAnuncio(d)}
      </span>
    `).join("");

  const galeriaParceiro = Array.isArray(parceiro.galeria) ? parceiro.galeria : [];
  galeriaAtual = galeriaParceiro;

  // Carrega anúncios ativos para a barra unificada de navegação no frame maior
  let anunciosParaNav = _anunciosAtivosCache;
  if (!Array.isArray(anunciosParaNav) || anunciosParaNav.length === 0) {
    try {
      const rAn = await fetch(`anuncios.json?v=${Date.now()}`);
      if (rAn.ok) {
        const lAn = await rAn.json();
        anunciosParaNav = Array.isArray(lAn) ? lAn.filter(a => a && a.ativo) : [];
        _anunciosAtivosCache = anunciosParaNav;
      }
    } catch (_) {
      anunciosParaNav = [];
    }
  }
  const barraNavHtml = construirBarraTransitoDetalhe("parceiro", parceiro.id, anunciosParaNav);

  // Monta lista de mídias do parceiro para o palco interativo (foto principal + galeria)
  const midiasParceiro = [];
  const urlsVistasP = new Set();
  if (fotoSegura) {
    urlsVistasP.add(fotoSegura);
    midiasParceiro.push({
      tipo: "foto",
      url: fotoSegura,
      legenda: parceiro.nome,
      fitClass: parceiro.fotoFit ? "object-contain bg-black p-6" : "object-cover",
      lightboxIdx: galeriaParceiro.findIndex(f => sanitizarImagemAnuncio(f.url) === fotoSegura)
    });
  }
  galeriaParceiro.forEach((f, idx) => {
    const u = sanitizarImagemAnuncio(f.url);
    if (!urlsVistasP.has(u)) {
      urlsVistasP.add(u);
      midiasParceiro.push({
        tipo: "foto",
        url: u,
        legenda: f.legenda || parceiro.nome,
        fitClass: "object-contain bg-black p-4",
        lightboxIdx: idx
      });
    }
  });

  const loc = parceiro.localizacao;
  const mapaHtml = loc ? `
    <section id="localizacaoServico" class="rounded-3xl glass bg-white/90 dark:bg-brand-card/90 border border-slate-200 dark:border-slate-800 overflow-hidden shadow-xl">
      <div class="grid grid-cols-1 lg:grid-cols-12">
        <div class="lg:col-span-5 p-6 sm:p-8 flex flex-col justify-between gap-5">
          <div class="space-y-4">
            <span class="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider px-3 py-1 rounded-full bg-amber-500/15 text-amber-700 dark:text-brand-yellow border border-amber-500/30">
              📍 Atendimento Presencial &amp; Contato
            </span>
            <div>
              <h2 class="text-2xl font-black tracking-tight text-slate-900 dark:text-white">
                ${escaparTextoAnuncio(loc.nomeLocal || parceiro.nome)}
              </h2>
              ${loc.avaliacao ? `<p class="text-xs font-bold text-amber-600 dark:text-brand-yellow mt-1">⭐ ${escaparTextoAnuncio(loc.avaliacao)}</p>` : ""}
            </div>

            <div class="space-y-2.5 text-sm text-slate-600 dark:text-slate-300">
              <div class="flex items-start gap-2.5">
                <i data-lucide="map-pin" class="w-4 h-4 text-emerald-500 shrink-0 mt-0.5"></i>
                <div>
                  <p class="font-bold text-slate-900 dark:text-white text-xs uppercase tracking-wider">Endereço</p>
                  <p>${escaparTextoAnuncio(loc.endereco)}</p>
                </div>
              </div>
              ${loc.horario ? `
                <div class="flex items-start gap-2.5">
                  <i data-lucide="clock" class="w-4 h-4 text-emerald-500 shrink-0 mt-0.5"></i>
                  <div>
                    <p class="font-bold text-slate-900 dark:text-white text-xs uppercase tracking-wider">Atendimento</p>
                    <p>${escaparTextoAnuncio(loc.horario)}</p>
                  </div>
                </div>
              ` : ""}
              <div class="flex items-start gap-2.5">
                <i data-lucide="message-circle" class="w-4 h-4 text-emerald-500 shrink-0 mt-0.5"></i>
                <div>
                  <p class="font-bold text-slate-900 dark:text-white text-xs uppercase tracking-wider">Contato Direto</p>
                  <p>Envie documentos, dúvidas ou orçamentos direto pelo botão de WhatsApp abaixo (protegido contra spam).</p>
                </div>
              </div>
            </div>
          </div>

          <div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-2">
            ${loc.rotasUrl ? `
              <a href="${escaparTextoAnuncio(loc.rotasUrl)}" target="_blank" rel="noopener noreferrer"
                class="inline-flex items-center justify-center gap-2 bg-slate-900 dark:bg-brand-yellow hover:bg-slate-800 dark:hover:bg-yellow-300 text-white dark:text-slate-950 font-extrabold text-xs py-3 px-4 rounded-xl transition shadow">
                <i data-lucide="navigation" class="w-4 h-4"></i>
                <span>Abrir Rotas no Maps</span>
              </a>
            ` : ""}
            ${parceiro.whatsappBase64 ? `
              <button type="button"
                data-parceiro-wa-b64="${escaparTextoAnuncio(parceiro.whatsappBase64)}"
                data-parceiro-nome="${escaparTextoAnuncio(parceiro.nome)}"
                data-parceiro-cupom="${escaparTextoAnuncio(parceiro.cupom || "")}"
                data-parceiro-msg="${encodeURIComponent(parceiro.whatsappMensagem || "")}"
                class="btn-wa-parceiro inline-flex items-center justify-center gap-2 bg-green-600 hover:bg-green-500 text-white font-extrabold text-xs py-3 px-4 rounded-xl transition shadow">
                <i data-lucide="message-circle" class="w-4 h-4"></i>
                <span>Chamar no WhatsApp</span>
              </button>
            ` : ""}
          </div>
        </div>

        <div class="lg:col-span-7 min-h-[320px] sm:min-h-[380px] bg-slate-200 dark:bg-slate-900">
          <iframe
            title="Mapa — ${escaparTextoAnuncio(loc.nomeLocal || parceiro.nome)}"
            src="${escaparTextoAnuncio(loc.mapaEmbedUrl)}"
            class="w-full h-full min-h-[320px] sm:min-h-[380px] border-0"
            loading="lazy"
            referrerpolicy="no-referrer-when-downgrade"
            allowfullscreen></iframe>
        </div>
      </div>
    </section>
  ` : "";

  const galeriaHtml = galeriaParceiro.length > 0 ? `
    <section id="galeria" class="space-y-4 scroll-mt-24">
      <div class="flex items-end justify-between gap-2 flex-wrap">
        <div>
          <h2 class="text-xl sm:text-2xl font-black tracking-tight">📸 Galeria &amp; Material Oficial</h2>
          <p class="text-xs text-slate-500 dark:text-slate-400">Toque em qualquer imagem para ampliar em tela cheia.</p>
        </div>
      </div>
      <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        ${galeriaParceiro.map((foto, idx) => `
          <figure class="group cursor-pointer rounded-2xl glass bg-white/85 dark:bg-brand-card/85 border border-slate-200 dark:border-slate-800 overflow-hidden shadow-md hover:shadow-xl hover:border-brand-yellow/60 transition"
            data-lightbox-index="${idx}">
            <div class="relative aspect-[4/3] bg-slate-900 overflow-hidden flex items-center justify-center">
              <img src="${sanitizarImagemAnuncio(foto.url)}" alt="${escaparTextoAnuncio(foto.legenda || parceiro.nome)}" loading="lazy"
                class="w-full h-full object-contain group-hover:scale-105 transition duration-500" />
            </div>
            <figcaption class="px-3.5 py-2.5 text-xs font-bold text-slate-700 dark:text-slate-200 text-center">
              ${escaparTextoAnuncio(foto.legenda || parceiro.nome)}
            </figcaption>
          </figure>
        `).join("")}
      </div>
    </section>
  ` : "";

  container.innerHTML = `
    ${barraNavHtml}
    <section class="rounded-3xl glass bg-white/90 dark:bg-brand-card/90 border border-slate-200 dark:border-slate-800 overflow-hidden shadow-2xl">
      <div class="grid grid-cols-1 lg:grid-cols-12">
        <div id="detalhePalcoMidia" data-badge-topo="${escaparTextoAnuncio(parceiro.categoria || "")}"
          class="lg:col-span-7 relative min-h-[280px] sm:min-h-[380px] bg-slate-900 flex items-center justify-center overflow-hidden">
          ${!fotoSegura ? `
            <div class="p-10 text-center text-white space-y-2">
              <div class="text-5xl">${escaparTextoAnuncio(parceiro.iconeBanner || "🛡️")}</div>
              <p class="text-xl font-black">${escaparTextoAnuncio(parceiro.nome)}</p>
            </div>
          ` : ""}
        </div>

        <div class="lg:col-span-5 p-6 sm:p-8 flex flex-col justify-between gap-6">
          <div class="space-y-4">
            <div class="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-700 dark:text-emerald-400 bg-emerald-500/10 border border-emerald-500/25 px-3 py-1 rounded-full">
              🛡️ ${escaparTextoAnuncio(parceiro.seloTopo || "Indicações Verificadas • Parceiros de Confiança")}
            </div>

            <div>
              <h1 class="text-3xl sm:text-4xl font-black tracking-tight text-slate-900 dark:text-white leading-tight">
                ${escaparTextoAnuncio(parceiro.nome)}
              </h1>
              <p class="text-base font-bold text-amber-600 dark:text-brand-yellow mt-1">
                ${escaparTextoAnuncio(parceiro.servico)}
              </p>
              ${parceiro.credencial ? `<p class="text-xs font-semibold text-slate-500 dark:text-slate-400 mt-1">${escaparTextoAnuncio(parceiro.credencial)}</p>` : ""}
            </div>

            ${destaquesHtml ? `<div class="flex flex-wrap gap-2">${destaquesHtml}</div>` : ""}

            <p class="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
              ${escaparTextoAnuncio(parceiro.descricao)}
            </p>

            ${parceiro.badgeCupom ? `
              <div class="inline-flex items-center gap-1.5 text-xs font-extrabold text-amber-800 dark:text-brand-yellow bg-amber-500/15 border border-amber-500/30 px-3 py-1.5 rounded-xl">
                <span>${temCupom ? "🎟️" : "🛡️"}</span>
                <span>${escaparTextoAnuncio(parceiro.badgeCupom)}</span>
              </div>
            ` : ""}
          </div>

          <div class="space-y-2.5 pt-2">
            ${parceiro.whatsappBase64 ? `
              <button type="button"
                data-parceiro-wa-b64="${escaparTextoAnuncio(parceiro.whatsappBase64)}"
                data-parceiro-nome="${escaparTextoAnuncio(parceiro.nome)}"
                data-parceiro-cupom="${escaparTextoAnuncio(parceiro.cupom || "")}"
                data-parceiro-msg="${encodeURIComponent(parceiro.whatsappMensagem || "")}"
                class="btn-wa-parceiro w-full inline-flex items-center justify-center gap-2 bg-green-600 hover:bg-green-500 text-white font-extrabold text-sm py-3.5 px-4 rounded-xl transition shadow-lg">
                <i data-lucide="message-circle" class="w-4 h-4"></i>
                <span>${labelBtnWa}</span>
              </button>
            ` : ""}
            <div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <button type="button" onclick="indicarParceiroPorId('${escaparTextoAnuncio(parceiro.id)}')"
                class="inline-flex items-center justify-center gap-2 bg-slate-900 dark:bg-slate-800 hover:bg-slate-800 dark:hover:bg-slate-700 text-white font-extrabold text-xs py-3 px-4 rounded-xl transition border border-slate-700">
                <i data-lucide="share-2" class="w-4 h-4"></i>
                <span>Indicar no Zap</span>
              </button>
              ${temCupom ? `
                <button type="button" data-copiar-cupom="${escaparTextoAnuncio(parceiro.cupom)}"
                  class="btn-copiar-cupom-parceiro inline-flex items-center justify-center gap-2 bg-brand-yellow hover:bg-yellow-300 text-slate-950 font-extrabold text-xs py-3 px-4 rounded-xl transition shadow">
                  <i data-lucide="copy" class="w-4 h-4"></i>
                  <span>Copiar Cupom ${escaparTextoAnuncio(parceiro.cupom)}</span>
                </button>
              ` : (temInstagram ? `
                <a href="${parceiro.instagramUrl}" target="_blank" rel="noopener noreferrer"
                  class="inline-flex items-center justify-center gap-2 bg-gradient-to-r from-fuchsia-600 via-pink-600 to-amber-500 text-white font-extrabold text-xs py-3 px-4 rounded-xl transition shadow">
                  <i data-lucide="instagram" class="w-4 h-4"></i>
                  <span>Instagram</span>
                </a>
              ` : (loc ? `
                <a href="#localizacaoServico"
                  class="inline-flex items-center justify-center gap-2 bg-brand-yellow hover:bg-yellow-300 text-slate-950 font-extrabold text-xs py-3 px-4 rounded-xl transition shadow">
                  <i data-lucide="map-pin" class="w-4 h-4"></i>
                  <span>Ver Mapa e Endereço</span>
                </a>
              ` : ""))}
            </div>
          </div>
        </div>
      </div>
    </section>

    ${mapaHtml}
    ${galeriaHtml}
  `;

  if (midiasParceiro.length > 0) {
    _palcoMidiasDetalhe = midiasParceiro;
    _palcoMidiaIdx = 0;
    renderizarPalcoMidiaDetalhe();
  }

  vincularBotoesWhatsAppParceiro(container);
  container.querySelectorAll(".btn-copiar-cupom-parceiro").forEach(btn => {
    btn.addEventListener("click", () => copiarCupomParceiro(btn.dataset.copiarCupom || "", btn));
  });
  container.querySelectorAll("[data-lightbox-index]").forEach(fig => {
    fig.addEventListener("click", () => abrirLightbox(Number(fig.dataset.lightboxIndex)));
  });

  const floatBtn = document.getElementById("floatingWaAnuncio");
  if (floatBtn && parceiro.whatsappBase64) {
    floatBtn.classList.remove("hidden");
    floatBtn.onclick = () => abrirWhatsAppParceiro(
      parceiro.whatsappBase64,
      parceiro.nome,
      parceiro.cupom || "",
      parceiro.whatsappMensagem || ""
    );
  }
  atualizarIconesSeguro();
}

async function renderizarDetalheProduto(produtoId, container) {
  try {
    const resp = await fetch(`produtos.json?v=${Date.now()}`, { cache: "no-store" });
    if (!resp.ok) throw new Error("Falha ao carregar produtos.json");
    const lista = await resp.json();
    const prod = Array.isArray(lista) ? lista.find(p => p && p.id === produtoId) : null;

    if (!prod) {
      document.title = "Oferta não encontrada • Alle Store";
      container.innerHTML = `
        <section class="rounded-3xl glass bg-white/90 dark:bg-brand-card/90 border border-slate-200 dark:border-slate-800 p-10 text-center max-w-xl mx-auto space-y-4 shadow-xl">
          <h1 class="text-2xl font-black tracking-tight">Oferta não encontrada</h1>
          <p class="text-sm text-slate-600 dark:text-slate-300">Esta oferta pode ter encerrado ou sido atualizada. Veja as ofertas ativas na vitrine!</p>
          <a href="index.html" class="inline-flex items-center justify-center gap-2 bg-brand-yellow hover:bg-yellow-300 text-slate-950 font-extrabold text-sm px-6 py-3 rounded-xl transition shadow">
            ← Voltar para Ofertas
          </a>
        </section>
      `;
      atualizarIconesSeguro();
      return;
    }

    document.title = `${prod.titulo} | Alle Store`;
    const imgPrincipal = sanitizarImagemAnuncio(prod.imagem_card || prod.imagem);
    const linkValido = /^https?:\/\//i.test(String(prod.link || "").trim()) ? prod.link.trim() : "";
    const precoDeFmt = prod.precoDe ? `R$ ${prod.precoDe}${prod.precoDeCentavos ? "," + prod.precoDeCentavos : ",00"}` : "";
    const precoPorFmt = prod.precoPor ? `R$ ${prod.precoPor}` : (typeof prod.preco === "number" ? prod.preco.toLocaleString("pt-BR", { style: "currency", currency: "BRL" }) : "");
    const lojaLabel = prod.loja === "amazon" ? "Amazon" : prod.loja === "magalu" ? "Magalu" : prod.loja === "shopee" ? "Shopee" : "Mercado Livre";
    const copyPronta = prod.copy || `🔥 *${prod.titulo}*\n💰 *${precoPorFmt}*${prod.desconto ? ` (${prod.desconto})` : ""}\n\n👇 Confira na loja:\n${linkValido || "https://alletechstore.com.br"}`;

    const relacionados = (Array.isArray(lista) ? lista : [])
      .filter(p => p && p.id !== prod.id && p.categoria === prod.categoria)
      .slice(0, 6);

    const relacionadosHtml = relacionados.length > 0 ? `
      <section class="space-y-4">
        <div class="flex items-end justify-between gap-2 flex-wrap">
          <div>
            <h2 class="text-xl sm:text-2xl font-black tracking-tight">🔥 Mais ofertas na mesma categoria</h2>
            <p class="text-xs text-slate-500 dark:text-slate-400">Quem viu este item também aproveitou estes achados verificados.</p>
          </div>
          <a href="index.html?produto=${encodeURIComponent(prod.id)}" class="text-xs font-extrabold text-amber-600 dark:text-brand-yellow hover:underline">
            Ver todos na vitrine →
          </a>
        </div>
        <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          ${relacionados.map(r => {
            const rImg = sanitizarImagemAnuncio(r.imagem_card || r.imagem);
            const rPreco = r.precoPor ? `R$ ${r.precoPor}` : (typeof r.preco === "number" ? r.preco.toLocaleString("pt-BR", { style: "currency", currency: "BRL" }) : "");
            return `
              <a href="anuncio.html?produto=${encodeURIComponent(r.id)}"
                class="group rounded-2xl glass bg-white/90 dark:bg-brand-card/90 border border-slate-200 dark:border-slate-800 overflow-hidden shadow hover:shadow-xl hover:border-brand-yellow/60 transition flex flex-col justify-between">
                <div class="h-44 bg-[#0F172A] flex items-center justify-center p-3 overflow-hidden">
                  <img src="${rImg}" alt="${escaparTextoAnuncio(r.titulo)}" loading="lazy"
                    style="object-fit: contain; width: 100%; height: 100%; image-rendering: auto;"
                    class="group-hover:scale-105 transition duration-300" />
                </div>
                <div class="p-3.5 space-y-1.5">
                  <div class="flex items-center gap-2 flex-wrap">
                    ${rPreco ? `<span class="text-base font-black text-emerald-600 dark:text-emerald-400">${escaparTextoAnuncio(rPreco)}</span>` : ""}
                    ${r.desconto ? `<span class="text-[10px] font-black uppercase px-2 py-0.5 rounded bg-amber-400 text-slate-950">${escaparTextoAnuncio(r.desconto)}</span>` : ""}
                  </div>
                  <h3 class="text-xs font-extrabold text-slate-900 dark:text-white line-clamp-2 leading-snug">${escaparTextoAnuncio(r.titulo)}</h3>
                </div>
              </a>
            `;
          }).join("")}
        </div>
      </section>
    ` : "";

    const parceirosAtivosStrip = parceirosVerificados.filter(p => p && p.ativo).slice(0, 4);
    const parceirosStripHtml = parceirosAtivosStrip.length > 0 ? `
      <section class="space-y-4">
        <div class="flex items-end justify-between gap-2 flex-wrap">
          <div>
            <h2 class="text-xl sm:text-2xl font-black tracking-tight">🛡️ Parceiros de Confiança no DF</h2>
            <p class="text-xs text-slate-500 dark:text-slate-400">Indicações verificadas com atendimento direto pela AlleStore.</p>
          </div>
          <a href="index.html#hub-parceiros" class="text-xs font-extrabold text-emerald-600 dark:text-emerald-400 hover:underline">
            Ver todos os parceiros →
          </a>
        </div>
        <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
          ${parceirosAtivosStrip.map(p => `
            <a href="anuncio.html?parceiro=${encodeURIComponent(p.id)}"
              class="group rounded-2xl glass bg-white/90 dark:bg-brand-card/90 border border-slate-200 dark:border-slate-800 overflow-hidden shadow hover:border-brand-yellow/60 transition flex flex-col">
              <div class="h-28 bg-slate-900 overflow-hidden">
                <img src="${sanitizarImagemAnuncio(p.foto)}" alt="${escaparTextoAnuncio(p.nome)}" loading="lazy"
                  class="w-full h-full object-cover group-hover:scale-105 transition duration-500" />
              </div>
              <div class="p-3 space-y-0.5">
                <h3 class="text-xs font-black text-slate-900 dark:text-white line-clamp-1">${escaparTextoAnuncio(p.nome)}</h3>
                <p class="text-[11px] font-semibold text-amber-600 dark:text-brand-yellow line-clamp-1">${escaparTextoAnuncio(p.servico)}</p>
              </div>
            </a>
          `).join("")}
        </div>
      </section>
    ` : "";

    container.innerHTML = `
      <section class="rounded-3xl glass bg-white/90 dark:bg-brand-card/90 border border-slate-200 dark:border-slate-800 overflow-hidden shadow-2xl">
        <div class="grid grid-cols-1 lg:grid-cols-12">
          <div class="lg:col-span-6 relative min-h-[320px] sm:min-h-[420px] bg-[#0F172A] flex items-center justify-center p-4 overflow-hidden">
            <img src="${imgPrincipal}" alt="${escaparTextoAnuncio(prod.titulo)}"
              style="object-fit: contain; width: 100%; height: 100%; max-height: 520px; image-rendering: auto;" />
          </div>

          <div class="lg:col-span-6 p-6 sm:p-8 flex flex-col justify-between gap-6">
            <div class="space-y-4">
              <div class="flex flex-wrap items-center gap-2">
                <span class="inline-flex items-center gap-1.5 text-xs font-extrabold px-3 py-1 rounded-full bg-amber-500/15 text-amber-700 dark:text-brand-yellow border border-amber-500/30">
                  🛍️ ${escaparTextoAnuncio(lojaLabel)} • Oferta Verificada
                </span>
                ${prod.desconto ? `
                  <span class="text-xs font-black uppercase px-3 py-1 rounded-full bg-emerald-600 text-white">
                    ${escaparTextoAnuncio(prod.desconto)}
                  </span>
                ` : ""}
              </div>

              <h1 class="text-2xl sm:text-3xl font-black tracking-tight text-slate-900 dark:text-white leading-tight">
                ${escaparTextoAnuncio(prod.titulo)}
              </h1>

              <div class="space-y-1">
                <div class="flex items-baseline gap-2.5 flex-wrap">
                  ${precoDeFmt ? `<span class="text-sm font-bold text-slate-400 line-through">${escaparTextoAnuncio(precoDeFmt)}</span>` : ""}
                  <p class="text-3xl sm:text-4xl font-black tracking-tight text-emerald-600 dark:text-emerald-400">
                    ${escaparTextoAnuncio(precoPorFmt)}
                  </p>
                </div>
                ${prod.textoCupom ? `<p class="text-xs font-bold text-amber-600 dark:text-brand-yellow">${escaparTextoAnuncio(prod.textoCupom)}</p>` : ""}
              </div>

              ${prod.opiniao ? `
                <div class="rounded-2xl bg-slate-100 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 p-4 space-y-1">
                  <p class="text-[11px] font-black uppercase tracking-wider text-amber-600 dark:text-brand-yellow">✨ Curadoria AlleStore</p>
                  <p class="text-sm text-slate-700 dark:text-slate-200 leading-relaxed">${escaparTextoAnuncio(prod.opiniao)}</p>
                </div>
              ` : ""}

              ${prod.alerta ? `
                <p class="text-xs font-semibold text-slate-500 dark:text-slate-400">${escaparTextoAnuncio(prod.alerta)}</p>
              ` : ""}
            </div>

            <div class="space-y-2.5 pt-2">
              ${linkValido ? `
                <a href="${escaparTextoAnuncio(linkValido)}" target="_blank" rel="noopener noreferrer"
                  onclick="if (typeof registrarClique === 'function') registrarClique('detalhe_produto_loja', '${escaparTextoAnuncio(prod.id)}')"
                  class="w-full inline-flex items-center justify-center gap-2 bg-brand-yellow hover:bg-yellow-300 text-slate-950 font-black text-sm py-3.5 px-5 rounded-xl transition shadow-lg">
                  <i data-lucide="external-link" class="w-4 h-4"></i>
                  <span>Ver Oferta na ${escaparTextoAnuncio(lojaLabel)}</span>
                </a>
              ` : ""}
              <div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <button type="button" id="btnIndicarProdutoDetalhe"
                  class="inline-flex items-center justify-center gap-2 bg-green-600 hover:bg-green-500 text-white font-extrabold text-xs py-3 px-4 rounded-xl transition shadow">
                  <i data-lucide="share-2" class="w-4 h-4"></i>
                  <span>Indicar no Zap</span>
                </button>
                <a href="index.html?produto=${encodeURIComponent(prod.id)}"
                  class="inline-flex items-center justify-center gap-2 bg-slate-900 dark:bg-slate-800 hover:bg-slate-800 dark:hover:bg-slate-700 text-white font-extrabold text-xs py-3 px-4 rounded-xl transition border border-slate-700">
                  ← Ver categoria na vitrine
                </a>
              </div>
            </div>
          </div>
        </div>
      </section>

      ${relacionadosHtml}
      ${parceirosStripHtml}
    `;

    const btnIndicar = document.getElementById("btnIndicarProdutoDetalhe");
    if (btnIndicar) {
      btnIndicar.addEventListener("click", () => {
        indicarNoWhatsApp(prod.titulo, copyPronta, window.location.href, prod.id);
      });
    }
    const floatBtn = document.getElementById("floatingWaAnuncio");
    if (floatBtn) floatBtn.classList.add("hidden");
    atualizarIconesSeguro();
  } catch (err) {
    console.error("Erro ao carregar detalhes do produto:", err);
  }
}

async function carregarDetalheAnuncio() {
  const container = document.getElementById("anuncioDetalheRoot");
  if (!container) return;

  const params = new URLSearchParams(window.location.search);
  const parceiroParam = params.get("parceiro");
  if (parceiroParam) {
    await renderizarDetalheParceiro(parceiroParam, container);
    return;
  }
  const produtoParam = params.get("produto");
  if (produtoParam) {
    await renderizarDetalheProduto(produtoParam, container);
    return;
  }
  const idParam = params.get("id");

  try {
    const resp = await fetch(`anuncios.json?v=${Date.now()}`);
    if (!resp.ok) throw new Error("Falha ao carregar anuncios.json");
    const lista = await resp.json();
    const item = Array.isArray(lista)
      ? lista.find(a => a && a.id === idParam && a.ativo)
      : null;

    if (!item) {
      document.title = "Anúncio não encontrado • Alle Store";
      container.innerHTML = `
        <section class="rounded-3xl glass bg-white/90 dark:bg-brand-card/90 border border-slate-200 dark:border-slate-800 p-10 text-center max-w-xl mx-auto space-y-4 shadow-xl">
          <div class="w-14 h-14 mx-auto rounded-2xl bg-amber-500/15 text-amber-600 dark:text-brand-yellow flex items-center justify-center">
            <i data-lucide="search-x" class="w-7 h-7"></i>
          </div>
          <h1 class="text-2xl font-black tracking-tight">Anúncio não encontrado</h1>
          <p class="text-sm text-slate-600 dark:text-slate-300">
            Este anúncio pode ter sido vendido ou removido da Rede de Amigos. Confira as ofertas disponíveis na vitrine da Alle Store!
          </p>
          <a href="index.html"
            class="inline-flex items-center justify-center gap-2 bg-brand-yellow hover:bg-yellow-300 text-slate-950 font-extrabold text-sm px-6 py-3 rounded-xl transition shadow">
            ← Voltar para a Alle Store
          </a>
        </section>
      `;
      atualizarIconesSeguro();
      return;
    }

    document.title = `${item.titulo}${item.subtitulo ? " • " + item.subtitulo : ""} | Alle Store`;
    const ativosLista = Array.isArray(lista) ? lista.filter(a => a && a.ativo) : [];
    _anunciosAtivosCache = ativosLista;
    const barraNavHtml = construirBarraTransitoDetalhe("anuncio", item.id, ativosLista);
    galeriaAtual = Array.isArray(item.galeria) ? item.galeria : [];

    const destaquesHtml = (Array.isArray(item.destaques) ? item.destaques : [])
      .map(d => `
        <span class="inline-flex items-center gap-1.5 text-xs font-extrabold px-3 py-1.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-100 border border-slate-200 dark:border-slate-700">
          <i data-lucide="check-circle-2" class="w-3.5 h-3.5 text-emerald-500"></i>
          ${escaparTextoAnuncio(d)}
        </span>
      `).join("");

    const temVideo = Boolean(item.video && item.video.url);
    const videoEmDestaque = Boolean(temVideo && item.video.destaque !== false);
    const videoUrlSeguro = temVideo ? sanitizarImagemAnuncio(item.video.url) : "";
    const videoPosterSeguro = temVideo ? sanitizarImagemAnuncio(item.video.poster || item.imagem_capa) : "";
    const videoHtml = (temVideo && !videoEmDestaque) ? `
      <!-- VÍDEO REAL DO ANÚNCIO -->
      <section id="videoAnuncio" class="space-y-4 scroll-mt-24">
        <div class="flex items-center justify-between gap-2 flex-wrap">
          <div>
            <h2 class="text-xl sm:text-2xl font-black tracking-tight">🎬 Vídeo Real do Produto</h2>
            <p class="text-xs text-slate-500 dark:text-slate-400">${escaparTextoAnuncio(item.video.legenda || "Veja todos os detalhes em movimento antes de fechar.")}</p>
          </div>
          <span class="text-xs font-bold px-3 py-1 rounded-full bg-emerald-500/15 text-emerald-700 dark:text-emerald-400 border border-emerald-500/25">
            Vídeo verificado
          </span>
        </div>

        <div class="rounded-3xl glass bg-slate-950 border border-slate-200 dark:border-slate-800 overflow-hidden shadow-xl max-w-2xl mx-auto">
          <video controls playsinline preload="metadata" poster="${videoPosterSeguro}"
            class="w-full max-h-[520px] bg-black object-contain">
            <source src="${videoUrlSeguro}" type="video/mp4" />
            Seu navegador não suporta a reprodução de vídeo HTML5.
          </video>
        </div>
      </section>
    ` : "";

    const fotoPosicaoDetalhe = escaparTextoAnuncio(item.foto_posicao || "");
    const galeriaHtml = galeriaAtual.map((foto, idx) => `
      <figure class="group cursor-pointer rounded-2xl glass bg-white/85 dark:bg-brand-card/85 border border-slate-200 dark:border-slate-800 overflow-hidden shadow-md hover:shadow-xl hover:border-brand-yellow/60 transition"
        data-lightbox-index="${idx}">
        <div class="relative aspect-[4/3] bg-slate-200 dark:bg-slate-900 overflow-hidden">
          <img src="${sanitizarImagemAnuncio(foto.url)}" alt="${escaparTextoAnuncio(foto.legenda || item.titulo)}" loading="lazy"
            class="w-full h-full object-cover ${fotoPosicaoDetalhe} group-hover:scale-105 transition duration-500" />
          <span class="absolute bottom-2 right-2 w-8 h-8 rounded-full bg-slate-950/70 text-white flex items-center justify-center opacity-0 group-hover:opacity-100 transition">
            <i data-lucide="maximize-2" class="w-4 h-4"></i>
          </span>
        </div>
        <figcaption class="px-3.5 py-2.5 text-xs font-bold text-slate-700 dark:text-slate-200 text-center">
          ${escaparTextoAnuncio(foto.legenda || `Foto ${idx + 1}`)}
        </figcaption>
      </figure>
    `).join("");

    const midiasAnuncio = [];
    if (temVideo) {
      midiasAnuncio.push({
        tipo: "video",
        url: videoUrlSeguro,
        poster: videoPosterSeguro,
        legenda: item.video.legenda || item.titulo,
        lightboxIdx: -1
      });
    }
    const urlsAnuncioVistas = new Set();
    galeriaAtual.forEach((foto, idx) => {
      const u = sanitizarImagemAnuncio(foto.url);
      if (!urlsAnuncioVistas.has(u)) {
        urlsAnuncioVistas.add(u);
        midiasAnuncio.push({
          tipo: "foto",
          url: u,
          legenda: foto.legenda || item.titulo,
          fitClass: `object-cover ${fotoPosicaoDetalhe}`,
          lightboxIdx: idx
        });
      }
    });
    if (midiasAnuncio.length === 0 && item.imagem_capa) {
      midiasAnuncio.push({
        tipo: "foto",
        url: sanitizarImagemAnuncio(item.imagem_capa),
        legenda: item.titulo,
        fitClass: `object-cover ${fotoPosicaoDetalhe}`,
        lightboxIdx: 0
      });
    }

    container.innerHTML = `
      ${barraNavHtml}
      <!-- HERO DO ANÚNCIO -->
      <section class="rounded-3xl glass bg-white/90 dark:bg-brand-card/90 border border-slate-200 dark:border-slate-800 overflow-hidden shadow-2xl">
        <div class="grid grid-cols-1 lg:grid-cols-12">
          <div id="detalhePalcoMidia" data-badge-topo="${escaparTextoAnuncio(item.badge_topo || "")}"
            class="lg:col-span-7 relative min-h-[300px] sm:min-h-[420px] bg-black flex items-center justify-center overflow-hidden">
          </div>

          <div class="lg:col-span-5 p-6 sm:p-8 flex flex-col justify-between gap-6">
            <div class="space-y-4">
              <div class="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-700 dark:text-emerald-400 bg-emerald-500/10 border border-emerald-500/25 px-3 py-1 rounded-full">
                ${escaparTextoAnuncio(item.selo_confianca || "🛡️ Procedência Verificada • Rede de Amigos")}
              </div>

              <div>
                <h1 class="text-3xl sm:text-4xl font-black tracking-tight text-slate-900 dark:text-white leading-tight">
                  ${escaparTextoAnuncio(item.titulo)}
                </h1>
                ${item.subtitulo ? `<p class="text-base font-bold text-slate-500 dark:text-slate-400 mt-1">${escaparTextoAnuncio(item.subtitulo)}</p>` : ""}
              </div>

              <div class="pt-1">
                <span class="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 block">Valor promocional</span>
                <div class="flex items-baseline gap-2.5 flex-wrap">
                  ${item.preco_de ? `<span class="text-sm sm:text-base font-bold text-slate-400 line-through">${escaparTextoAnuncio(item.preco_de)}</span>` : ""}
                  <p class="text-3xl sm:text-4xl font-black tracking-tight text-emerald-600 dark:text-emerald-400">
                    ${escaparTextoAnuncio(item.preco)}
                  </p>
                </div>
              </div>

              ${destaquesHtml ? `<div class="flex flex-wrap gap-2">${destaquesHtml}</div>` : ""}

              <p class="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                ${escaparTextoAnuncio(item.descricao)}
              </p>
            </div>

            <div class="flex items-center gap-2.5 pt-2">
              <a href="#galeria"
                class="flex-1 inline-flex items-center justify-center gap-2 bg-slate-900 dark:bg-slate-800 hover:bg-slate-800 dark:hover:bg-slate-700 text-white font-extrabold text-sm py-3.5 px-4 rounded-xl transition border border-slate-700 shadow">
                <i data-lucide="images" class="w-4 h-4 text-brand-yellow"></i>
                <span>Ver Galeria</span>
              </a>
              <button type="button"
                data-wa-b64="${escaparTextoAnuncio(item.whatsapp_b64)}"
                data-wa-msg="${encodeURIComponent(item.whatsapp_mensagem || "")}"
                class="btn-wa-codificado flex-1 inline-flex items-center justify-center gap-2 bg-green-600 hover:bg-green-500 text-white font-extrabold text-sm py-3.5 px-4 rounded-xl transition shadow-lg shadow-green-600/25">
                <i data-lucide="message-circle" class="w-4 h-4"></i>
                <span>Tenho Interesse</span>
              </button>
              <button type="button"
                onclick="indicarAnuncioPorId('${escaparTextoAnuncio(item.id)}')"
                title="Compartilhar no WhatsApp"
                aria-label="Compartilhar ${escaparTextoAnuncio(item.titulo)} no WhatsApp"
                class="shrink-0 w-12 h-12 inline-flex items-center justify-center rounded-xl bg-slate-100 hover:bg-[#10B981]/15 dark:bg-slate-800 dark:hover:bg-[#10B981]/20 text-slate-600 hover:text-[#10B981] dark:text-slate-300 dark:hover:text-[#10B981] border border-slate-300 dark:border-slate-700 transition">
                <i data-lucide="share-2" class="w-5 h-5"></i>
              </button>
            </div>
          </div>
        </div>
      </section>

      ${videoHtml}

      <!-- GALERIA INTERATIVA -->
      <section id="galeria" class="space-y-4 scroll-mt-24">
        <div class="flex items-center justify-between gap-2 flex-wrap">
          <div>
            <h2 class="text-xl sm:text-2xl font-black tracking-tight">📸 Galeria de Fotos</h2>
            <p class="text-xs text-slate-500 dark:text-slate-400">Toque em qualquer imagem para ampliar em tela cheia.</p>
          </div>
          <span class="text-xs font-bold px-3 py-1 rounded-full bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-200">
            ${galeriaAtual.length} fotos reais
          </span>
        </div>

        <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          ${galeriaHtml}
        </div>
      </section>
    `;

    if (midiasAnuncio.length > 0) {
      _palcoMidiasDetalhe = midiasAnuncio;
      _palcoMidiaIdx = 0;
      renderizarPalcoMidiaDetalhe();
    }

    // Configura o botão flutuante de WhatsApp
    const fab = document.getElementById("fabWhatsAppAnuncio");
    if (fab) {
      fab.dataset.waB64 = item.whatsapp_b64 || "";
      fab.dataset.waMsg = encodeURIComponent(item.whatsapp_mensagem || "");
      fab.classList.remove("hidden");
      vincularBotoesWhatsAppCodificados(fab.parentElement || document);
    }

    // Vincula botões WhatsApp e cliques na galeria
    vincularBotoesWhatsAppCodificados(container);
    container.querySelectorAll("[data-lightbox-index]").forEach(el => {
      el.addEventListener("click", () => abrirLightbox(Number(el.dataset.lightboxIndex)));
    });
    document.getElementById("heroCoverTrigger")?.addEventListener("click", () => {
      const idxCapa = galeriaAtual.findIndex(f => f.url === item.imagem_capa);
      abrirLightbox(idxCapa >= 0 ? idxCapa : 0);
    });

    atualizarIconesSeguro();
  } catch (err) {
    console.error("Erro ao carregar detalhes do anúncio:", err);
  }
}

// Eventos globais do Lightbox (apenas em anuncio.html)
document.getElementById("lightboxClose")?.addEventListener("click", fecharLightbox);
document.getElementById("lightboxPrev")?.addEventListener("click", () => navegarLightbox(-1));
document.getElementById("lightboxNext")?.addEventListener("click", () => navegarLightbox(1));
document.getElementById("lightboxModal")?.addEventListener("click", (e) => {
  if (e.target.id === "lightboxModal") fecharLightbox();
});
document.addEventListener("keydown", (e) => {
  const modal = document.getElementById("lightboxModal");
  if (!modal || modal.classList.contains("hidden")) return;
  if (e.key === "Escape") fecharLightbox();
  if (e.key === "ArrowLeft") navegarLightbox(-1);
  if (e.key === "ArrowRight") navegarLightbox(1);
});

// ================= HUB DE PARCEIROS (DATA-DRIVEN • ZERO TELEFONE EM TEXTO PLANO) =================
const parceirosVerificados = [
  {
    id: "gustavo-veloso-evogard-protecao-veicular",
    ativo: true,
    nome: "Evogard Proteção Veicular",
    marcaBanner: "Evogard Proteção Veicular",
    iconeBanner: "🛡️",
    servico: "Carro e Moto • Gustavo Veloso",
    categoria: "Proteção Veicular",
    badgeSuperior: "🛡️ PROTEÇÃO VEICULAR",
    badgeInferior: "🌐 100% Online • DF e Entorno",
    credencial: "",
    descricao: "Envie sua placa e faça sua cotação gratuita em minutos.",
    destaques: [
      "Até 30% de economia",
      "1ª parcela só p/ 30 dias"
    ],
    abrangencia: "100% Online • DF e Entorno",
    foto: "assets/parceiros/evogard-protecao-card.jpg",
    fotoPosicao: "object-center",
    galeria: [
      {
        url: "assets/parceiros/evogard-logo.png",
        legenda: "Evogard Proteção Veicular • Cotação Gratuita (Gustavo Veloso)"
      },
      {
        url: "assets/parceiros/evogard-15122026.jpeg",
        legenda: "Material Oficial — Proteção Veicular DF e Entorno"
      }
    ],
    whatsappBase64: "NTU2MTk5OTQyMTA0NQ==",
    whatsappMensagem: "Olá Gustavo! Vim pela indicação da AlleStore e gostaria de enviar a placa do meu veículo para fazer uma cotação gratuita de proteção veicular.",
    whatsappBtnLabel: "Falar no WhatsApp",
    seloTopo: "Parceiro Oficial AlleStore",
    cupom: "ALLESTORE",
    badgeCupom: "Cupom: ALLESTORE"
  },
  {
    id: "kelvis-lima-consultoria-fitness",
    ativo: true,
    nome: "Kelvis Lima — Personal Trainer & Nutrição Online",
    iconeBanner: "💪",
    servico: "Treino e Nutrição personalizados • Online Brasil e Exterior",
    categoria: "Saúde & Fitness",
    credencial: "Pós-Graduado em Nutrição e Ed. Física • Indicações Verificadas",
    descricao: "Te ajudo a transformar seu corpo de forma rápida e eficiente com acompanhamento individualizado.",
    destaques: [
      "Treino e Nutrição personalizados",
      "Acompanhamento Online"
    ],
    abrangencia: "ONLINE • Brasil e Exterior",
    foto: "assets/parceiros/kelvis-nutricao-fitness.jpg",
    fotoPosicao: "object-center",
    galeria: [
      {
        url: "assets/parceiros/kelvis-lima.jpg",
        legenda: "Kelvis Lima — Personal Trainer & Nutrição Online"
      }
    ],
    whatsappBase64: "NTU2MTk4NDI4ODgyNg==",
    whatsappBtnLabel: "Falar no WhatsApp",
    instagramHandle: "@kellvisslima",
    instagramUrl: "https://instagram.com/kellvisslima",
    seloTopo: "Indicações Verificadas • Parceiros de Confiança",
    cupom: "ALLESTORE",
    badgeCupom: "Indicação AlleStore • Cupom: ALLESTORE"
  },
  {
    id: "capital-das-chaves-chaveiro-df",
    ativo: true,
    nome: "Capital das Chaves",
    marcaBanner: "Capital das Chaves",
    iconeBanner: "🔑",
    servico: "Chaveiro Automotivo e Residencial",
    categoria: "Chaveiro",
    badgeSuperior: "🔑 CHAVEIRO VERIFICADO",
    badgeInferior: "📍 Brasília, DF e Entorno",
    credencial: "Atendimento em Brasília, DF e Entorno",
    descricao: "Chaves simples, portas e portões, chaves de veículos (diversos modelos).",
    destaques: [
      "Chaves simples",
      "Portas e portões",
      "Chaves de veículos (diversos modelos)"
    ],
    abrangencia: "Brasília, DF e Entorno",
    foto: "assets/parceiros/capital-das-chaves-card.jpg",
    fotoPosicao: "object-center",
    galeria: [
      {
        url: "assets/parceiros/capital-das-chaves-15122026.jpeg",
        legenda: "Capital das Chaves — Chaveiro Automotivo e Residencial (DF e Entorno)"
      }
    ],
    whatsappBase64: "NTU2MTk2MjM2MTcx",
    whatsappMensagem: "Olá! Vim pela AlleStore e gostaria de um orçamento.",
    whatsappBtnLabel: "Entrar em Contato",
    seloTopo: "Indicações Verificadas • Parceiros de Confiança",
    cupom: "",
    badgeCupom: "Atendimento Direto • Brasília, DF e Entorno"
  },
  {
    id: "mh-infostore",
    ativo: true,
    nome: "MH INFOSTORE",
    marcaBanner: "MH INFOSTORE",
    iconeBanner: "💻",
    servico: "Edgar • Assistência Técnica & Serviços Digitais",
    categoria: "Assistência & Serviços Digitais",
    badgeSuperior: "INDICAÇÕES VERIFICADAS • PARCEIROS DE CONFIANÇA",
    badgeInferior: "📍 Brasília, DF • Atendimento Presencial & WhatsApp",
    credencial: "📍 Brasília, DF • Atendimento Presencial & WhatsApp",
    descricao: "Manutenção ágil de notebooks, emissão de documentos, impressões e acessórios com atendimento de confiança.",
    destaques: [
      "Manutenção & Formatação (a partir de R$ 80)",
      "Impressões, Plastificação & Xerox",
      "2ª Via de Documentos, Contratos & Currículos"
    ],
    abrangencia: "Brasília, DF • Atendimento Presencial & WhatsApp",
    foto: "assets/parceiros/mh-infostore-card.jpg",
    fotoPosicao: "object-center",
    galeria: [
      {
        url: "assets/parceiros/mh-infostore.jpeg",
        legenda: "MH InfoStore — Assistência Técnica & Serviços Digitais (Brasília, DF)"
      }
    ],
    localizacao: {
      nomeLocal: "MH InfoStore / MH Lan House",
      endereco: "St. L Norte EQNL 21/23 CL — Taguatinga, Brasília - DF",
      horario: "Atendimento Presencial e via WhatsApp",
      avaliacao: "4,5 ★ no Google (Serviços no local)",
      mapaEmbedUrl: "https://www.google.com/maps?q=St.+L+Norte+EQNL+21%2F23+CL+Taguatinga+Bras%C3%ADlia+DF&output=embed",
      rotasUrl: "https://www.google.com/maps/search/?api=1&query=St.+L+Norte+EQNL+21%2F23+CL+Taguatinga+Bras%C3%ADlia+DF"
    },
    whatsappBase64: "NTU2MTk4MjE3MjgwOA==",
    whatsappMensagem: "Olá, Edgar! Vim pelo portal AlleStore e gostaria de um atendimento.",
    whatsappBtnLabel: "Falar no WhatsApp",
    indicarMensagem: "💻📄 Olha essa indicação de confiança aqui no DF: *MH InfoStore* (manutenção de notebooks, formatação, impressões via WhatsApp e documentos). Vi em Parceiros de Confiança da AlleStore: https://alletechstore.com.br/#hub-parceiros",
    seloTopo: "INDICAÇÕES VERIFICADAS • PARCEIROS DE CONFIANÇA",
    cupom: "ALLESTORE",
    badgeCupom: "Indicação AlleStore • Cupom: ALLESTORE"
  }
];

let _anunciosAtivosCache = [];

async function indicarNoWhatsApp(titulo, textoMensagem, urlAncora, trackingId = "indicacao") {
  if (typeof registrarClique === "function") {
    registrarClique("indicar_zap", trackingId);
  }
  const msgFinal = String(textoMensagem || "").trim();
  if (typeof navigator !== "undefined" && typeof navigator.share === "function") {
    try {
      await navigator.share({
        title: titulo || "AlleStore — Indicação Verificada",
        text: msgFinal,
        url: urlAncora || "https://alletechstore.com.br"
      });
      return;
    } catch (err) {
      if (err && err.name === "AbortError") return;
    }
  }
  const waUrl = `https://wa.me/?text=${encodeURIComponent(msgFinal)}`;
  window.open(waUrl, "_blank", "noopener,noreferrer");
}

function indicarOnixDestaque() {
  const texto = [
    "🚗🔥 *ANÚNCIO VERIFICADO NO DF — CHEVROLET ONIX 2023!* 🛡️",
    "",
    "Olha esse carro de procedência na *Rede de Amigos da AlleStore*:",
    "• *Chevrolet Onix 2023 1.0 Turbo LT Automático*",
    "• *BAIXOU:* de ~R$ 71.990~ por *R$ 69.900,00*",
    "• *Única dona* • *52.584 km* • *IPVA 2026 Pago*",
    "• *Garantia de fábrica de 10 anos na correia dentada*",
    "",
    "👉 Veja fotos e detalhes direto no portal:",
    "https://alletechstore.com.br/#rede-amigos"
  ].join("\n");
  indicarNoWhatsApp("Chevrolet Onix 2023 — Rede de Amigos AlleStore", texto, "https://alletechstore.com.br/#rede-amigos", "onix_destaque");
}

function indicarAnuncioPorId(anuncioId) {
  if (anuncioId === "veiculo-onix-turbo-lt") {
    indicarOnixDestaque();
    return;
  }
  const item = _anunciosAtivosCache.find(a => a && a.id === anuncioId);
  const titulo = item ? item.titulo : "Anúncio Verificado";
  const preco = item && item.preco ? ` por *${item.preco}*` : "";
  const subtitulo = item && item.subtitulo ? `\n• ${item.subtitulo}` : "";
  const texto = [
    `🛡️ *INDICAÇÃO REDE DE AMIGOS • ALLESTORE!*`,
    "",
    `Dá uma olhada nesse anúncio verificado:${subtitulo}`,
    `✅ *${titulo}*${preco}`,
    "",
    "👉 Veja fotos, vídeo e detalhes no portal:",
    "https://alletechstore.com.br/#rede-amigos"
  ].join("\n");
  indicarNoWhatsApp(`${titulo} — AlleStore`, texto, "https://alletechstore.com.br/#rede-amigos", anuncioId || "anuncio");
}

function indicarParceiroPorId(parceiroId) {
  const parceiro = parceirosVerificados.find(p => p && p.id === parceiroId);
  const nome = parceiro ? parceiro.nome : "Parceiro Verificado";
  const servico = parceiro ? parceiro.servico : "Serviço verificado no DF";
  const texto = (parceiro && parceiro.indicarMensagem) || [
    `🤝 *INDICAÇÃO VERIFICADA — PARCEIROS DE CONFIANÇA ALLESTORE!* 🛡️`,
    "",
    `Te recomendo conhecer *${nome}*:`,
    `✅ ${servico}`,
    `🎟️ Fale que veio pela *AlleStore* (cupom *ALLESTORE*)`,
    "",
    "👉 Fale direto pelo portal:",
    "https://alletechstore.com.br/#hub-parceiros"
  ].join("\n");
  indicarNoWhatsApp(`${nome} — Parceiros de Confiança AlleStore`, texto, "https://alletechstore.com.br/#hub-parceiros", parceiroId || "parceiro");
}

function irParaEvogardOnix() {
  if (typeof registrarClique === "function") {
    registrarClique("cross_sell_onix_evogard", "veiculo-onix-turbo-lt");
  }
  const cardEvogard = document.querySelector('[data-parceiro-card="gustavo-veloso-evogard-protecao-veicular"]');
  if (cardEvogard) {
    cardEvogard.scrollIntoView({ behavior: "smooth", block: "center" });
    cardEvogard.classList.add("ring-4", "ring-brand-yellow", "ring-offset-2", "dark:ring-offset-slate-950");
    setTimeout(() => {
      cardEvogard.classList.remove("ring-4", "ring-brand-yellow", "ring-offset-2", "dark:ring-offset-slate-950");
    }, 2600);
    return;
  }
  const evogard = parceirosVerificados.find(p => p.id === "gustavo-veloso-evogard-protecao-veicular");
  if (evogard && evogard.whatsappBase64) {
    abrirWhatsAppParceiro(
      evogard.whatsappBase64,
      evogard.nome,
      "ALLESTORE",
      "Olá Gustavo! Vi o Chevrolet Onix 2023 na Rede de Amigos da AlleStore (cupom ALLESTORE) e gostaria de simular a proteção veicular Evogard para ele."
    );
  }
}

function abrirWhatsAppParceiro(base64, nomeParceiro, cupom, mensagemPersonalizada = "") {
  if (!base64) return;
  try {
    const numero = atob(String(base64).trim()).replace(/\D/g, "");
    if (!numero || numero.length < 10) throw new Error("Número inválido");
    const primeiroNome = String(nomeParceiro || "").trim().split(/\s+/)[0] || "parceiro";
    const trechoCupom = cupom ? ` (cupom ${cupom})` : "";
    const mensagem = mensagemPersonalizada
      || `Olá ${primeiroNome}! Vim pela indicação da Rede de Amigos do portal Alle Store${trechoCupom} e gostaria de saber mais sobre a consultoria fitness.`;
    if (typeof registrarClique === "function") {
      registrarClique("parceiro_whatsapp", primeiroNome.toLowerCase());
    }
    window.open(`https://wa.me/${numero}?text=${encodeURIComponent(mensagem)}`, "_blank", "noopener,noreferrer");
  } catch {
    mostrarAvisoRedeAmigos("Não foi possível abrir o WhatsApp agora.");
  }
}

function vincularBotoesWhatsAppParceiro(root = document) {
  root.querySelectorAll(".btn-wa-parceiro").forEach(btn => {
    if (btn.dataset.parceiroWaBound === "1") return;
    btn.dataset.parceiroWaBound = "1";
    btn.addEventListener("click", () => {
      abrirWhatsAppParceiro(
        btn.dataset.parceiroWaB64 || "",
        btn.dataset.parceiroNome || "",
        btn.dataset.parceiroCupom || "",
        decodeURIComponent(btn.dataset.parceiroMsg || "")
      );
    });
  });
}

function obterIniciaisParceiro(nome) {
  return String(nome || "AS")
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map(p => p[0]?.toUpperCase() || "")
    .join("");
}

async function copiarCupomParceiro(codigo, btnEl) {
  if (!codigo) return;
  try {
    await navigator.clipboard.writeText(codigo);
  } catch {
    const ta = document.createElement("textarea");
    ta.value = codigo;
    document.body.appendChild(ta);
    ta.select();
    document.execCommand("copy");
    ta.remove();
  }
  if (typeof registrarClique === "function") {
    registrarClique("parceiro_cupom", codigo);
  }
  if (btnEl) {
    if (!btnEl.dataset.textoOriginal) btnEl.dataset.textoOriginal = btnEl.innerHTML;
    btnEl.innerHTML = `<i data-lucide="check" class="w-4 h-4"></i><span>Cupom copiado!</span>`;
    atualizarIconesSeguro();
    clearTimeout(btnEl._copyTimer);
    btnEl._copyTimer = setTimeout(() => {
      btnEl.innerHTML = btnEl.dataset.textoOriginal;
      atualizarIconesSeguro();
    }, 2000);
  }
}

function criarCardParceiro(parceiro) {
  if (parceiro.layoutUnificado) {
    const servicosCapsulas = (Array.isArray(parceiro.destaques) ? parceiro.destaques : [])
      .slice(0, 3)
      .map(d => `
        <div class="inline-flex items-center gap-1.5 text-[11px] font-semibold px-3 py-1.5 rounded-full bg-white/[0.07] border border-white/15 text-emerald-50/95 leading-snug">
          <span class="text-emerald-400 font-black">✓</span>
          <span>${escaparTextoAnuncio(d)}</span>
        </div>
      `)
      .join("");

    return `
      <article data-parceiro-card="${escaparTextoAnuncio(parceiro.id)}"
        class="rounded-3xl bg-gradient-to-b from-[#2B3B36] to-[#23302C] border border-slate-700/50 shadow-md p-5 sm:p-6 flex flex-col justify-between gap-5 text-white">
        <div class="space-y-4">
          <div class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-500/15 border border-emerald-400/35 text-emerald-300 text-[10px] font-extrabold uppercase tracking-wider">
            <i data-lucide="check-circle-2" class="w-3.5 h-3.5 text-emerald-400 shrink-0"></i>
            <span>${escaparTextoAnuncio(parceiro.seloTopo || "PARCEIRO VERIFICADO • ALLESTORE")}</span>
          </div>

          <div class="flex items-start gap-3.5">
            <div class="w-12 h-12 rounded-2xl bg-gradient-to-br from-emerald-400/25 to-emerald-600/10 border border-emerald-400/40 shadow-[0_0_20px_rgba(16,185,129,0.22)] flex items-center justify-center shrink-0">
              <i data-lucide="laptop" class="w-6 h-6 text-emerald-300"></i>
            </div>
            <div class="min-w-0 space-y-1">
              <h3 class="text-lg sm:text-xl font-black tracking-wide uppercase text-white leading-tight">
                ${escaparTextoAnuncio(parceiro.marcaBanner || parceiro.nome)}
              </h3>
              <p class="text-xs font-bold text-amber-300 leading-snug">
                ${escaparTextoAnuncio(parceiro.servico)}
              </p>
              ${parceiro.credencial ? `
                <p class="text-[11px] font-medium text-emerald-100/80 pt-0.5 leading-snug">
                  ${escaparTextoAnuncio(parceiro.credencial)}
                </p>
              ` : ""}
            </div>
          </div>

          <p class="text-xs text-emerald-50/90 leading-relaxed">
            ${escaparTextoAnuncio(parceiro.descricao)}
          </p>

          ${servicosCapsulas ? `
            <div class="flex flex-col items-start gap-2">
              ${servicosCapsulas}
            </div>
          ` : ""}

          ${parceiro.badgeCupom ? `
            <button type="button"
              data-copiar-cupom="${escaparTextoAnuncio(parceiro.cupom || "")}"
              class="btn-copiar-cupom-parceiro inline-flex items-center gap-1.5 text-[11px] font-extrabold px-3 py-1.5 rounded-full bg-amber-400/15 hover:bg-amber-400/25 border border-amber-300/45 text-amber-300 transition">
              <span>🎟️</span>
              <span>${escaparTextoAnuncio(parceiro.badgeCupom)}</span>
            </button>
          ` : ""}
        </div>

        <div class="space-y-2 pt-1">
          ${parceiro.whatsappBase64 ? `
            <button type="button"
              data-parceiro-wa-b64="${escaparTextoAnuncio(parceiro.whatsappBase64)}"
              data-parceiro-nome="${escaparTextoAnuncio(parceiro.nome)}"
              data-parceiro-cupom="${escaparTextoAnuncio(parceiro.cupom || "")}"
              data-parceiro-msg="${encodeURIComponent(parceiro.whatsappMensagem || "")}"
              class="btn-wa-parceiro w-full inline-flex items-center justify-center gap-2 bg-[#10B981] hover:bg-[#059669] text-slate-950 font-black text-xs sm:text-sm py-3 px-4 rounded-xl transition shadow-lg shadow-emerald-500/20">
              <i data-lucide="message-circle" class="w-4 h-4"></i>
              <span>${escaparTextoAnuncio(parceiro.whatsappBtnLabel || "Falar no WhatsApp")}</span>
            </button>
          ` : ""}
          <button type="button"
            onclick="indicarParceiroPorId('${escaparTextoAnuncio(parceiro.id)}')"
            class="w-full inline-flex items-center justify-center gap-1.5 bg-white/10 hover:bg-white/15 text-emerald-100 border border-white/15 font-bold text-xs py-2 px-3 rounded-xl transition">
            <i data-lucide="share-2" class="w-3.5 h-3.5"></i>
            <span>Indicar no Zap</span>
          </button>
        </div>
      </article>
    `;
  }

  const temFoto = Boolean(parceiro.foto);
  const fotoSegura = temFoto ? sanitizarImagemAnuncio(parceiro.foto) : "";
  const fotoPos = escaparTextoAnuncio(parceiro.fotoPosicao || "object-[center_35%]");
  const iniciais = escaparTextoAnuncio(obterIniciaisParceiro(parceiro.nome));
  const temInstagram = Boolean(parceiro.instagramUrl && /^https:\/\/(www\.)?instagram\.com\//i.test(parceiro.instagramUrl));
  const instaSeguro = temInstagram ? parceiro.instagramUrl : "";
  const temCupom = Boolean(parceiro.cupom);
  const fotoFitCard = escaparTextoAnuncio(parceiro.fotoFit || `object-cover ${fotoPos}`);
  const destaquesCardHtml = (Array.isArray(parceiro.destaques) ? parceiro.destaques : [])
    .slice(0, 3)
    .map(d => `<span class="text-[11px] font-bold px-2.5 py-1 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700">✓ ${escaparTextoAnuncio(d)}</span>`)
    .join("");
  const labelBtnWaCard = escaparTextoAnuncio(parceiro.whatsappBtnLabel || "Falar no WhatsApp");
  const gridExtrasCard = (temInstagram && temCupom) ? "grid-cols-2" : "grid-cols-1";

  const detalheParceiroUrl = `anuncio.html?parceiro=${encodeURIComponent(parceiro.id)}`;
  return `
    <article data-parceiro-card="${escaparTextoAnuncio(parceiro.id)}" class="group flex flex-col justify-between rounded-3xl glass bg-white/85 dark:bg-brand-card/85 border border-slate-200 dark:border-slate-800 overflow-hidden shadow-lg hover:shadow-2xl hover:border-amber-500/50 transition duration-300">
      <div>
        <a href="${detalheParceiroUrl}" class="block relative h-56 bg-gradient-to-br from-slate-900 via-emerald-950 to-sky-950 overflow-hidden">
          ${temFoto ? `
            <div class="parceiro-fallback hidden w-full h-full flex items-center justify-center text-4xl font-black tracking-tight text-brand-yellow/90 select-none">
              ${iniciais}
            </div>
            <img src="${fotoSegura}" alt="${escaparTextoAnuncio(parceiro.nome)} — ${escaparTextoAnuncio(parceiro.servico)}" loading="lazy"
              onerror="this.classList.add('hidden'); this.previousElementSibling.classList.remove('hidden');"
              class="w-full h-full ${fotoFitCard} group-hover:scale-105 transition duration-500" />
          ` : `
            <div class="w-full h-full flex flex-col items-center justify-center gap-2 px-5 text-center">
              <div class="w-16 h-16 rounded-2xl bg-brand-yellow/15 border border-brand-yellow/40 flex items-center justify-center text-3xl shadow-lg">${escaparTextoAnuncio(parceiro.iconeBanner || "🛡️")}</div>
              <p class="text-base font-black tracking-wide uppercase text-white">${escaparTextoAnuncio(parceiro.marcaBanner || parceiro.nome)}</p>
              <p class="text-xs font-semibold text-emerald-200/90">${escaparTextoAnuncio(parceiro.servico)}</p>
            </div>
          `}
          <div class="absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-slate-950/65 to-transparent pointer-events-none"></div>

          <span class="absolute top-3 left-3 z-10 inline-flex items-center gap-1 text-[10px] font-black uppercase tracking-wider px-2.5 py-1 rounded-full bg-emerald-600 text-white shadow">
            ${escaparTextoAnuncio(parceiro.badgeSuperior || `🛡️ ${parceiro.seloTopo || "Parceiro Verificado • Indicação Alle Store"}`)}
          </span>
          ${parceiro.categoria ? `
            <span class="absolute top-3 right-3 z-10 text-[10px] font-bold px-2.5 py-1 rounded-full bg-slate-900/80 text-white backdrop-blur">
              ${escaparTextoAnuncio(parceiro.categoria)}
            </span>
          ` : ""}
          ${parceiro.abrangencia ? `
            <span class="absolute bottom-2.5 left-3 z-10 inline-flex items-center gap-1 text-[10px] font-extrabold px-2.5 py-0.5 rounded-full bg-white/90 dark:bg-slate-900/90 text-slate-900 dark:text-slate-100 shadow">
              ${escaparTextoAnuncio(parceiro.badgeInferior || `🌎 ${parceiro.abrangencia}`)}
            </span>
          ` : ""}
        </a>

        <div class="p-5 space-y-3">
          <div>
            <h4 class="text-lg font-black tracking-tight text-slate-900 dark:text-white leading-tight">
              <a href="${detalheParceiroUrl}" class="hover:text-amber-600 dark:hover:text-brand-yellow transition">${escaparTextoAnuncio(parceiro.nome)}</a>
            </h4>
            <p class="text-xs font-extrabold text-amber-600 dark:text-brand-yellow mt-0.5">
              ${escaparTextoAnuncio(parceiro.servico)}
            </p>
            ${parceiro.credencial ? `
              <p class="text-[11px] font-semibold text-slate-500 dark:text-slate-400 mt-1 flex items-center gap-1">
                <i data-lucide="award" class="w-3.5 h-3.5 text-emerald-500 shrink-0"></i>
                <span>${escaparTextoAnuncio(parceiro.credencial)}</span>
              </p>
            ` : ""}
          </div>

          <p class="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
            "${escaparTextoAnuncio(parceiro.descricao)}"
          </p>

          ${destaquesCardHtml ? `<div class="flex flex-wrap gap-1.5">${destaquesCardHtml}</div>` : ""}

          ${parceiro.badgeCupom ? `
            <div class="inline-flex items-center gap-1.5 text-[11px] font-bold text-amber-800 dark:text-amber-200 bg-amber-500/15 border border-amber-500/30 px-2.5 py-1 rounded-xl">
              <span>${temCupom ? "🎟️" : "🛡️"}</span>
              <span>${escaparTextoAnuncio(parceiro.badgeCupom)}</span>
            </div>
          ` : ""}
        </div>
      </div>

      <div class="px-5 pb-5 pt-1">
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-2">
          ${parceiro.whatsappBase64 ? `
            <button type="button"
              data-parceiro-wa-b64="${escaparTextoAnuncio(parceiro.whatsappBase64)}"
              data-parceiro-nome="${escaparTextoAnuncio(parceiro.nome)}"
              data-parceiro-cupom="${escaparTextoAnuncio(parceiro.cupom || "")}"
              data-parceiro-msg="${encodeURIComponent(parceiro.whatsappMensagem || "")}"
              class="btn-wa-parceiro w-full inline-flex items-center justify-center gap-1.5 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-extrabold text-xs py-2.5 px-3 rounded-xl transition shadow-md">
              <i data-lucide="message-circle" class="w-4 h-4"></i>
              <span>${labelBtnWaCard}</span>
            </button>
          ` : ""}
          <button type="button"
            onclick="indicarParceiroPorId('${escaparTextoAnuncio(parceiro.id)}')"
            class="w-full inline-flex items-center justify-center gap-1.5 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-900 dark:text-slate-100 border border-slate-300 dark:border-slate-700 font-extrabold text-xs py-2.5 px-3 rounded-xl transition">
            <i data-lucide="share-2" class="w-3.5 h-3.5"></i>
            <span>Indicar no Zap</span>
          </button>
        </div>
        ${(temInstagram || temCupom) ? `
          <div class="grid ${gridExtrasCard} gap-2 mt-2">
            ${temInstagram ? `
              <a href="${instaSeguro}"
                onclick="if (typeof registrarClique === 'function') registrarClique('parceiro_instagram', '${escaparTextoAnuncio(parceiro.id)}')"
                target="_blank" rel="noopener noreferrer"
                class="inline-flex items-center justify-center gap-1.5 bg-[#7A5268] hover:bg-[#684558] text-white font-extrabold text-xs py-2.5 px-3 rounded-xl transition shadow-sm">
                <i data-lucide="instagram" class="w-4 h-4"></i>
                <span>Instagram</span>
              </a>
            ` : ""}
            ${temCupom ? `
              <button type="button"
                data-copiar-cupom="${escaparTextoAnuncio(parceiro.cupom || "")}"
                class="btn-copiar-cupom-parceiro inline-flex items-center justify-center gap-1.5 bg-slate-900 dark:bg-slate-800 hover:bg-slate-800 dark:hover:bg-slate-700 text-brand-yellow border border-slate-700 font-extrabold text-xs py-2.5 px-3 rounded-xl transition shadow">
                <i data-lucide="copy" class="w-4 h-4"></i>
                <span>Copiar Cupom ${escaparTextoAnuncio(parceiro.cupom)}</span>
              </button>
            ` : ""}
          </div>
        ` : ""}
      </div>
    </article>
  `;
}

function renderizarParceirosVerificados() {
  const grid = document.getElementById("parceirosGrid");
  if (!grid) return;

  const ativos = parceirosVerificados.filter(p => p && p.ativo);
  grid.innerHTML = ativos.map(criarCardParceiro).join("");

  vincularBotoesWhatsAppParceiro(grid);
  grid.querySelectorAll(".btn-copiar-cupom-parceiro").forEach(btn => {
    btn.addEventListener("click", () => copiarCupomParceiro(btn.dataset.copiarCupom || "", btn));
  });
  atualizarIconesSeguro();
}

// Expõe a lista unificada de Anúncios & Parceiros Verificados para o slot reservado do 1º card Bento 2x2
window.obterSlidesVerificadosAlle = function () {
  if (Array.isArray(heroSlidesUnificados) && heroSlidesUnificados.length > 0) {
    return heroSlidesUnificados;
  }
  return parceirosVerificados
    .filter(p => p && p.ativo)
    .map(p => ({ tipo: "parceiro", dados: p }));
};

window.abrirSlideVerificadoDoBento = function (idx) {
  if (Array.isArray(heroSlidesUnificados) && heroSlidesUnificados.length > 0) {
    irParaSlideHeroUnificado(idx, true);
  }
  const alvo = document.getElementById("oportunidadesServicosDF") || document.getElementById("destaqueOportunidadesDF") || document.getElementById("rede-amigos");
  if (alvo) {
    alvo.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }
};

// Inicialização automática conforme a página
document.addEventListener("DOMContentLoaded", () => {
  atualizarEstiloAbasHero();
  vincularBotoesWhatsAppParceiro(document);
  carregarAnunciosHome();
  renderizarParceirosVerificados();
  carregarDetalheAnuncio();
});
