/* ============================================================================
 * ALLE BOT UPLOAD — CADASTRO RÁPIDO POR FOTO DA GALERIA + LINK (MOBILE-FIRST)
 * • Upload direto da galeria (<input type="file" accept="image/*" />)
 * • Padronização/compressão via <canvas> -> slug limpo para assets/publicacoes/
 * • OCR leve no navegador via Tesseract.js (CDN sob demanda) + fallback manual
 * • Detecção automática de categoria + bloqueio/redirecionamento de Imóveis
 * • Prévia editável + Copies Ultra-Clean + Copiar JSON + Baixar produtos.json
 * • Gancho modular publishToEndpoint() para futuro Worker / Apps Script
 * ============================================================================ */

(function () {
  const TESSERACT_CDN = "https://cdn.jsdelivr.net/npm/tesseract.js@5/dist/tesseract.min.js";
  const FALLBACK_IMG = "assets/geral/alle-store-produtos.png";

  // Configure aqui futuramente o endpoint de um Cloudflare Worker ou Google Apps Script
  const PUBLISH_ENDPOINT_URL = "";

  const TERMOS_IMOVEIS = [
    "apartamento", "imovel", "imóvel", "aluguel", "aluga-se", "vende-se casa",
    "condominio", "condomínio", "iptu", "lote", "terreno", "cobertura",
    "sobrado", "kitnet", "corretor", "creci", "m²", "vagas de garagem"
  ];

  let estadoUpload = {
    blobPadronizado: null,
    dataUrlPadronizado: "",
    slugArquivo: "nova-oferta.jpg",
    ocrRodando: false,
    ultimoPayload: null
  };

  function esc(str) {
    return String(str || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function slugify(str) {
    return String(str || "")
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 56) || "nova-oferta-allestore";
  }

  function normalizarTexto(str) {
    return String(str || "")
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "");
  }

  function parseNumeroPreco(str) {
    const limpo = String(str || "").replace(/[^\d.,]/g, "").trim();
    if (!limpo) return 0;
    const norm = limpo.includes(",") ? limpo.replace(/\./g, "").replace(",", ".") : limpo;
    const n = parseFloat(norm);
    return Number.isFinite(n) ? Number(n.toFixed(2)) : 0;
  }

  function formatarMoedaBr(str) {
    const bruto = String(str || "").trim();
    if (!bruto) return "";
    if (/^r\$/i.test(bruto)) return bruto;
    const n = parseNumeroPreco(bruto);
    if (!n) return bruto;
    return "R$ " + n.toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  }

  function detectarLojaPorLink(link) {
    const l = String(link || "").toLowerCase();
    if (l.includes("shopee")) return "shopee";
    if (l.includes("amazon") || l.includes("amzn")) return "amazon";
    if (l.includes("magalu") || l.includes("magazineluiza")) return "magalu";
    return "ml";
  }

  function rotuloLoja(loja) {
    if (loja === "shopee") return "Achei na Shopee";
    if (loja === "amazon") return "Achei na Amazon";
    if (loja === "magalu") return "Achei na Magalu";
    return "Achei no Mercado Livre";
  }

  function ehTermoImovel(texto) {
    const norm = normalizarTexto(texto);
    return TERMOS_IMOVEIS.some((t) => norm.includes(normalizarTexto(t)));
  }

  function detectarCategoriaPorTexto(texto) {
    const norm = normalizarTexto(texto);
    if (/(perfume|gloss|batom|shampoo|protetor solar|skincare|blusa|calca|vestido|sandalia|tenis|sapato|bolsa|conjunto|beleza|maquiagem|secador|chapinha)/i.test(norm)) {
      return "Autocuidado & Estilo";
    }
    if (/(curso|concurso|gran|edital|tablet|notebook|fone|jbl|smartwatch|celular|iphone|samsung|galaxy|mouse|teclado|monitor|impressora|ssd|carregador|power bank|pomodoro)/i.test(norm)) {
      return "Setup & Estudos";
    }
    if (/(whey|creatina|omega|suplemento|halter|academia|termolar|cooler|caixa termica|camping|praia|pesca|bicicleta|patinete|esporte|fitness|short duplo|top puma)/i.test(norm)) {
      return "Rotina & Movimento";
    }
    if (/(drone|lego|brinquedo|infantil|playstation|gift card|xbox|nintendo|crianca|bebe)/i.test(norm)) {
      return "Kids & Férias";
    }
    return "Conforto & Lar";
  }

  function extrairCamposDoTextoOcr(textoOcr, textoUsuario) {
    const combinado = `${textoUsuario || ""}\n${textoOcr || ""}`;
    const linhas = String(textoOcr || "")
      .split(/\r?\n/)
      .map((l) => l.replace(/\s+/g, " ").trim())
      .filter((l) => l.length >= 4);

    // Extrai link do texto do usuário se houver
    const matchLink = String(textoUsuario || "").match(/https?:\/\/\S+/i);
    const link = matchLink ? matchLink[0] : "";

    // Extrai todos os valores em R$
    const precos = [];
    const regexPreco = /R\$\s*(\d{1,3}(?:\.\d{3})*(?:,\d{2})?|\d+(?:,\d{2})?)/gi;
    let m;
    while ((m = regexPreco.exec(combinado)) !== null) {
      const val = parseNumeroPreco(m[1]);
      if (val >= 5 && val <= 99999) {
        precos.push({ raw: m[1], val });
      }
    }

    // Extrai % OFF
    const matchOff = combinado.match(/(\d{1,2})\s*%\s*OFF/i);
    const desconto = matchOff ? `${matchOff[1]}% OFF` : "";

    // Extrai parcelamento
    const matchParc = combinado.match(/(\d{1,2}x\s*(?:de\s*)?R\$\s*[\d.,]+(?:\s*sem\s*juros)?)/i);
    const parcelamento = matchParc ? matchParc[1].replace(/\s+/g, " ").trim() : "";

    // Heurística de preço De / Por
    let precoDe = "";
    let precoPix = "";
    if (precos.length >= 2) {
      const unicos = [];
      precos.forEach((p) => {
        if (!unicos.some((u) => Math.abs(u.val - p.val) < 0.01)) unicos.push(p);
      });
      // Ignora parcela pequena se houver parcelamento
      const filtrados = unicos.filter((p) => !parcelamento || !parcelamento.includes(p.raw));
      const base = filtrados.length >= 2 ? filtrados : unicos;
      if (base.length >= 2 && base[0].val > base[1].val) {
        precoDe = formatarMoedaBr(base[0].raw);
        precoPix = formatarMoedaBr(base[1].raw);
      } else if (base.length >= 1) {
        precoPix = formatarMoedaBr(base[0].raw);
      }
    } else if (precos.length === 1) {
      precoPix = formatarMoedaBr(precos[0].raw);
    }

    // Heurística de título: primeira linha descritiva que não seja ruído de UI
    const ruido = /^(novo|mais vendido|conferir mais|ver meios|comprar agora|adicionar|chegar[aá]|retire|quantidade|vendido por|devolu|compra garantida|frete gr|assinando|meli\+|r\$|\d+\s*%|enviado pelo)/i;
    const tituloCandidato = linhas.find(
      (l) => l.length >= 14 && l.length <= 110 && !ruido.test(l) && !/^\d[\d.,\s★*]+$/.test(l)
    ) || String(textoUsuario || "").replace(/https?:\/\/\S+/gi, "").trim();

    return {
      titulo: tituloCandidato || "",
      precoDe,
      precoPix,
      parcelamento,
      desconto,
      link,
      loja: detectarLojaPorLink(link),
      categoria: detectarCategoriaPorTexto(`${tituloCandidato} ${combinado}`),
      ehImovel: ehTermoImovel(combinado)
    };
  }

  function comprimirEPadronizarImagem(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onerror = () => reject(new Error("Falha ao ler arquivo de imagem."));
      reader.onload = () => {
        const img = new Image();
        img.onerror = () => reject(new Error("Imagem inválida."));
        img.onload = () => {
          const maxLado = 1080;
          let w = img.naturalWidth || img.width;
          let h = img.naturalHeight || img.height;
          if (w > maxLado || h > maxLado) {
            const escala = Math.min(maxLado / w, maxLado / h);
            w = Math.round(w * escala);
            h = Math.round(h * escala);
          }
          const canvas = document.createElement("canvas");
          canvas.width = w;
          canvas.height = h;
          const ctx = canvas.getContext("2d");
          ctx.fillStyle = "#FFFFFF";
          ctx.fillRect(0, 0, w, h);
          ctx.drawImage(img, 0, 0, w, h);

          canvas.toBlob(
            (blob) => {
              if (!blob) return reject(new Error("Falha ao comprimir imagem."));
              const dataUrl = canvas.toDataURL("image/jpeg", 0.88);
              resolve({ blob, dataUrl, width: w, height: h });
            },
            "image/jpeg",
            0.88
          );
        };
        img.src = reader.result;
      };
      reader.readAsDataURL(file);
    });
  }

  function carregarTesseractSobDemanda() {
    if (window.Tesseract && typeof window.Tesseract.recognize === "function") {
      return Promise.resolve(window.Tesseract);
    }
    return new Promise((resolve, reject) => {
      const existente = document.querySelector(`script[src="${TESSERACT_CDN}"]`);
      if (existente) {
        existente.addEventListener("load", () => resolve(window.Tesseract));
        existente.addEventListener("error", () => reject(new Error("Falha ao carregar OCR.")));
        return;
      }
      const script = document.createElement("script");
      script.src = TESSERACT_CDN;
      script.async = true;
      script.onload = () => resolve(window.Tesseract);
      script.onerror = () => reject(new Error("Sem conexão para OCR."));
      document.head.appendChild(script);
    });
  }

  async function executarOcrNoNavegador(imageSource, onProgress) {
    const Tesseract = await carregarTesseractSobDemanda();
    const res = await Tesseract.recognize(imageSource, "por", {
      logger: (m) => {
        if (m && m.status === "recognizing text" && typeof m.progress === "number") {
          onProgress?.(Math.round(m.progress * 100));
        }
      }
    });
    return res?.data?.text || "";
  }

  function montarDadosConferencia() {
    const titulo = (document.getElementById("abTitulo")?.value || "").trim() || "Nova Oferta AlleStore";
    const categoria = document.getElementById("abCategoria")?.value || "Conforto & Lar";
    const loja = document.getElementById("abLoja")?.value || "ml";
    const precoDeRaw = (document.getElementById("abPrecoDe")?.value || "").trim();
    const precoPixRaw = (document.getElementById("abPrecoPix")?.value || "").trim() || "99,90";
    const descontoRaw = (document.getElementById("abDesconto")?.value || "").trim();
    const parcelamento = (document.getElementById("abParcelamento")?.value || "").trim();
    const link = (document.getElementById("abLink")?.value || "").trim() || "https://meli.la/seu-link";

    const slug = slugify(titulo);
    const arquivoNome = `${slug}.jpg`;
    const imageRel = `assets/publicacoes/${arquivoNome}`;
    estadoUpload.slugArquivo = arquivoNome;

    const imgInput = document.getElementById("abImageUrl");
    if (imgInput && !imgInput.dataset.editadoManual) {
      imgInput.value = imageRel;
    }
    const imageUrlFinal = (imgInput?.value || "").trim() || imageRel;

    const precoNum = parseNumeroPreco(precoPixRaw);
    const precoDeFmt = precoDeRaw ? formatarMoedaBr(precoDeRaw) : "";
    const precoPorFmt = formatarMoedaBr(precoPixRaw);
    const descFmt = descontoRaw ? (descontoRaw.includes("%") ? descontoRaw.toUpperCase() : `${descontoRaw}% OFF`) : "";

    const badge = [descFmt, "OFERTA VERIFICADA"].filter(Boolean).join(" • ");
    const alerta = [
      precoDeFmt ? `De ${precoDeFmt} por ${precoPorFmt}` : precoPorFmt,
      descFmt,
      parcelamento
    ].filter(Boolean).join(" • ");

    const kws = Array.from(new Set(
      slug.split("-").filter((w) => w.length >= 3)
        .concat(categoria.toLowerCase().split(/\s+/).filter((w) => w.length >= 3))
        .concat(precoNum > 0 && precoNum <= 100 ? ["ate 100"] : [])
    ));

    const produtoJson = {
      id: slug,
      status: "ativo",
      loja,
      categoria,
      imagemCheia: true,
      badge,
      badgeCor: "bg-emerald-600 text-white",
      titulo,
      preco: precoNum,
      preco_de: precoDeFmt,
      preco_por: precoPorFmt,
      parcelamento: parcelamento || "Confira as condições na página oficial",
      avaliacao: "4.8",
      link,
      imagem: imageUrlFinal,
      imagem_card: imageUrlFinal,
      alerta,
      opiniao: `${titulo} selecionado pela curadoria AlleStore${descFmt ? ` com ${descFmt}` : ""}.`,
      keywords: kws
    };

    const linhaPreco = precoDeFmt
      ? `De ~${precoDeFmt}~ por *${precoPorFmt}*${descFmt ? ` (${descFmt})` : ""} 🔥`
      : `Por *${precoPorFmt}*${descFmt ? ` (${descFmt})` : ""} 🔥`;

    const linhasGrupos = [`*${titulo}*`, "", linhaPreco];
    if (parcelamento) linhasGrupos.push(`_(${parcelamento})_`);
    linhasGrupos.push("", `*${rotuloLoja(loja)}* 👇🏼`, `🛒 ${link}`);

    const copyGrupos = linhasGrupos.join("\n");
    const copyStatus = [`*${titulo}*`, linhaPreco, `🛒 ${link}`].join("\n");

    estadoUpload.ultimoPayload = {
      produtoJson,
      copyGrupos,
      copyStatus,
      arquivoNome,
      imageUrlFinal
    };

    const preG = document.getElementById("abCopyGrupos");
    const preS = document.getElementById("abCopyStatus");
    const preJ = document.getElementById("abJsonOut");
    if (preG) preG.textContent = copyGrupos;
    if (preS) preS.textContent = copyStatus;
    if (preJ) preJ.textContent = JSON.stringify(produtoJson, null, 2);

    return estadoUpload.ultimoPayload;
  }

  /**
   * Gancho modular preparado para futura integração com Cloudflare Worker ou Google Apps Script
   * para commit automático de produtos.json + imagem em assets/publicacoes/ no GitHub.
   */
  async function publishToEndpoint(payload, endpointUrl = PUBLISH_ENDPOINT_URL) {
    if (!endpointUrl) {
      return {
        ok: false,
        modo: "local",
        mensagem: "Endpoint remoto ainda não configurado. Use os botões de baixar imagem padronizada e produtos.json atualizado."
      };
    }
    const resp = await fetch(endpointUrl, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        produto: payload.produtoJson,
        arquivo_imagem: payload.arquivoNome,
        imagem_base64: estadoUpload.dataUrlPadronizado || "",
        copy_grupos: payload.copyGrupos,
        copy_status: payload.copyStatus
      })
    });
    if (!resp.ok) {
      throw new Error(`HTTP ${resp.status} ao publicar no endpoint.`);
    }
    return resp.json();
  }

  function baixarImagemPadronizada(ctx) {
    const dados = montarDadosConferencia();
    if (!estadoUpload.blobPadronizado && !estadoUpload.dataUrlPadronizado) {
      ctx?.showToast?.("⚠️ Anexe primeiro uma foto da galeria.");
      return;
    }
    const url = estadoUpload.blobPadronizado
      ? URL.createObjectURL(estadoUpload.blobPadronizado)
      : estadoUpload.dataUrlPadronizado;
    const a = document.createElement("a");
    a.href = url;
    a.download = dados.arquivoNome;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    if (estadoUpload.blobPadronizado) setTimeout(() => URL.revokeObjectURL(url), 1000);
    ctx?.showToast?.(`⬇️ Imagem padronizada baixada (${dados.arquivoNome}) — salve em assets/publicacoes/!`);
  }

  async function baixarProdutosJsonComUpload(ctx) {
    const { produtoJson } = montarDadosConferencia();
    let listaAtual = Array.isArray(ctx?.getCatalogoProdutos?.()) ? ctx.getCatalogoProdutos().slice() : [];
    if (!listaAtual.length) {
      try {
        const resp = await fetch(`produtos.json?v=${Date.now()}`, { cache: "no-store" });
        if (resp.ok) {
          const parsed = await resp.json();
          if (Array.isArray(parsed)) listaAtual = parsed;
        }
      } catch (_) {}
    }
    const semDup = listaAtual.filter(
      (p) => p && p.id !== produtoJson.id && (!produtoJson.link || p.link !== produtoJson.link)
    );
    const atualizado = [produtoJson, ...semDup];
    const blob = new Blob([JSON.stringify(atualizado, null, 2) + "\n"], { type: "application/json;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "produtos.json";
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    ctx?.showToast?.(`📦 produtos.json atualizado baixado (${atualizado.length} produtos)!`);
  }

  function montarWidgetAlleBotUpload(containerId, ctx) {
    const host = document.getElementById(containerId);
    if (!host) return;

    host.innerHTML = `
      <section class="glass bento-panel ab-upload-panel">
        <div class="bento-head">
          <div>
            <span class="badge" style="background:#10b981;color:#052e16;">📸 ALLE BOT • FOTO DA GALERIA + LINK</span>
            <h2 class="offer-title" style="margin-top:6px;">Cadastro Rápido pelo Celular (Sem Comandos)</h2>
            <p class="offer-why">Toque no ícone de galeria, escolha o print do anúncio (ou arte pronta), cole o link <code>meli.la</code> e confira a leitura automática.</p>
          </div>
        </div>

        <div class="ab-composer">
          <input id="abFileInput" type="file" accept="image/*" class="hidden" />
          <button type="button" class="ab-cam-btn" id="abBtnGaleria" title="Anexar imagem da galeria" aria-label="Anexar imagem da galeria">
            📷
          </button>
          <input id="abQuickInput" type="text" class="ab-text-input" placeholder="Cole o link meli.la, shopee ou amazon (opcional texto curto)..." autocomplete="off" />
          <button type="button" class="btn btn-copy ab-send-btn" id="abBtnProcessar">✨ Ler &amp; Gerar</button>
        </div>

        <div id="abPreviewStrip" class="ab-preview-strip hidden">
          <img id="abMiniThumb" src="${FALLBACK_IMG}" alt="Miniatura selecionada" />
          <div style="flex:1;min-width:0;">
            <p id="abFileInfo" class="channel-title">Imagem pronta</p>
            <p id="abOcrStatus" class="offer-why">Aguardando leitura...</p>
            <div id="abProgressWrap" class="ab-progress-wrap hidden">
              <div id="abProgressBar" class="ab-progress-bar" style="width:0%"></div>
            </div>
          </div>
          <button type="button" class="btn btn-sm" id="abBtnLimparFoto">✕</button>
        </div>

        <div id="abImovelAlert" class="ab-imovel-alert hidden">
          <div>
            <strong>🏢 Termo de Imóvel detectado!</strong>
            <p class="offer-why" style="margin-top:4px;">Para nunca misturar imóveis com varejo, cadastre e divulgue imóveis pela aba sóbria <strong>Parceiros &amp; Imóveis</strong>.</p>
          </div>
          <button type="button" class="btn" id="abBtnIrImoveis">🏢 Ir para Parceiros &amp; Imóveis</button>
        </div>

        <div id="abConferenciaWrap" class="ab-conferencia hidden">
          <div class="np-grid">
            <div class="np-form" id="abFormEdit">
              <label class="np-field np-full">
                <span>Título extraído (editável)</span>
                <input id="abTitulo" type="text" placeholder="Nome curto do produto" />
              </label>

              <label class="np-field">
                <span>Categoria detectada</span>
                <select id="abCategoria">
                  <option value="Conforto & Lar">Conforto &amp; Lar</option>
                  <option value="Autocuidado & Estilo">Autocuidado &amp; Estilo</option>
                  <option value="Setup & Estudos">Setup &amp; Estudos (Tech/Cursos)</option>
                  <option value="Rotina & Movimento">Rotina &amp; Movimento</option>
                  <option value="Kids & Férias">Kids &amp; Férias</option>
                </select>
              </label>

              <label class="np-field">
                <span>Loja</span>
                <select id="abLoja">
                  <option value="ml">Mercado Livre</option>
                  <option value="shopee">Shopee</option>
                  <option value="amazon">Amazon</option>
                  <option value="magalu">Magalu</option>
                </select>
              </label>

              <label class="np-field">
                <span>Preço Pix / Atual</span>
                <input id="abPrecoPix" type="text" placeholder="Ex.: 78,90" />
              </label>

              <label class="np-field">
                <span>Preço Antigo (De)</span>
                <input id="abPrecoDe" type="text" placeholder="Ex.: 109,90" />
              </label>

              <label class="np-field">
                <span>% OFF</span>
                <input id="abDesconto" type="text" placeholder="Ex.: 28% OFF" />
              </label>

              <label class="np-field">
                <span>Parcelamento / Entrega</span>
                <input id="abParcelamento" type="text" placeholder="Ex.: 6x s/ juros • FULL" />
              </label>

              <label class="np-field np-full">
                <span>Link de Afiliado</span>
                <input id="abLink" type="url" placeholder="https://meli.la/..." />
              </label>

              <label class="np-field np-full">
                <span>image_url (padrão assets/publicacoes/)</span>
                <input id="abImageUrl" type="text" placeholder="assets/publicacoes/produto.jpg" />
              </label>

              <div class="np-actions np-full">
                <button type="button" class="btn btn-copy" id="abBtnBaixarImg">⬇️ Baixar Imagem Padronizada</button>
                <button type="button" class="btn" id="abBtnCopiarJson">📋 Copiar Bloco JSON</button>
                <button type="button" class="btn btn-wa" id="abBtnBaixarJson">📦 Baixar produtos.json atualizado</button>
              </div>
            </div>

            <div class="np-preview-col">
              <div class="np-subcard">
                <div class="channel-head">
                  <span class="channel-title">💬 Copy Grupos (Ultra-Clean)</span>
                  <button type="button" class="btn btn-sm btn-copy" id="abBtnCopyGrupos">📋 Copiar</button>
                </div>
                <pre id="abCopyGrupos" class="msg-pre"></pre>
              </div>

              <div class="np-subcard">
                <div class="channel-head">
                  <span class="channel-title">📱 Copy Status / Stories</span>
                  <button type="button" class="btn btn-sm btn-copy" id="abBtnCopyStatus">📋 Copiar</button>
                </div>
                <pre id="abCopyStatus" class="msg-pre"></pre>
              </div>

              <details class="np-subcard">
                <summary class="channel-title" style="cursor:pointer;">🧩 Ver Bloco JSON gerado</summary>
                <pre id="abJsonOut" class="msg-pre" style="margin-top:8px;font-size:11.5px;max-height:220px;overflow:auto;"></pre>
              </details>
            </div>
          </div>
        </div>
      </section>
    `;

    const fileInput = document.getElementById("abFileInput");
    const btnGaleria = document.getElementById("abBtnGaleria");
    const quickInput = document.getElementById("abQuickInput");
    const btnProcessar = document.getElementById("abBtnProcessar");
    const previewStrip = document.getElementById("abPreviewStrip");
    const miniThumb = document.getElementById("abMiniThumb");
    const fileInfo = document.getElementById("abFileInfo");
    const ocrStatus = document.getElementById("abOcrStatus");
    const progressWrap = document.getElementById("abProgressWrap");
    const progressBar = document.getElementById("abProgressBar");
    const imovelAlert = document.getElementById("abImovelAlert");
    const conferenciaWrap = document.getElementById("abConferenciaWrap");

    async function processarImagemEExtrair() {
      const textoUsuario = (quickInput?.value || "").trim();
      if (!estadoUpload.dataUrlPadronizado && !textoUsuario) {
        ctx?.showToast?.("📷 Selecione uma imagem da galeria ou cole o link de afiliado.");
        return;
      }

      if (ehTermoImovel(textoUsuario)) {
        imovelAlert?.classList.remove("hidden");
        conferenciaWrap?.classList.add("hidden");
        return;
      }

      imovelAlert?.classList.add("hidden");
      let textoOcr = "";

      if (estadoUpload.dataUrlPadronizado) {
        estadoUpload.ocrRodando = true;
        previewStrip?.classList.remove("hidden");
        progressWrap?.classList.remove("hidden");
        if (progressBar) progressBar.style.width = "12%";
        if (ocrStatus) ocrStatus.textContent = "🔍 Lendo texto do print (OCR local no navegador)...";
        try {
          textoOcr = await executarOcrNoNavegador(estadoUpload.dataUrlPadronizado, (pct) => {
            if (progressBar) progressBar.style.width = `${Math.max(12, pct)}%`;
            if (ocrStatus) ocrStatus.textContent = `🔍 Lendo print... ${pct}%`;
          });
          if (ocrStatus) ocrStatus.textContent = "✅ Leitura concluída! Confira ou ajuste os campos abaixo.";
        } catch (_) {
          if (ocrStatus) ocrStatus.textContent = "✏️ OCR indisponível/desfocado — preencha os campos manualmente abaixo (fallback ativo).";
        } finally {
          estadoUpload.ocrRodando = false;
          setTimeout(() => progressWrap?.classList.add("hidden"), 700);
        }
      }

      const extraido = extrairCamposDoTextoOcr(textoOcr, textoUsuario);
      if (extraido.ehImovel) {
        imovelAlert?.classList.remove("hidden");
        conferenciaWrap?.classList.add("hidden");
        return;
      }

      const setVal = (id, val) => {
        const el = document.getElementById(id);
        if (el) el.value = val || "";
      };
      const imgUrlEl = document.getElementById("abImageUrl");
      if (imgUrlEl) delete imgUrlEl.dataset.editadoManual;

      setVal("abTitulo", extraido.titulo);
      setVal("abCategoria", extraido.categoria);
      setVal("abLoja", extraido.loja);
      setVal("abPrecoPix", extraido.precoPix);
      setVal("abPrecoDe", extraido.precoDe);
      setVal("abDesconto", extraido.desconto);
      setVal("abParcelamento", extraido.parcelamento);
      setVal("abLink", extraido.link);

      conferenciaWrap?.classList.remove("hidden");
      montarDadosConferencia();
    }

    btnGaleria?.addEventListener("click", () => fileInput?.click());

    fileInput?.addEventListener("change", async (e) => {
      const file = e.target.files?.[0];
      if (!file) return;
      try {
        previewStrip?.classList.remove("hidden");
        if (ocrStatus) ocrStatus.textContent = "⚙️ Comprimindo e padronizando imagem via canvas...";
        const comp = await comprimirEPadronizarImagem(file);
        estadoUpload.blobPadronizado = comp.blob;
        estadoUpload.dataUrlPadronizado = comp.dataUrl;
        if (miniThumb) miniThumb.src = comp.dataUrl;
        const kb = Math.round(comp.blob.size / 1024);
        if (fileInfo) fileInfo.textContent = `${file.name} (${comp.width}×${comp.height} • ${kb} KB)`;
        await processarImagemEExtrair();
      } catch (_) {
        ctx?.showToast?.("⚠️ Não foi possível ler essa imagem. Tente outro print.");
      }
    });

    btnProcessar?.addEventListener("click", processarImagemEExtrair);
    quickInput?.addEventListener("keydown", (e) => {
      if (e.key === "Enter") {
        e.preventDefault();
        processarImagemEExtrair();
      }
    });

    document.getElementById("abBtnLimparFoto")?.addEventListener("click", () => {
      estadoUpload.blobPadronizado = null;
      estadoUpload.dataUrlPadronizado = "";
      if (fileInput) fileInput.value = "";
      previewStrip?.classList.add("hidden");
      imovelAlert?.classList.add("hidden");
    });

    document.getElementById("abBtnIrImoveis")?.addEventListener("click", () => {
      ctx?.trocarAba?.("parceiros");
    });

    document.getElementById("abImageUrl")?.addEventListener("input", (e) => {
      e.target.dataset.editadoManual = "1";
    });

    document.getElementById("abFormEdit")?.addEventListener("input", montarDadosConferencia);
    document.getElementById("abFormEdit")?.addEventListener("change", montarDadosConferencia);

    document.getElementById("abBtnBaixarImg")?.addEventListener("click", () => baixarImagemPadronizada(ctx));
    document.getElementById("abBtnCopiarJson")?.addEventListener("click", () => {
      const { produtoJson } = montarDadosConferencia();
      ctx?.copiarTexto?.(JSON.stringify(produtoJson, null, 2));
      ctx?.showToast?.("✅ Bloco JSON copiado!");
    });
    document.getElementById("abBtnBaixarJson")?.addEventListener("click", () => baixarProdutosJsonComUpload(ctx));
    document.getElementById("abBtnCopyGrupos")?.addEventListener("click", () => {
      const { copyGrupos } = montarDadosConferencia();
      ctx?.copiarTexto?.(copyGrupos);
    });
    document.getElementById("abBtnCopyStatus")?.addEventListener("click", () => {
      const { copyStatus } = montarDadosConferencia();
      ctx?.copiarTexto?.(copyStatus);
    });
  }

  window.AlleBotUpload = {
    montarWidgetAlleBotUpload,
    publishToEndpoint,
    extrairCamposDoTextoOcr,
    detectarCategoriaPorTexto,
    ehTermoImovel
  };
})();
