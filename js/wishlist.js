// ================= LISTA DE PRESENTES (LOCALSTORAGE + URL SHARE) =================
const WISHLIST_STORAGE_KEY = "alle_store_wishlist_v1";

const TEMAS_LISTA = {
    desejos: {
        icone: "🎁",
        rotulo: "Lista de Desejos",
        bannerClass: "bg-gradient-to-r from-slate-900 to-slate-800 border-amber-500/40 text-white"
    },
    casamento: {
        icone: "💍",
        rotulo: "Lista de Casamento",
        bannerClass: "bg-gradient-to-r from-amber-950 via-slate-900 to-amber-950 border-amber-400/50 text-amber-50"
    },
    aniversario: {
        icone: "🎂",
        rotulo: "Lista de Aniversário",
        bannerClass: "bg-gradient-to-r from-indigo-950 via-slate-900 to-purple-950 border-indigo-400/50 text-indigo-50"
    },
    casanova: {
        icone: "🏡",
        rotulo: "Chá de Casa Nova",
        bannerClass: "bg-gradient-to-r from-emerald-950 via-slate-900 to-teal-950 border-emerald-400/50 text-emerald-50"
    },
    festas: {
        icone: "🎉",
        rotulo: "Lista de Amigo Oculto / Festas",
        bannerClass: "bg-gradient-to-r from-red-950 via-slate-900 to-emerald-950 border-amber-400/50 text-amber-50"
    },
    natal: {
        icone: "🎉",
        rotulo: "Lista de Amigo Oculto / Festas",
        bannerClass: "bg-gradient-to-r from-red-950 via-slate-900 to-emerald-950 border-amber-400/50 text-amber-50"
    }
};

let wishlistState = {
    tipo: "desejos",
    nome: "",
    itens: []
};

let modoListaCompartilhada = null;

function carregarWishlistLocal() {
    try {
        const salvo = JSON.parse(localStorage.getItem(WISHLIST_STORAGE_KEY));
        if (salvo && Array.isArray(salvo.itens)) {
            wishlistState = {
                tipo: salvo.tipo || "desejos",
                nome: salvo.nome || "",
                itens: salvo.itens
            };
        }
    } catch (e) {
        console.warn("Erro ao ler wishlist:", e);
    }
    atualizarContadoresWishlist();
}

function persistirWishlistLocal() {
    localStorage.setItem(WISHLIST_STORAGE_KEY, JSON.stringify(wishlistState));
    atualizarContadoresWishlist();
}

function atualizarContadoresWishlist() {
    const total = wishlistState.itens.length;
    const b1 = document.getElementById("wishlistBadge");
    const b2 = document.getElementById("wishlistBadgeMobile");
    if (b1) b1.textContent = total;
    if (b2) b2.textContent = total;
}

function itemEstaNaWishlist(id) {
    return wishlistState.itens.includes(id);
}

function toggleItemWishlist(id) {
    const idx = wishlistState.itens.indexOf(id);
    if (idx >= 0) {
        wishlistState.itens.splice(idx, 1);
        registrarClique("wishlist", `remover_${id}`);
    } else {
        wishlistState.itens.push(id);
        registrarClique("wishlist", `adicionar_${id}`);
    }
    persistirWishlistLocal();
    renderizarVitrine();
    renderizarGavetaWishlist();
}

function salvarMetadadosWishlist() {
    const tipoEl = document.getElementById("wishlistTipo");
    const nomeEl = document.getElementById("wishlistNome");
    if (tipoEl) wishlistState.tipo = tipoEl.value;
    if (nomeEl) wishlistState.nome = nomeEl.value.trim();
    persistirWishlistLocal();
}

function abrirWishlist() {
    registrarClique("wishlist", "abrir_gaveta");
    const tipoEl = document.getElementById("wishlistTipo");
    const nomeEl = document.getElementById("wishlistNome");
    if (tipoEl) tipoEl.value = wishlistState.tipo;
    if (nomeEl) nomeEl.value = wishlistState.nome;
    renderizarGavetaWishlist();
    document.getElementById("wishlistDrawer")?.classList.remove("hidden");
    document.body.style.overflow = "hidden";
    atualizarIcones();
}

function fecharWishlist() {
    document.getElementById("wishlistDrawer")?.classList.add("hidden");
    document.body.style.overflow = "";
}

document.getElementById("wishlistDrawer")?.addEventListener("click", (e) => {
    if (e.target.id === "wishlistDrawer") fecharWishlist();
});

function renderizarGavetaWishlist() {
    const container = document.getElementById("wishlistItemsContainer");
    if (!container) return;

    const itensEncontrados = wishlistState.itens
        .map(id => PRODUTOS.find(p => p.id === id))
        .filter(Boolean);

    if (itensEncontrados.length === 0) {
        container.innerHTML = `
      <div class="rounded-2xl border border-dashed border-slate-300 dark:border-slate-700 p-6 text-center space-y-2">
        <p class="text-2xl">🤍</p>
        <p class="font-bold text-sm">Sua lista ainda está vazia</p>
        <p class="text-xs text-slate-500 dark:text-slate-400">Toque no coração nos produtos da vitrine para montar sua lista e compartilhar no WhatsApp.</p>
      </div>`;
        return;
    }

    container.innerHTML = itensEncontrados.map(p => {
        const lojaInfo = obterInfoLoja(p);
        return `
      <div class="flex items-center gap-3 p-2.5 rounded-2xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700">
        <div class="w-14 h-14 bg-white rounded-xl p-1.5 flex items-center justify-center shrink-0 overflow-hidden">
          <img src="${p.imagem}" alt="${escaparHtml(p.titulo)}" class="max-h-12 object-contain" />
        </div>
        <div class="flex-1 min-w-0">
          <span class="inline-block text-[9px] font-extrabold px-1.5 py-0.5 rounded ${lojaInfo.badgeClass} mb-0.5">${lojaInfo.nome}</span>
          <p class="text-xs font-bold line-clamp-2 leading-snug">${escaparHtml(p.titulo)}</p>
        </div>
        <button type="button" onclick="toggleItemWishlist('${p.id}')" aria-label="Remover item"
          class="w-8 h-8 rounded-xl bg-red-500/10 hover:bg-red-500/20 text-red-500 flex items-center justify-center shrink-0 transition">
          <i data-lucide="trash-2" class="w-4 h-4"></i>
        </button>
      </div>`;
    }).join("");

    atualizarIcones();
}

function gerarUrlListaCompartilhavel() {
    const baseUrl = `${window.location.origin}${window.location.pathname}`;
    const params = new URLSearchParams();
    params.set("tipo", wishlistState.tipo || "desejos");
    if (wishlistState.nome) params.set("nome", wishlistState.nome);
    params.set("itens", wishlistState.itens.join(","));
    return `${baseUrl}?${params.toString()}`;
}

function compartilharWishlistWhatsApp() {
    if (wishlistState.itens.length === 0) {
        alert("Adicione pelo menos 1 produto à sua lista antes de compartilhar!");
        return;
    }
    registrarClique("wishlist", "compartilhar_whatsapp");
    const tema = TEMAS_LISTA[wishlistState.tipo] || TEMAS_LISTA.desejos;
    const tituloLista = wishlistState.nome
        ? `${tema.icone} *${tema.rotulo} — ${wishlistState.nome}*`
        : `${tema.icone} *${tema.rotulo}*`;
    const link = gerarUrlListaCompartilhavel();
    const msg = `${tituloLista}\n\nMontei minha lista de presentes na Alle Store! Confira os itens escolhidos:\n${link}`;
    window.open(`https://wa.me/?text=${encodeURIComponent(msg)}`, "_blank", "noopener,noreferrer");
}

async function copiarLinkWishlist() {
    if (wishlistState.itens.length === 0) {
        alert("Adicione pelo menos 1 produto à sua lista antes de copiar o link!");
        return;
    }
    registrarClique("wishlist", "copiar_link");
    const link = gerarUrlListaCompartilhavel();
    try {
        await navigator.clipboard.writeText(link);
        alert("Link da sua lista copiado! ✅");
    } catch (e) {
        prompt("Copie o link da sua lista:", link);
    }
}

function limparWishlist() {
    if (wishlistState.itens.length === 0) return;
    if (!confirm("Deseja remover todos os itens da sua lista?")) return;
    registrarClique("wishlist", "limpar_lista");
    wishlistState.itens = [];
    persistirWishlistLocal();
    renderizarVitrine();
    renderizarGavetaWishlist();
}

function verificarUrlListaCompartilhada() {
    const params = new URLSearchParams(window.location.search);
    const itensParam = params.get("itens");
    const banner = document.getElementById("sharedListBanner");

    if (!itensParam) {
        modoListaCompartilhada = null;
        banner?.classList.add("hidden");
        return;
    }

    const itens = itensParam.split(",").map(s => s.trim()).filter(Boolean);
    if (itens.length === 0) {
        modoListaCompartilhada = null;
        banner?.classList.add("hidden");
        return;
    }

    const tipo = params.get("tipo") || "desejos";
    const nome = params.get("nome") || "";
    const tema = TEMAS_LISTA[tipo] || TEMAS_LISTA.desejos;

    modoListaCompartilhada = { tipo, nome, itens };

    const card = document.getElementById("sharedListCard");
    const iconEl = document.getElementById("sharedListIcon");
    const typeEl = document.getElementById("sharedListTypeLabel");
    const titleEl = document.getElementById("sharedListTitle");

    if (card) {
        card.className = `rounded-3xl p-5 md:p-6 border shadow-xl flex flex-col md:flex-row items-start md:items-center justify-between gap-4 ${tema.bannerClass}`;
    }
    if (iconEl) iconEl.textContent = tema.icone;
    if (typeEl) typeEl.textContent = tema.rotulo;
    if (titleEl) titleEl.textContent = nome ? `${tema.rotulo} de ${nome}` : tema.rotulo;

    banner?.classList.remove("hidden");
}

function sairModoListaCompartilhada() {
    modoListaCompartilhada = null;
    document.getElementById("sharedListBanner")?.classList.add("hidden");
    const urlLimpa = `${window.location.origin}${window.location.pathname}`;
    window.history.replaceState({}, document.title, urlLimpa);
    renderizarVitrine();
}

