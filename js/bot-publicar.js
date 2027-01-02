/* ============================================================================
 * ALLE BOT PUBLICAR — PUBLICAÇÃO EXPRESSA (PRINT + LINK + OCR INTELIGENTE)
 * Fluxo: Alle Bot -> "Publicar" -> Senha -> Link + Print -> Conferir -> Confirmar
 * • Print desktop paisagem (ML):
 *     - OCR recorta automaticamente a coluna central (2x zoom) -> precisão muito maior!
 *     - Foto do card recorta automaticamente a área do produto (c/ botão 1-clique p/ foto inteira)
 * • Detecta categoria via mapa de palavras-chave (1-clique para ajustar)
 * • Bloqueia anúncios de imóveis (casa, lote, apartamento, terreno, CRECI)
 * • Executa pré-auditoria Anti-Fraude no texto lido (anti-fraud-audit)
 * ============================================================================ */

(function () {
  const ALLE_PUBLISH_WORKER_URL = "https://allestore-publicar.alexfernandess.workers.dev";
  const TESSERACT_CDN = "https://cdn.jsdelivr.net/npm/tesseract.js@5/dist/tesseract.min.js";

  const DOMINIOS_PERMITIDOS = [
    "meli.la",
    "mercadolivre.com.br",
    "amzn.to",
    "link.amazon",
    "s.shopee.com.br",
    "magazineluiza.onelink.me"
  ];

  const CATEGORIAS = [
    "Tech & Games",
    "Setup & Estudos",
    "Fé & Família",
    "Conforto & Lar",
    "Rotina & Movimento",
    "Auto & Estrada",
    "Autocuidado & Estilo",
    "Kids & Férias"
  ];

  const MAPA_CATEGORIAS = [
    {
      categoria: "Auto & Estrada",
      regex: /\b(pneu|pneus|aro 1[3-9]|goodyear|pirelli|michelin|bridgestone|continental|dunlop|automotivo|veicular|macaco hidraulico|calibrador|compressor automotivo|aspirador automotivo|cabo de chupeta|bateria automotiva|capacete moto|bau moto)\b/i
    },
    {
      categoria: "Fé & Família",
      regex: /\b(biblia|catolic\w*|terco|sao bento|nossa senhora|santo|santa missa|banquete do cordeiro|crucifixo|devocional|oracao|evangelho|sagrada familia|uno|jogo de tabuleiro)\b/i
    },
    {
      categoria: "Autocuidado & Estilo",
      regex: /\b(perfume|colonia|edp|edt|gloss|batom|blush|rimel|base facial|corretivo|shampoo|condicionador|mascara capilar|protetor solar|skincare|hidratante|serum|creme facial|blusa|calca|vestido|saia|sandalia|salto|conjunto feminino|beleza|maquiagem|secador|chapinha|modelador|eudora|siage|franciny|fran|loreal|l'oreal|natura|boticario|azzaro|yara|asad)\b/i
    },
    {
      categoria: "Tech & Games",
      regex: /\b(iphone|samsung|galaxy|xiaomi|poco|motorola|celular|smartphone|tablet|ipad|fone|headphone|earbuds|jbl|smartwatch|redmi watch|ssd|power bank|ps5|playstation|dualsense|xbox|nintendo|razer gold|gift card|gta|console|roku|fire tv|echo dot|alexa|smart tv|camera wi-?fi|kindle)\b/i
    },
    {
      categoria: "Setup & Estudos",
      regex: /\b(notebook|laptop|macbook|mouse|mousepad|deskpad|teclado|monitor|impressora|webcam|microfone|fifine|carregador|fonte \d+w|cabo usb|filtro de linha|regua de energia|pomodoro|timer|temporizador|escrivaninha|cadeira de escritorio|cadeira ergonomica|parafusadeira|furadeira|ferramenta|chave de fenda|concurso|estudo|fichario|calculadora)\b/i
    },
    {
      categoria: "Rotina & Movimento",
      regex: /\b(whey|creatina|omega|suplemento|pre treino|halter|anilha|academia|stanley|garrafa termica|termolar|bolsa termica|lancheira|marmita|cooler|caixa termica|camping|praia|pesca|bicicleta eletrica|bike spinning|scooter|patinete|tenis|chuteira|chinelo|slide|bola de futebol|luva de boxe|saco de pancada|bermuda|dry fit|esporte|fitness|top academia|toalha gelada|puma|mizuno|adidas|nike|olympikus)\b/i
    },
    {
      categoria: "Kids & Férias",
      regex: /\b(bicicleta infantil|aro 24|aro 20|pista de carrinhos|lava rapido|drone|lego|brinquedo|infantil|pelucia|boneco|boneca|carrinho|carrinhos|miniatura|hot wheels|triciclo|crianca|bebe|fralda|chupeta|mamadeira|escolar infantil)\b/i
    },
    {
      categoria: "Conforto & Lar",
      regex: /\b(quadro decorativo|moldura|air fryer|airfryer|fritadeira|micro-ondas|microondas|grill|sanduicheira|liquidificador|cafeteira|panela|frigideira|pote hermetico|porta condimentos|queijeira|lixeira|ventilador|climatizador|umidificador|ar condicionado|manta sofa|cobre leito|lencol|edredom|toalha|tapete|cortina|almofada|cozinha|sala|quarto|banheiro|decoracao|whiskas|racao|pet|gato|cachorro)\b/i
    }
  ];

  const REGEX_IMOVEIS_FORTE = /\b(lote|lotes|apartamento|apto|terreno|creci|imovel|imoveis|aluguel|aluga-se|condominio|iptu|sobrado|kitnet|cobertura|corretor|vagas de garagem|casa a venda|vende-se casa|casa para alugar|casa em condominio|casa \d+ quartos?)\b/i;
  const REGEX_TITULO_CASA_IMOVEL = /^casa\b.*\b(quarto|quartos|suite|suites|garagem|terreno|lote|m2|m²|venda|aluguel|df|brasilia|aguas claras|taguatinga|ceilandia|samambaia|vicente pires|guara)\b/i;

  const SINAIS_ANTIFRAUDE = [
    { regex: /atendimento\s+ruim/i, motivo: "Indicador de 'Atendimento ruim' detectado no print" },
    { regex: /compartilh(ar|amento)\s+(de\s+)?tela/i, motivo: "Menção suspeita a compartilhamento de tela" },
    { regex: /(pagamento|pagar|pix|taxa|sinal)\s+(por\s+fora|fora\s+da\s+plataforma)/i, motivo: "Menção a pagamento ou taxa fora da plataforma" },
    { regex: /projeto\s+em\s+pdf/i, motivo: "Anúncio indica 'projeto em PDF' (não é o produto físico)" }
  ];

  let pinSessaoMemoria = "";

  function setPinSessao(pin) {
    pinSessaoMemoria = String(pin || "").trim();
  }

  function limparPinSessao() {
    pinSessaoMemoria = "";
  }

  function esc(str) {
    return String(str || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function normalizarTexto(str) {
    return String(str || "")
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "");
  }

  function linkValido(urlStr) {
    try {
      const u = new URL(String(urlStr || "").trim());
      if (u.protocol !== "https:") return false;
      const host = u.hostname.toLowerCase();
      return DOMINIOS_PERMITIDOS.some((d) => host === d || host.endsWith(`.${d}`));
    } catch {
      return false;
    }
  }

  function parseNumeroPreco(str) {
    const limpo = String(str || "").replace(/[^\d.,]/g, "").trim();
    if (!limpo) return null;
    const norm = limpo.includes(",") ? limpo.replace(/\./g, "").replace(",", ".") : limpo;
    const n = parseFloat(norm);
    return Number.isFinite(n) && n > 0 ? Number(n.toFixed(2)) : null;
  }

  function formatarMoedaBr(valor) {
    const num = typeof valor === "number" ? valor : parseNumeroPreco(valor);
    if (num === null) return "";
    return "R$ " + num.toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  }

  function detectarImovel(titulo, textoCompleto) {
    const tNorm = normalizarTexto(titulo || "");
    const cNorm = normalizarTexto(textoCompleto || "");
    return REGEX_IMOVEIS_FORTE.test(tNorm) ||
      REGEX_IMOVEIS_FORTE.test(cNorm) ||
      REGEX_TITULO_CASA_IMOVEL.test(tNorm);
  }

  function detectarCategoriaPorTexto(titulo, textoOcr) {
    const tNorm = normalizarTexto(titulo || "");
    if (tNorm) {
      for (const regra of MAPA_CATEGORIAS) {
        if (regra.regex.test(tNorm)) return regra.categoria;
      }
    }
    const trechoPrincipal = String(textoOcr || "").split(/produtos relacionados|quem viu este produto/i)[0] || "";
    const cNorm = normalizarTexto(trechoPrincipal);
    for (const regra of MAPA_CATEGORIAS) {
      if (regra.regex.test(cNorm)) return regra.categoria;
    }
    return "Ofertas Gerais";
  }

  function carregarImagemArquivo(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onerror = () => reject(new Error("Não foi possível ler a imagem."));
      reader.onload = () => {
        const img = new Image();
        img.onerror = () => reject(new Error("Formato de imagem inválido."));
        img.onload = () => resolve(img);
        img.src = reader.result;
      };
      reader.readAsDataURL(file);
    });
  }

  function ehPrintDesktopML(img) {
    return img && img.width >= 600 && (img.width / Math.max(img.height, 1)) >= 1.3;
  }

  // Gera imagem ampliada da coluna central (ou imagem inteira se mobile) para OCR preciso
  function gerarCanvasParaOcr(img) {
    const desktop = ehPrintDesktopML(img);
    const sx = desktop ? Math.round(img.width * 0.37) : 0;
    const sy = desktop ? Math.round(img.height * 0.02) : 0;
    const sw = desktop ? Math.round(img.width * 0.32) : img.width;
    const sh = desktop ? Math.round(img.height * 0.65) : img.height;

    const escala = desktop ? Math.min(2.2, 1100 / Math.max(sw, 1)) : 1;
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(sw * escala);
    canvas.height = Math.round(sh * escala);
    const ctx = canvas.getContext("2d");
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(img, sx, sy, sw, sh, 0, 0, canvas.width, canvas.height);
    return canvas;
  }

  // Gera imagem comprimida <= ~38KB para o card (recortando foto do produto se print desktop ML)
  function gerarImagemCard(img, recortarFotoML) {
    let sx = 0, sy = 0, sw = img.width, sh = img.height;
    if (recortarFotoML && ehPrintDesktopML(img)) {
      sx = Math.round(img.width * 0.085);
      sy = Math.round(img.height * 0.135);
      sw = Math.round(img.width * 0.29);
      sh = Math.round(img.height * 0.56);
    }

    const maxLado = 480;
    let dw = sw;
    let dh = sh;
    if (dw > maxLado || dh > maxLado) {
      if (dw >= dh) {
        dh = Math.round((dh * maxLado) / dw);
        dw = maxLado;
      } else {
        dw = Math.round((dw * maxLado) / dh);
        dh = maxLado;
      }
    }

    const canvas = document.createElement("canvas");
    canvas.width = dw;
    canvas.height = dh;
    const ctx = canvas.getContext("2d");
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, dw, dh);
    ctx.drawImage(img, sx, sy, sw, sh, 0, 0, dw, dh);

    let qualidade = 0.78;
    let dataUrl = canvas.toDataURL("image/jpeg", qualidade);
    while (dataUrl.length > 39000 && qualidade > 0.35) {
      qualidade -= 0.1;
      dataUrl = canvas.toDataURL("image/jpeg", qualidade);
    }
    return dataUrl;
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
      script.onerror = () => reject(new Error("Sem conexão para carregar OCR."));
      document.head.appendChild(script);
    });
  }

  async function executarOcrNoNavegador(fonteImagem, onProgress) {
    const Tesseract = await carregarTesseractSobDemanda();
    const res = await Tesseract.recognize(fonteImagem, "por", {
      logger: (m) => {
        if (m && m.status === "recognizing text" && typeof m.progress === "number") {
          onProgress?.(Math.round(m.progress * 100));
        }
      }
    });
    return res?.data?.text || "";
  }

  function auditarAntiFraudeTexto(texto) {
    const alertas = [];
    for (const regra of SINAIS_ANTIFRAUDE) {
      if (regra.regex.test(texto || "")) {
        alertas.push(regra.motivo);
      }
    }
    return alertas;
  }

  function extrairDadosDoOcr(textoOcr) {
    const bruto = String(textoOcr || "");
    const linhas = bruto
      .split(/\r?\n/)
      .map((l) => l.replace(/\s+/g, " ").trim())
      .filter((l) => l.length >= 2);

    const textoSemRuidoPreco = linhas
      .filter((l) => !/(frete gr[aá]tis acima|cart[aã]o mercado pago|cashback|meli\+|economize|cupom por seguir|em pedidos|chegar[aá]|retire)/i.test(l))
      .join("\n");

    // 1. % OFF
    const matchOff = bruto.match(/(\d{1,2})\s*%\s*OFF/i);
    let desconto = matchOff ? `${matchOff[1]}% OFF` : "";

    // 2. Parcelamento
    const matchParc = textoSemRuidoPreco.match(/(\d{1,2}x\s*(?:de\s*)?R\$\s*[\d.,]+(?:\s*sem\s*juros)?)/i);
    const parcelamento = matchParc ? matchParc[1].replace(/\s+/g, " ").trim() : "";

    // 3. Preços (suporta "R$ 54,90", "R$ 54 90", "R$ 1.780")
    const precos = [];
    const regexPreco = /R\$\s*(\d{1,3}(?:\.\d{3})*(?:,\d{2})?|\d+(?:,\d{2})?)(?:\s+(\d{2})(?!\d))?/gi;
    let m;
    while ((m = regexPreco.exec(textoSemRuidoPreco)) !== null) {
      let raw = m[1];
      if (!raw.includes(",") && m[2]) {
        raw = `${raw},${m[2]}`;
      }
      const val = parseNumeroPreco(raw);
      if (val !== null && val >= 5 && val <= 99999) {
        if (parcelamento && parcelamento.includes(m[1])) continue;
        if (!precos.some((p) => Math.abs(p.val - val) < 0.01)) {
          precos.push({ val, fmt: formatarMoedaBr(val) });
        }
      }
    }

    let precoDe = "";
    let precoPor = "";
    if (precos.length >= 2 && precos[0].val > precos[1].val) {
      precoDe = precos[0].fmt;
      precoPor = precos[1].fmt;
      if (!desconto) {
        const pct = Math.round(((precos[0].val - precos[1].val) / precos[0].val) * 100);
        if (pct >= 5 && pct <= 90) desconto = `${pct}% OFF`;
      }
    } else if (precos.length >= 1) {
      precoPor = precos[0].fmt;
    }

    // 4. Título do produto (filtro substring robusto — ignora cabeçalhos/badges com ícones)
    const ruidoSubstring = /(acesse a loja|loja oficial de|conferir mais|novo\s*\||\+\s*\d+\s*(mil\s*)?vendidos|mais vendido|\d+[º°]\s+em\s+|ver meios|ver caracter|comprar agora|adicionar ao|chegar[aá]|retire gr|quantidade:|vendido por|devolu[cç][aã]o|compra garantida|frete gr[aá]tis|assinando o|meli\+|cart[aã]o mercado pago|cashback|enviado pelo|armazenado|o que voc[eê] precisa|escolha da amazon|hist[oó]rico de pre|em estoque|produtos relacionados|voc[eê] tamb[eé]m pode)/i;

    let titulo = "";
    for (let i = 0; i < linhas.length; i++) {
      const l = linhas[i];
      if (l.length < 8 || l.length > 115) continue;
      if (ruidoSubstring.test(l)) continue;
      if (/^[\d.,\s★*•|()+-]+$/.test(l)) continue;
      if (/R\$/i.test(l) || /\d+\s*%\s*OFF/i.test(l)) continue;
      if (/^\d[.,]\d\s/.test(l)) continue; // linha de nota "4.7 ★★★★★"

      titulo = l;
      // Une até 2 linhas seguintes se fizerem parte do título quebrado
      for (let k = 1; k <= 2; k++) {
        const prox = linhas[i + k];
        if (
          prox &&
          prox.length >= 4 &&
          prox.length <= 70 &&
          !ruidoSubstring.test(prox) &&
          !/^[\d.,\s★*•|()+-]+$/.test(prox) &&
          !/R\$/i.test(prox) &&
          !/\d+\s*%\s*OFF/i.test(prox) &&
          !/^\d[.,]\d\b/.test(prox) &&
          (titulo.length + prox.length) <= 130
        ) {
          titulo = `${titulo} ${prox}`;
        } else {
          break;
        }
      }
      break;
    }

    const categoria = detectarCategoriaPorTexto(titulo, bruto);
    const ehImovel = detectarImovel(titulo, bruto);
    const alertasFraude = auditarAntiFraudeTexto(bruto);

    return {
      titulo: titulo.trim(),
      preco_de: precoDe,
      preco_por: precoPor,
      desconto,
      parcelamento,
      categoria,
      ehImovel,
      alertasFraude
    };
  }

  function montarCopyRapida(oferta) {
    return [
      `✨ *${oferta.titulo}*`,
      ``,
      oferta.preco_de
        ? `💰 De ~${oferta.preco_de}~ por *${oferta.preco_por}*${oferta.desconto ? ` (${oferta.desconto})` : ""}`
        : `💰 Por *${oferta.preco_por}*${oferta.desconto ? ` (${oferta.desconto})` : ""}`,
      ``,
      `👉 Garanta na loja oficial: ${oferta.link}`,
      ``,
      `⚠️ _Preço e estoque sujeitos a alteração._`,
      `🌐 https://alletechstore.com.br`
    ].join("\n");
  }

  function copiarTexto(texto, btnEl, labelOk = "✅ Copiado!") {
    const done = () => {
      if (!btnEl) return;
      const orig = btnEl.dataset.orig || btnEl.textContent;
      btnEl.dataset.orig = orig;
      btnEl.textContent = labelOk;
      clearTimeout(btnEl._t);
      btnEl._t = setTimeout(() => { btnEl.textContent = orig; }, 2000);
    };
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(texto).then(done).catch(done);
    } else {
      const ta = document.createElement("textarea");
      ta.value = texto;
      ta.style.position = "fixed";
      ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.select();
      try { document.execCommand("copy"); } catch (_) {}
      document.body.removeChild(ta);
      done();
    }
  }

  function montarCardPublicacaoHtml() {
    const uid = `botpub_${Math.random().toString(36).slice(2, 8)}`;

    return `
      <div id="${uid}" data-bot-publicar-root="true"
        class="bg-[#1E293B] border border-[#10B981]/50 p-3.5 rounded-2xl rounded-tl-sm shadow-md space-y-2.5 text-xs text-[#F8FAFC]">
        <div class="space-y-0.5">
          <p class="font-black text-[#EAB308] text-xs sm:text-sm">🚀 Publicação Expressa (Print + Link)</p>
          <p class="text-[11px] text-slate-300 leading-snug">Cole o <strong>link</strong> e envie o <strong>print do anúncio</strong> — o OCR recorta a foto, lê os dados e você só confere!</p>
        </div>

        <div class="space-y-2">
          <!-- 1. LINK AFILIADO -->
          <input type="url" data-bp-field="link" placeholder="1. Cole o link afiliado (https://meli.la/... ou link.amazon/...)"
            class="w-full px-3 py-2.5 rounded-xl bg-[#0F172A] border border-slate-700 text-xs text-white placeholder-slate-400 focus:outline-none focus:border-[#EAB308]" />

          <!-- 2. PRINT DO ANÚNCIO (DISPARA OCR + RECORTE AUTOMÁTICO) -->
          <div class="rounded-xl bg-[#0F172A] border border-dashed border-[#EAB308]/55 p-3 space-y-2">
            <label class="flex items-center justify-between gap-2 cursor-pointer">
              <span class="text-[11.5px] font-extrabold text-white">2. 📸 Print ou foto do produto</span>
              <span class="px-3 py-1.5 rounded-lg bg-[#EAB308] hover:bg-amber-400 text-[#0F172A] font-black text-[11px] transition">Escolher foto</span>
              <input type="file" accept="image/*" data-bp-file class="hidden" />
            </label>
            <div data-bp-preview-wrap class="hidden flex items-center gap-2.5 pt-1">
              <img data-bp-preview src="" alt="Prévia" class="w-16 h-16 rounded-lg object-contain bg-white p-1 shrink-0 border border-slate-700" />
              <div class="min-w-0 space-y-1 flex-1">
                <p data-bp-file-info class="text-[10.5px] text-emerald-300 font-bold leading-snug"></p>
                <p data-bp-ocr-progress class="text-[10.5px] text-[#EAB308] font-bold leading-snug"></p>
                <button type="button" data-bp-toggle-crop
                  class="hidden text-[10px] font-extrabold px-2 py-0.5 rounded-md bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-600 transition">
                  🖼️ Usar imagem inteira
                </button>
              </div>
            </div>
          </div>

          <!-- ALERTA ANTI-FRAUDE AUTOMÁTICO DO OCR -->
          <div data-bp-fraud-box class="hidden rounded-xl bg-red-500/15 border border-red-500/50 p-2.5 text-[11px] text-red-200 space-y-1">
            <p class="font-black text-red-300">🛑 Alerta Anti-Fraude detectado no print!</p>
            <p data-bp-fraud-list class="leading-snug"></p>
          </div>

          <!-- BLOQUEIO DE IMÓVEIS -->
          <div data-bp-imovel-box class="hidden rounded-xl bg-amber-500/15 border border-amber-400/60 p-2.5 text-[11px] text-amber-100 space-y-1">
            <p class="font-black text-[#EAB308]">🏠 Anúncio de Imóvel detectado — bloqueado para varejo!</p>
            <p class="leading-snug text-amber-200/90">Imóveis (casa, lote, apartamento, terreno, CRECI) não vão para a vitrine de produtos.</p>
          </div>

          <!-- CONFERÊNCIA RÁPIDA (CAMPOS JÁ PREENCHIDOS PELO OCR E PRONTOS PARA AJUSTE EM 1 SEGUNDO) -->
          <div data-bp-summary class="hidden rounded-xl bg-[#0F172A] border border-[#10B981]/40 p-2.5 space-y-2">
            <span class="block text-[10px] font-black uppercase tracking-wider text-[#10B981]">✨ Confira os dados lidos via OCR</span>

            <input type="text" data-bp-field="titulo" placeholder="Título do produto"
              class="w-full px-2.5 py-2 rounded-lg bg-[#1E293B] border border-slate-700 text-xs font-bold text-white placeholder-slate-400 focus:outline-none focus:border-[#EAB308]" />

            <div class="grid grid-cols-3 gap-1.5">
              <input type="text" data-bp-field="preco_por" placeholder="Preço (R$ 54,90)"
                class="w-full px-2 py-1.5 rounded-lg bg-[#1E293B] border border-slate-700 text-[11.5px] font-bold text-[#10B981] placeholder-slate-400 focus:outline-none focus:border-[#EAB308]" />
              <input type="text" data-bp-field="desconto" placeholder="% OFF (60% OFF)"
                class="w-full px-2 py-1.5 rounded-lg bg-[#1E293B] border border-slate-700 text-[11.5px] font-bold text-[#EAB308] placeholder-slate-400 focus:outline-none focus:border-[#EAB308]" />
              <input type="text" data-bp-field="preco_de" placeholder="De (opcional)"
                class="w-full px-2 py-1.5 rounded-lg bg-[#1E293B] border border-slate-700 text-[11px] text-slate-300 placeholder-slate-500 focus:outline-none focus:border-[#EAB308]" />
            </div>

            <div class="space-y-1">
              <p data-bp-sum-cat class="text-[10px] font-bold text-slate-400">Categoria (1 clique para trocar):</p>
              <div data-bp-cat-pills class="flex flex-wrap gap-1">
                ${CATEGORIAS.map((c) => `
                  <button type="button" data-bp-cat-pick="${esc(c)}"
                    class="text-[10px] font-bold px-2 py-1 rounded-lg border border-slate-700 bg-slate-900 text-slate-300 hover:border-[#EAB308] transition">
                    ${esc(c)}
                  </button>
                `).join("")}
              </div>
            </div>

            <input type="hidden" data-bp-field="categoria" value="Ofertas Gerais" />
            <input type="text" data-bp-field="descricao" placeholder="Observação ou parcelamento (opcional)"
              class="w-full px-2.5 py-1.5 rounded-lg bg-[#1E293B] border border-slate-700 text-[11px] text-slate-200 placeholder-slate-400 focus:outline-none focus:border-[#EAB308]" />
          </div>

          <label class="flex items-start gap-2 rounded-xl bg-emerald-500/10 border border-emerald-500/30 p-2.5 cursor-pointer select-none">
            <input type="checkbox" data-bp-antifraud class="mt-0.5 accent-[#10B981] shrink-0" />
            <span class="text-[10.5px] text-emerald-100 leading-snug">
              <strong>Checklist Anti-Fraude:</strong> conferi loja confiável, preço compatível e sem pagamento/tela por fora.
            </span>
          </label>
        </div>

        <p data-bp-status class="hidden text-[11px] font-bold leading-snug"></p>

        <div class="flex flex-col gap-2 pt-0.5">
          <button type="button" data-bp-submit
            class="w-full inline-flex items-center justify-center gap-1.5 bg-[#10B981] hover:bg-emerald-500 disabled:opacity-50 text-white font-black text-xs py-2.5 px-4 rounded-xl transition shadow-md">
            <span>🚀 Confirmar Publicação</span>
          </button>
          <div data-bp-pos-actions class="hidden grid grid-cols-2 gap-2">
            <button type="button" data-bp-copy-copy
              class="bg-[#EAB308] hover:bg-amber-400 text-[#0F172A] font-black text-[11px] py-2 px-2.5 rounded-xl transition">
              📋 Copiar Copy Zap
            </button>
            <button type="button" data-bp-copy-json
              class="bg-slate-800 hover:bg-slate-700 text-slate-100 border border-slate-600 font-bold text-[11px] py-2 px-2.5 rounded-xl transition">
              🧩 Copiar JSON
            </button>
          </div>
        </div>
      </div>
    `;
  }

  function ligarEventosCardPublicacao(rootEl) {
    if (!rootEl || rootEl.dataset.bpBound === "1") return;
    rootEl.dataset.bpBound = "1";

    let imagemOriginalObj = null;
    let usarRecorteML = false;
    let imagemB64 = "";
    let ocrRodando = false;
    let bloqueadoImovel = false;
    let ultimaOferta = null;

    const statusEl = rootEl.querySelector("[data-bp-status]");
    const btnSubmit = rootEl.querySelector("[data-bp-submit]");
    const posActions = rootEl.querySelector("[data-bp-pos-actions]");
    const fileInput = rootEl.querySelector("[data-bp-file]");
    const previewWrap = rootEl.querySelector("[data-bp-preview-wrap]");
    const previewImg = rootEl.querySelector("[data-bp-preview]");
    const fileInfo = rootEl.querySelector("[data-bp-file-info]");
    const ocrProgress = rootEl.querySelector("[data-bp-ocr-progress]");
    const btnToggleCrop = rootEl.querySelector("[data-bp-toggle-crop]");
    const fraudBox = rootEl.querySelector("[data-bp-fraud-box]");
    const fraudList = rootEl.querySelector("[data-bp-fraud-list]");
    const imovelBox = rootEl.querySelector("[data-bp-imovel-box]");
    const summaryBox = rootEl.querySelector("[data-bp-summary]");
    const sumCat = rootEl.querySelector("[data-bp-sum-cat]");

    const getField = (name) => rootEl.querySelector(`[data-bp-field="${name}"]`);

    const atualizarCategoriaSelecionada = (cat) => {
      const val = CATEGORIAS.includes(cat) ? cat : "Ofertas Gerais";
      const hiddenCat = getField("categoria");
      if (hiddenCat) hiddenCat.value = val;
      if (sumCat) sumCat.textContent = `Categoria: ${val} (1 clique para trocar):`;
      rootEl.querySelectorAll("[data-bp-cat-pick]").forEach((btn) => {
        const ativo = btn.dataset.bpCatPick === val;
        btn.className = ativo
          ? "text-[10px] font-black px-2 py-1 rounded-lg border border-[#EAB308] bg-[#EAB308] text-[#0F172A] shadow-sm transition"
          : "text-[10px] font-bold px-2 py-1 rounded-lg border border-slate-700 bg-slate-900 text-slate-300 hover:border-[#EAB308] transition";
      });
    };

    const atualizarImagemPreview = () => {
      if (!imagemOriginalObj) return;
      imagemB64 = gerarImagemCard(imagemOriginalObj, usarRecorteML);
      if (previewImg) previewImg.src = imagemB64;
      if (fileInfo) {
        const modoTxt = usarRecorteML ? "Foto recortada do print ML" : "Imagem inteira";
        fileInfo.textContent = `${modoTxt} (${Math.round(imagemB64.length / 1024)} KB)`;
      }
      if (btnToggleCrop && ehPrintDesktopML(imagemOriginalObj)) {
        btnToggleCrop.classList.remove("hidden");
        btnToggleCrop.textContent = usarRecorteML ? "🖼️ Usar imagem inteira" : "✂️ Recortar foto (Print ML)";
      }
    };

    const mostrarStatus = (msg, tipo = "info") => {
      if (!statusEl) return;
      statusEl.className = "text-[11px] font-bold leading-snug rounded-lg px-2.5 py-2 " + (
        tipo === "erro" ? "bg-red-500/15 text-red-300 border border-red-500/35" :
        tipo === "ok" ? "bg-emerald-500/15 text-emerald-300 border border-emerald-500/40" :
        "bg-amber-500/15 text-amber-200 border border-amber-400/35"
      );
      statusEl.textContent = msg;
      statusEl.classList.remove("hidden");
    };

    btnToggleCrop?.addEventListener("click", () => {
      usarRecorteML = !usarRecorteML;
      atualizarImagemPreview();
    });

    rootEl.addEventListener("click", (e) => {
      const pill = e.target.closest("[data-bp-cat-pick]");
      if (!pill) return;
      atualizarCategoriaSelecionada(pill.dataset.bpCatPick);
    });

    fileInput?.addEventListener("change", async () => {
      const f = fileInput.files && fileInput.files[0];
      if (!f) return;

      fraudBox?.classList.add("hidden");
      imovelBox?.classList.add("hidden");
      bloqueadoImovel = false;

      try {
        imagemOriginalObj = await carregarImagemArquivo(f);
        usarRecorteML = ehPrintDesktopML(imagemOriginalObj);
        atualizarImagemPreview();
        previewWrap?.classList.remove("hidden");

        // Executa OCR na coluna central ampliada (se desktop) ou na imagem inteira (se mobile)
        ocrRodando = true;
        if (btnSubmit) btnSubmit.disabled = true;
        if (ocrProgress) ocrProgress.textContent = "🔍 Lendo título e preço via OCR...";

        const canvasOcr = gerarCanvasParaOcr(imagemOriginalObj);
        const textoOcr = await executarOcrNoNavegador(canvasOcr, (pct) => {
          if (ocrProgress) ocrProgress.textContent = `🔍 Lendo print via OCR... ${pct}%`;
        });

        const dados = extrairDadosDoOcr(textoOcr);

        if (getField("titulo")) getField("titulo").value = dados.titulo || "";
        if (getField("preco_por")) getField("preco_por").value = dados.preco_por || "";
        if (getField("preco_de")) getField("preco_de").value = dados.preco_de || "";
        if (getField("desconto")) getField("desconto").value = dados.desconto || "";
        if (getField("descricao")) getField("descricao").value = dados.parcelamento || "";

        atualizarCategoriaSelecionada(dados.categoria);
        summaryBox?.classList.remove("hidden");

        bloqueadoImovel = Boolean(dados.ehImovel);
        imovelBox?.classList.toggle("hidden", !bloqueadoImovel);

        if (dados.alertasFraude.length > 0 && fraudBox && fraudList) {
          fraudList.textContent = dados.alertasFraude.join(" • ");
          fraudBox.classList.remove("hidden");
        }

        if (bloqueadoImovel) {
          if (ocrProgress) ocrProgress.textContent = "🏠 Imóvel detectado — bloqueado para vitrine de varejo.";
        } else if (!dados.titulo || !dados.preco_por) {
          if (ocrProgress) ocrProgress.textContent = "⚠️ OCR parcial — confira e complete abaixo.";
        } else {
          if (ocrProgress) ocrProgress.textContent = "✅ Lido via OCR! Confira os campos abaixo e confirme.";
        }
      } catch (err) {
        summaryBox?.classList.remove("hidden");
        atualizarCategoriaSelecionada("Ofertas Gerais");
        if (ocrProgress) ocrProgress.textContent = "⚠️ OCR indisponível — preencha abaixo.";
        mostrarStatus(err.message || "Não foi possível ler o print automaticamente.", "info");
      } finally {
        ocrRodando = false;
        if (btnSubmit) btnSubmit.disabled = false;
      }
    });

    btnSubmit?.addEventListener("click", async () => {
      if (ocrRodando) {
        mostrarStatus("⏳ Aguarde o OCR terminar a leitura do print...", "info");
        return;
      }

      const link = getField("link")?.value.trim() || "";
      const titulo = getField("titulo")?.value.trim() || "";
      const preco_por = getField("preco_por")?.value.trim() || "";
      const preco_de = getField("preco_de")?.value.trim() || "";
      const desconto = getField("desconto")?.value.trim() || "";
      const categoria = getField("categoria")?.value || "Ofertas Gerais";
      const descricao = getField("descricao")?.value.trim() || "";
      const antiFraudeOk = rootEl.querySelector("[data-bp-antifraud]")?.checked;

      if (bloqueadoImovel || detectarImovel(titulo, `${titulo} ${descricao}`)) {
        imovelBox?.classList.remove("hidden");
        mostrarStatus("🏠 Publicação bloqueada: imóveis (casa, lote, apartamento, terreno, CRECI) não entram na vitrine de varejo.", "erro");
        return;
      }
      if (!linkValido(link)) {
        mostrarStatus("❌ Cole um link afiliado válido (https://meli.la/..., link.amazon/... ou s.shopee.com.br/...).", "erro");
        return;
      }
      if (!imagemB64) {
        mostrarStatus("❌ Escolha o print/foto do anúncio para publicar.", "erro");
        return;
      }
      if (titulo.length < 3 || !preco_por) {
        summaryBox?.classList.remove("hidden");
        mostrarStatus("⚠️ Confira e preencha o título e o preço atual antes de confirmar.", "erro");
        return;
      }
      if (!antiFraudeOk) {
        mostrarStatus("🛡️ Marque o Checklist Anti-Fraude antes de confirmar a publicação.", "erro");
        return;
      }

      ultimaOferta = { link, titulo, preco_por, preco_de, desconto, categoria, descricao, imagem_b64: imagemB64 };
      posActions?.classList.remove("hidden");

      btnSubmit.disabled = true;
      btnSubmit.textContent = "⏳ Enviando para o GitHub Actions...";
      mostrarStatus("⏳ Disparando publicação segura no GitHub Actions...", "info");

      try {
        const resp = await fetch(ALLE_PUBLISH_WORKER_URL, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ pin: pinSessaoMemoria, oferta: ultimaOferta })
        });
        const data = await resp.json().catch(() => ({}));
        if (!resp.ok || !data.ok) {
          throw new Error(data.error || `Erro HTTP ${resp.status}`);
        }
        mostrarStatus("✅ Publicação enviada ao GitHub! Em ~1 minuto aparecerá no 1º card de 'Pra você'.", "ok");
        btnSubmit.textContent = "✅ Enviado ao GitHub!";
      } catch (err) {
        mostrarStatus(`❌ Falha ao publicar: ${err.message}`, "erro");
        btnSubmit.disabled = false;
        btnSubmit.textContent = "🚀 Confirmar Publicação";
      }
    });

    rootEl.querySelector("[data-bp-copy-copy]")?.addEventListener("click", (e) => {
      if (!ultimaOferta) return;
      copiarTexto(montarCopyRapida(ultimaOferta), e.currentTarget, "✅ Copy copiada!");
    });

    rootEl.querySelector("[data-bp-copy-json]")?.addEventListener("click", (e) => {
      if (!ultimaOferta) return;
      const semB64 = { ...ultimaOferta };
      delete semB64.imagem_b64;
      copiarTexto(JSON.stringify(semB64, null, 2), e.currentTarget, "✅ JSON copiado!");
    });
  }

  window.AlleBotPublicar = {
    ALLE_PUBLISH_WORKER_URL,
    setPinSessao,
    limparPinSessao,
    extrairDadosDoOcr,
    montarCardPublicacaoHtml,
    ligarEventosCardPublicacao
  };
})();
