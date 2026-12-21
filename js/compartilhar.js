/* ============================================================================
 * Central de Compartilhamento — AlleStore (alletechstore.com.br)
 * Lê dinamicamente o arquivo único produtos.json com filtro "Todas" / "Natal",
 * grid responsivo (1/2/3 colunas), arte 4:5 (imagem_card || imagem),
 * cópia rápida ("Copiado! ✓") e Web Share API / download automático da arte.
 * ============================================================================ */

const DESTAQUES_PROPRIOS_SHARE = [
  {
    id: "bike-infantil-houston-aro-16-azul",
    titulo: "Bicicleta Infantil Houston Aro 16 (Azul • DF)",
    preco: 349.00,
    precoPor: "349,00",
    desconto: "BAIXOU! De R$ 399",
    campanha: "natal",
    imagem_card: "assets/ofertas/bike-houston-aro16-natal.jpg",
    imagem: "assets/ofertas/bike-houston-aro16-natal.jpg",
    link: "https://alletechstore.com.br/anuncio.html?id=bike-infantil-houston-aro-16-azul",
    copy: "🚲🎄 *BAIXOU PRA SAIR ANTES DO NATAL — BICICLETA INFANTIL HOUSTON ARO 16 (DF)!* 🔥\n\nPresentão de Natal já montado, conservado e com *mais de R$ 200 de economia* em relação a uma nova:\n\n✅ *Bicicleta Infantil Houston Aro 16 (Azul • Ano 2022)*\n✅ Ideal para crianças de *4 a 6 anos* (altura de 110 cm a 130 cm)\n✅ *Rodas Aero* + *Freios V-Brake* dianteiro e traseiro\n✅ *Motivo real da venda:* ficou pequena para o meu filho!\n🔥 *De ~R$ 399~ por apenas R$ 349,00!*\n\n🎬 Veja o *vídeo real*, todas as fotos e chame direto no WhatsApp:\n👉 https://alletechstore.com.br/anuncio.html?id=bike-infantil-houston-aro-16-azul\n\n*Conhece algum pai ou mãe procurando bike infantil pro Natal no DF? Encaminha essa!* ❤️"
  }
];

let _produtosShareCache = null;
let _filtroCampanhaShare = "todas"; // "todas" | "natal"
let _mapaOfertasShare = {};

function escaparHtmlCompartilhar(texto) {
  return String(texto || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function sanitizarUrlCompartilhar(url) {
  const limpa = String(url || "").trim();
  if (/^https?:\/\//i.test(limpa)) return limpa;
  return "";
}

function sanitizarImagemCompartilhar(url) {
  const limpa = String(url || "").trim();
  if (/^(https?:\/\/|\/|\.\/|assets\/|img\/)/i.test(limpa)) return limpa;
  return "";
}

function formatarPrecoCompartilhar(item) {
  if (item && item.precoPor) {
    return `R$ ${String(item.precoPor).replace(/^R\$\s*/i, "")}`;
  }
  if (item && typeof item.preco === "number" && Number.isFinite(item.preco)) {
    return item.preco.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
  }
  if (item && typeof item.preco === "string" && item.preco.trim()) {
    return item.preco.trim();
  }
  return "Confira a oferta";
}

function obterLinkGanchoPortal(item) {
  if (!item || !item.id) return "https://alletechstore.com.br";
  if (item.link && /^https:\/\/alletechstore\.com\.br\//i.test(item.link)) {
    return item.link;
  }
  return `https://alletechstore.com.br/?produto=${encodeURIComponent(item.id)}`;
}

function montarCopyOfertaCompartilhar(item) {
  const linkGancho = obterLinkGanchoPortal(item);
  if (item && typeof item.copy === "string" && item.copy.trim()) {
    const base = item.copy.trim();
    if (base.includes("alletechstore.com.br")) return base;
    return `${base}\n\n🌐 _Veja este e outros achados no portal AlleStore:_\n${linkGancho}`;
  }
  const titulo = item?.titulo || "Oferta Verificada AlleStore";
  const preco = formatarPrecoCompartilhar(item);
  const desconto = item?.desconto ? ` (${item.desconto})` : "";
  return [
    `🔥 *${titulo}*`,
    `💰 *${preco}*${desconto}`,
    "",
    "👇 _Confira esta oferta e outros achados no portal AlleStore:_",
    linkGancho
  ].join("\n");
}

async function carregarOfertasCompartilhar() {
  if (Array.isArray(_produtosShareCache) && _produtosShareCache.length > 0) {
    return _produtosShareCache;
  }
  try {
    const resp = await fetch(`produtos.json?v=${Date.now()}`, { cache: "no-store" });
    if (resp.ok) {
      const lista = await resp.json();
      if (Array.isArray(lista)) {
        _produtosShareCache = [...DESTAQUES_PROPRIOS_SHARE, ...lista];
        return _produtosShareCache;
      }
    }
  } catch (e) {
    // Fallback para variável global caso carregada por app.js
  }
  if (Array.isArray(window.produtos) && window.produtos.length > 0) {
    _produtosShareCache = [...DESTAQUES_PROPRIOS_SHARE, ...window.produtos];
    return _produtosShareCache;
  }
  if (typeof PRODUTOS !== "undefined" && Array.isArray(PRODUTOS) && PRODUTOS.length > 0) {
    _produtosShareCache = [...DESTAQUES_PROPRIOS_SHARE, ...PRODUTOS];
    return _produtosShareCache;
  }
  return [...DESTAQUES_PROPRIOS_SHARE];
}

function copiarTextoCompartilhar(texto, onSuccess) {
  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(texto).then(() => {
      if (typeof onSuccess === "function") onSuccess();
    }).catch(() => {
      copiarFallbackCompartilhar(texto, onSuccess);
    });
  } else {
    copiarFallbackCompartilhar(texto, onSuccess);
  }
}

function copiarFallbackCompartilhar(texto, onSuccess) {
  const ta = document.createElement("textarea");
  ta.value = texto;
  ta.setAttribute("readonly", "");
  ta.style.position = "fixed";
  ta.style.opacity = "0";
  document.body.appendChild(ta);
  ta.select();
  try {
    document.execCommand("copy");
    if (typeof onSuccess === "function") onSuccess();
  } catch (e) {
    // Silencioso caso bloqueado
  }
  document.body.removeChild(ta);
}

function mostrarFeedbackBotaoShare(btnEl, textoFeedback, textoOriginal, duracaoMs = 2000) {
  if (!btnEl) return;
  const labelOriginal = textoOriginal || btnEl.dataset.labelOriginal || btnEl.textContent.trim();
  btnEl.dataset.labelOriginal = labelOriginal;
  if (btnEl._feedbackTimer) clearTimeout(btnEl._feedbackTimer);
  btnEl.textContent = textoFeedback;
  btnEl._feedbackTimer = setTimeout(() => {
    btnEl.textContent = labelOriginal;
  }, duracaoMs);
}

function copiarCopyCard(chave, btnEl) {
  const dados = _mapaOfertasShare[chave];
  if (!dados) return;
  copiarTextoCompartilhar(dados.copy, () => {
    if (typeof registrarClique === "function") {
      registrarClique("share_hub_copiar_copy", dados.id);
    }
    mostrarFeedbackBotaoShare(btnEl, "Copiado! ✓", "📋 Copiar Copy", 2000);
  });
}

function copiarLinkGanchoCard(chave, btnEl) {
  const dados = _mapaOfertasShare[chave];
  if (!dados || !dados.linkGancho) return;
  copiarTextoCompartilhar(dados.linkGancho, () => {
    if (typeof registrarClique === "function") {
      registrarClique("share_hub_copiar_link_gancho", dados.id);
    }
    mostrarFeedbackBotaoShare(btnEl, "Copiado! ✓", "🔗 Gancho", 2000);
  });
}

function baixarImagemDireto(url, nomeArquivo) {
  const link = document.createElement("a");
  link.href = url;
  link.download = nomeArquivo;
  link.rel = "noopener noreferrer";
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

async function converterBlobParaPng(blob) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    const objUrl = URL.createObjectURL(blob);
    img.onload = () => {
      try {
        const canvas = document.createElement("canvas");
        canvas.width = img.naturalWidth || img.width;
        canvas.height = img.naturalHeight || img.height;
        const ctx = canvas.getContext("2d");
        ctx.drawImage(img, 0, 0);
        canvas.toBlob((pngBlob) => {
          URL.revokeObjectURL(objUrl);
          if (pngBlob) resolve(pngBlob);
          else reject(new Error("Falha ao gerar PNG"));
        }, "image/png");
      } catch (e) {
        URL.revokeObjectURL(objUrl);
        reject(e);
      }
    };
    img.onerror = (e) => {
      URL.revokeObjectURL(objUrl);
      reject(e);
    };
    img.src = objUrl;
  });
}

async function enviarNoZapComArte(chave, btnEl) {
  const dados = _mapaOfertasShare[chave];
  if (!dados) return;
  const labelOriginal = "📲 Enviar no Zap";
  const slug = String(dados.id || "oferta-allestore").replace(/[^a-z0-9-_]/gi, "-");

  // No celular com Web Share API + arquivo: envia ARTE + COPY juntos em 1 clique!
  if (dados.imagem && typeof navigator !== "undefined" && typeof navigator.share === "function" && typeof File === "function") {
    try {
      const resp = await fetch(dados.imagem);
      if (resp.ok) {
        const blob = await resp.blob();
        const mimeType = blob.type || "image/jpeg";
        const ext = mimeType.includes("png") ? "png" : mimeType.includes("webp") ? "webp" : "jpg";
        const file = new File([blob], `${slug}.${ext}`, { type: mimeType });
        if (typeof navigator.canShare === "function" && navigator.canShare({ files: [file] })) {
          await navigator.share({
            files: [file],
            text: dados.copy,
            title: dados.titulo
          });
          if (typeof registrarClique === "function") {
            registrarClique("share_hub_zap_com_arte", dados.id);
          }
          mostrarFeedbackBotaoShare(btnEl, "Enviado! ✓", labelOriginal, 2000);
          return;
        }
      }
    } catch (err) {
      if (err && err.name === "AbortError") {
        return;
      }
    }
  }

  // Desktop ou navegador sem suporte a arquivo no navigator.share: abre WhatsApp com a copy pronta
  if (typeof registrarClique === "function") {
    registrarClique("share_hub_enviar_whatsapp", dados.id);
  }
  window.open(`https://wa.me/?text=${encodeURIComponent(dados.copy)}`, "_blank", "noopener,noreferrer");
}

async function compartilharArteCard(chave, btnEl) {
  const dados = _mapaOfertasShare[chave];
  if (!dados) return;
  const labelOriginal = "🖼️ Arte";
  const slug = String(dados.id || "oferta-allestore").replace(/[^a-z0-9-_]/gi, "-");
  const nomeArquivo = `${slug}.jpg`;

  if (!dados.imagem) {
    copiarTextoCompartilhar(dados.copy, () => {
      mostrarFeedbackBotaoShare(btnEl, "Copy copiada! ✓", labelOriginal, 2000);
    });
    return;
  }

  let blob = null;
  try {
    const resp = await fetch(dados.imagem);
    if (resp.ok) {
      blob = await resp.blob();
    }
  } catch (e) {
    blob = null;
  }

  const isMobile = /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent || "");

  if (blob && isMobile && typeof navigator !== "undefined" && typeof navigator.share === "function" && typeof File === "function") {
    try {
      const mimeType = blob.type || "image/jpeg";
      const ext = mimeType.includes("png") ? "png" : mimeType.includes("webp") ? "webp" : "jpg";
      const file = new File([blob], `${slug}.${ext}`, { type: mimeType });
      if (typeof navigator.canShare === "function" && navigator.canShare({ files: [file] })) {
        await navigator.share({
          files: [file],
          text: dados.copy,
          title: dados.titulo
        });
        if (typeof registrarClique === "function") {
          registrarClique("share_hub_webshare_arte", dados.id);
        }
        mostrarFeedbackBotaoShare(btnEl, "Enviado! ✓", labelOriginal, 2000);
        return;
      }
    } catch (err) {
      if (err && err.name === "AbortError") {
        return;
      }
    }
  }

  // Desktop: copia imagem para Ctrl+V (quando suportado) + baixa automaticamente
  let copiouImagem = false;
  if (blob && navigator.clipboard && typeof navigator.clipboard.write === "function" && typeof ClipboardItem === "function") {
    try {
      const pngBlob = await converterBlobParaPng(blob);
      await navigator.clipboard.write([new ClipboardItem({ "image/png": pngBlob })]);
      copiouImagem = true;
    } catch (e) {
      copiouImagem = false;
    }
  }

  if (blob) {
    const blobUrl = URL.createObjectURL(blob);
    const mimeType = blob.type || "image/jpeg";
    const ext = mimeType.includes("png") ? "png" : mimeType.includes("webp") ? "webp" : "jpg";
    baixarImagemDireto(blobUrl, `${slug}.${ext}`);
    setTimeout(() => URL.revokeObjectURL(blobUrl), 5000);
  } else {
    baixarImagemDireto(dados.imagem, nomeArquivo);
  }

  if (typeof registrarClique === "function") {
    registrarClique("share_hub_download_arte", dados.id);
  }
  mostrarFeedbackBotaoShare(btnEl, copiouImagem ? "Ctrl+V pronto! ✓" : "Baixada! ✓", labelOriginal, 2400);
}

function definirFiltroCampanhaShare(filtro) {
  _filtroCampanhaShare = filtro === "natal" ? "natal" : "todas";
  renderizarCentralCompartilhamentos();
}

function renderizarCardOfertaShare(item, idx) {
  const chave = `item_${idx}`;
  const imagem = sanitizarImagemCompartilhar(item.imagem_card || item.imagem);
  const titulo = item.titulo || "Oferta Verificada";
  const precoFmt = formatarPrecoCompartilhar(item);
  const desconto = item.desconto || "";
  const copy = montarCopyOfertaCompartilhar(item);
  const linkValido = sanitizarUrlCompartilhar(item.link);
  const linkGancho = obterLinkGanchoPortal(item);
  const isNatal = item.campanha === "natal";

  _mapaOfertasShare[chave] = {
    id: item.id || chave,
    titulo,
    imagem,
    copy,
    link: linkValido,
    linkGancho
  };

  const temArtePromocional = Boolean(item.imagem_card && sanitizarImagemCompartilhar(item.imagem_card));

  return `
    <article class="rounded-2xl bg-[#1E293B] border border-white/10 overflow-hidden shadow-lg flex flex-col justify-between min-w-0">
      <div class="relative overflow-hidden flex items-center justify-center" style="aspect-ratio: 4 / 5; width: 100%; height: auto; background: #0F172A;">
        ${imagem ? `
          <img
            src="${escaparHtmlCompartilhar(imagem)}"
            alt="${escaparHtmlCompartilhar(titulo)}"
            loading="lazy"
            onerror="this.style.display='none'; this.nextElementSibling.classList.remove('hidden');"
            style="object-fit: contain; width: 100%; height: 100%; image-rendering: auto;" />
          <div class="hidden w-full h-full flex items-center justify-center p-4 text-center text-xs text-[#94A3B8]">
            Arte em breve (${escaparHtmlCompartilhar(imagem.split("/").pop() || "")})
          </div>
        ` : `
          <div class="w-full h-full flex items-center justify-center p-4 text-center text-xs text-[#94A3B8]">
            Sem imagem cadastrada
          </div>
        `}

        ${!temArtePromocional && desconto ? `
          <span class="absolute top-2.5 left-2.5 px-2.5 py-1 rounded-full text-[11px] font-black uppercase tracking-wide bg-[#EAB308] text-slate-950 shadow">
            ${escaparHtmlCompartilhar(desconto)}
          </span>
        ` : ""}
      </div>

      <div class="p-3.5 flex-1 flex flex-col justify-between gap-3">
        <div class="space-y-1.5">
          <h3 class="text-sm font-extrabold text-[#F8FAFC] leading-snug line-clamp-2">
            ${escaparHtmlCompartilhar(titulo)}
          </h3>
          <div class="flex items-center flex-wrap gap-2">
            <p class="text-lg font-black text-[#10B981] leading-none">
              ${escaparHtmlCompartilhar(precoFmt)}
            </p>
            ${desconto ? `
              <span class="px-2 py-0.5 rounded-md text-[10px] font-black uppercase tracking-wide bg-[#EAB308] text-slate-950 leading-none">
                ${escaparHtmlCompartilhar(desconto)}
              </span>
            ` : ""}
            ${isNatal ? `
              <span class="px-2 py-0.5 rounded-md text-[10px] font-extrabold uppercase tracking-wide bg-[#10B981]/20 text-[#10B981] border border-[#10B981]/35 leading-none">
                🎄 Natal
              </span>
            ` : ""}
          </div>
        </div>

        <div class="rounded-xl bg-[#0F172A] border border-slate-700/70 p-2.5 text-[11px] leading-relaxed text-slate-300 whitespace-pre-line break-words max-h-28 overflow-y-auto">
          ${escaparHtmlCompartilhar(copy)}
        </div>

        <div class="space-y-2 pt-0.5">
          <div class="grid grid-cols-2 gap-2">
            <button
              type="button"
              onclick="copiarCopyCard('${chave}', this)"
              class="w-full inline-flex items-center justify-center gap-1 px-2.5 py-2 rounded-xl text-xs font-extrabold bg-[#EAB308] hover:bg-yellow-400 text-slate-950 transition shadow-sm">
              📋 Copiar Copy
            </button>
            <button
              type="button"
              onclick="enviarNoZapComArte('${chave}', this)"
              class="w-full inline-flex items-center justify-center gap-1 px-2.5 py-2 rounded-xl text-xs font-extrabold bg-[#10B981] hover:bg-emerald-400 text-slate-950 transition shadow-sm">
              📲 Enviar no Zap
            </button>
          </div>

          <div class="grid grid-cols-3 gap-1.5">
            <button
              type="button"
              onclick="compartilharArteCard('${chave}', this)"
              class="w-full inline-flex items-center justify-center gap-1 px-2 py-1.5 rounded-xl text-[11px] font-bold text-[#F8FAFC] bg-slate-800/85 hover:bg-slate-700 border border-slate-700/80 transition">
              🖼️ Arte
            </button>
            <button
              type="button"
              onclick="copiarLinkGanchoCard('${chave}', this)"
              class="w-full inline-flex items-center justify-center gap-1 px-2 py-1.5 rounded-xl text-[11px] font-bold text-[#EAB308] hover:text-yellow-300 bg-slate-800/85 hover:bg-slate-700 border border-slate-700/80 transition">
              🔗 Gancho
            </button>
            ${linkValido ? `
              <a
                href="${escaparHtmlCompartilhar(linkValido)}"
                target="_blank"
                rel="noopener noreferrer"
                onclick="if (typeof registrarClique === 'function') registrarClique('share_hub_abrir_oferta', '${escaparHtmlCompartilhar(item.id || chave)}')"
                class="w-full inline-flex items-center justify-center gap-1 px-2 py-1.5 rounded-xl text-[11px] font-bold text-slate-300 hover:text-[#F8FAFC] bg-slate-800/85 hover:bg-slate-700 border border-slate-700/80 transition">
                🛒 Loja
              </a>
            ` : `
              <span class="w-full inline-flex items-center justify-center px-2 py-1.5 rounded-xl text-[10px] font-semibold text-amber-300/90 bg-amber-500/10 border border-amber-500/30">
                ⚠️ Pendente
              </span>
            `}
          </div>
        </div>
      </div>
    </article>
  `;
}

async function renderizarCentralCompartilhamentos() {
  const container = document.getElementById("shareHubLista");
  if (!container) return;

  container.innerHTML = `
    <div class="py-10 text-center text-xs text-slate-400">
      Carregando ofertas do catálogo...
    </div>
  `;

  const todasOfertas = await carregarOfertasCompartilhar();
  const ofertasNatal = todasOfertas.filter((item) => item && item.campanha === "natal");
  const filtradas = _filtroCampanhaShare === "natal" ? ofertasNatal : todasOfertas;

  _mapaOfertasShare = {};

  const classeAtivo = "bg-[#EAB308] text-slate-950 font-black shadow";
  const classeInativo = "bg-[#1E293B] text-[#F8FAFC] hover:bg-slate-700 font-bold border border-slate-700";

  const barraFiltroHtml = `
    <div class="flex flex-wrap items-center justify-between gap-3 pb-1">
      <div class="inline-flex items-center gap-2" role="tablist" aria-label="Filtrar campanha">
        <button
          type="button"
          role="tab"
          aria-selected="${_filtroCampanhaShare === "todas" ? "true" : "false"}"
          onclick="definirFiltroCampanhaShare('todas')"
          class="px-4 py-2 rounded-xl text-xs transition ${_filtroCampanhaShare === "todas" ? classeAtivo : classeInativo}">
          Todas (${todasOfertas.length})
        </button>
        <button
          type="button"
          role="tab"
          aria-selected="${_filtroCampanhaShare === "natal" ? "true" : "false"}"
          onclick="definirFiltroCampanhaShare('natal')"
          class="px-4 py-2 rounded-xl text-xs transition ${_filtroCampanhaShare === "natal" ? classeAtivo : classeInativo}">
          🎄 Natal (${ofertasNatal.length})
        </button>
      </div>
      <span class="text-[11px] text-slate-400">
        Exibindo <strong class="text-[#F8FAFC]">${filtradas.length}</strong> ${filtradas.length === 1 ? "oferta" : "ofertas"}
      </span>
    </div>
  `;

  const cardsHtml = filtradas.length > 0
    ? `
      <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        ${filtradas.map((item, idx) => renderizarCardOfertaShare(item, idx)).join("")}
      </div>
    `
    : `
      <div class="rounded-2xl bg-[#1E293B] border border-slate-700 p-8 text-center text-sm text-slate-300">
        Nenhuma oferta encontrada para este filtro.
      </div>
    `;

  container.innerHTML = barraFiltroHtml + cardsHtml;
}

function abrirCentralCompartilhamentos() {
  const modal = document.getElementById("shareHubModal");
  if (!modal) return;
  _produtosShareCache = null; // Garante leitura fresca do produtos.json
  renderizarCentralCompartilhamentos();
  modal.classList.remove("hidden");
  modal.setAttribute("aria-hidden", "false");
  document.body.classList.add("overflow-hidden");
  if (typeof registrarClique === "function") {
    registrarClique("abrir_central_compartilhamentos", "botao_flutuante");
  }
  const btnFechar = document.getElementById("btnFecharShareHub");
  if (btnFechar) btnFechar.focus();
}

function fecharCentralCompartilhamentos() {
  const modal = document.getElementById("shareHubModal");
  if (!modal || modal.classList.contains("hidden")) return;
  modal.classList.add("hidden");
  modal.setAttribute("aria-hidden", "true");
  document.body.classList.remove("overflow-hidden");
}

document.addEventListener("DOMContentLoaded", () => {
  const modal = document.getElementById("shareHubModal");
  if (modal) {
    modal.addEventListener("click", (e) => {
      if (e.target === modal) {
        fecharCentralCompartilhamentos();
      }
    });
  }

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      fecharCentralCompartilhamentos();
    }
  });
});
