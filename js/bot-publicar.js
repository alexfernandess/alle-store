/* ============================================================================
 * ALLE BOT PUBLICAR — PUBLICAÇÃO DIRETA POR PRINT (OCR) + LINK AFILIADO
 * Fluxo: Alle Bot -> "Publicar" -> Senha -> Link + Print -> OCR Automático -> Confirmar
 * • Lê Título, Preço Atual, Preço Antigo, % OFF, Parcelamento e Categoria via Tesseract.js
 * • Executa pré-auditoria Anti-Fraude no texto lido do print (anti-fraud-audit)
 * • Comprime a imagem no navegador (<= 38 KB) para 1 único commit atômico na GitHub Action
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
    "Casa & Cozinha",
    "Beleza",
    "Estudos & Ferramentas",
    "Esporte & Fitness",
    "Infantil",
    "Ofertas Gerais"
  ];

  // Mapa ordenado de palavras-chave por categoria (título tem prioridade sobre texto auxiliar)
  const MAPA_CATEGORIAS = [
    {
      categoria: "Beleza",
      regex: /\b(perfume|colonia|edp|edt|gloss|batom|blush|rimel|base facial|corretivo|shampoo|condicionador|mascara capilar|protetor solar|skincare|hidratante|serum|creme facial|blusa|calca|vestido|saia|sandalia|salto|bolsa|conjunto feminino|beleza|maquiagem|secador|chapinha|modelador|eudora|siage|franciny|fran|loreal|l'oreal|natura|boticario|azzaro|yara|asad)\b/i
    },
    {
      categoria: "Estudos & Ferramentas",
      regex: /\b(iphone|samsung|galaxy|xiaomi|poco|motorola|celular|smartphone|tablet|ipad|notebook|laptop|macbook|fone|headphone|earbuds|jbl|smartwatch|mouse|mousepad|deskpad|teclado|monitor|impressora|ssd|hd externo|carregador|fonte \d+w|cabo usb|power bank|pomodoro|timer|temporizador|escrivaninha|cadeira de escritorio|cadeira ergonomica|parafusadeira|furadeira|ferramenta|chave de fenda|ps5|playstation 5|dualsense|controle sem fio|livro|concurso|estudo|calculadora)\b/i
    },
    {
      categoria: "Esporte & Fitness",
      regex: /\b(whey|creatina|omega|suplemento|pre treino|halter|anilha|academia|termolar|cooler|caixa termica|camping|praia|pesca|bicicleta|bike|scooter|patinete|tenis|chuteira|chinelo|slide|bola de futebol|luva de boxe|saco de pancada|bermuda|dry fit|esporte|fitness|top academia|puma|mizuno|adidas|nike|olympikus)\b/i
    },
    {
      categoria: "Infantil",
      regex: /\b(drone|lego|brinquedo|infantil|pelucia|boneco|boneca|carrinho|miniatura|hot wheels|triciclo|gift card|xbox|nintendo|gta|console portatil|game stick|crianca|bebe|fralda|chupeta|mamadeira|escolar infantil)\b/i
    },
    {
      categoria: "Casa & Cozinha",
      regex: /\b(quadro decorativo|moldura|air fryer|airfryer|fritadeira|micro-ondas|microondas|grill|sanduicheira|liquidificador|cafeteira|panela|frigideira|pote hermetico|porta condimentos|queijeira|lixeira|ventilador|ar condicionado|smart tv|televisao|echo dot|alexa|camera seguranca|manta sofa|cobre leito|lencol|edredom|toalha|tapete|cortina|almofada|cozinha|sala|quarto|banheiro|decoracao|whiskas|racao|pet|gato|cachorro)\b/i
    }
  ];

  // Bloqueio específico de anúncios de imóveis (não entram na vitrine de varejo)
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
    // 1. Prioriza correspondência direta no título (evita ruído de rodapé do ML/Amazon)
    if (tNorm) {
      for (const regra of MAPA_CATEGORIAS) {
        if (regra.regex.test(tNorm)) return regra.categoria;
      }
    }
    // 2. Fallback nas primeiras linhas úteis do OCR (antes de "Produtos relacionados" / rodapé)
    const trechoPrincipal = String(textoOcr || "").split(/produtos relacionados|quem viu este produto/i)[0] || "";
    const cNorm = normalizarTexto(trechoPrincipal);
    for (const regra of MAPA_CATEGORIAS) {
      if (regra.regex.test(cNorm)) return regra.categoria;
    }
    return "Ofertas Gerais";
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

  async function executarOcrNoNavegador(file, onProgress) {
    const Tesseract = await carregarTesseractSobDemanda();
    const res = await Tesseract.recognize(file, "por", {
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

    // Filtra linhas promocionais que não são o preço real do produto (frete, cartão MP, cashback)
    const textoSemRuidoPreco = linhas
      .filter((l) => !/(frete gr[aá]tis acima|cart[aã]o mercado pago|cashback|meli\+|economize|cupom por seguir|em pedidos)/i.test(l))
      .join("\n");

    // 1. % OFF
    const matchOff = bruto.match(/(\d{1,2})\s*%\s*OFF/i);
    let desconto = matchOff ? `${matchOff[1]}% OFF` : "";

    // 2. Parcelamento
    const matchParc = textoSemRuidoPreco.match(/(\d{1,2}x\s*(?:de\s*)?R\$\s*[\d.,]+(?:\s*sem\s*juros)?)/i);
    const parcelamento = matchParc ? matchParc[1].replace(/\s+/g, " ").trim() : "";

    // 3. Preços (suporta "R$ 189,90", "R$ 1.780", e centavos separados por espaço "R$ 189 90")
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
        // Ignora se for exatamente o valor da parcela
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

    // 4. Título do produto (ignora ruídos comuns de ML / Amazon / Shopee)
    const ruidoTitulo = /^(novo|mais vendido|oferta|conferir mais|acesse a loja|ver meios|ver caracter|comprar agora|adicionar|chegar[aá]|retire|quantidade|vendido por|devolu|compra garantida|frete gr|assinando|meli\+|r\$|\d+\s*%|enviado pelo|armazenado|loja oficial|o que voc[eê]|escolha da amazon|hist[oó]rico|em estoque|marca:|cor:|tamanho|voltar|voc[eê] tamb[eé]m|produtos relacionados|ultimas?|aproveite)/i;

    // Tenta unir 1 ou 2 linhas consecutivas que formem o título completo no ML/Amazon
    let titulo = "";
    for (let i = 0; i < linhas.length; i++) {
      const l = linhas[i];
      if (l.length < 10 || l.length > 110) continue;
      if (ruidoTitulo.test(l)) continue;
      if (/^[\d.,\s★*•|()+-]+$/.test(l)) continue;
      if (/R\$/i.test(l)) continue;

      titulo = l;
      const prox = linhas[i + 1];
      if (
        prox &&
        prox.length >= 4 &&
        prox.length <= 75 &&
        !ruidoTitulo.test(prox) &&
        !/^[\d.,\s★*•|()+-]+$/.test(prox) &&
        !/R\$/i.test(prox) &&
        !/^\d\.\d\b/.test(prox) &&
        (titulo.length + prox.length) <= 125
      ) {
        titulo = `${titulo} ${prox}`;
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

  // Comprime imagem do celular/PC em JPEG <= ~38KB para caber no payload da GitHub Action
  function comprimirImagemParaPayload(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onerror = () => reject(new Error("Não foi possível ler a imagem."));
      reader.onload = () => {
        const img = new Image();
        img.onerror = () => reject(new Error("Formato de imagem inválido."));
        img.onload = () => {
          const maxLado = 480;
          let w = img.width;
          let h = img.height;
          if (w > maxLado || h > maxLado) {
            if (w >= h) {
              h = Math.round((h * maxLado) / w);
              w = maxLado;
            } else {
              w = Math.round((w * maxLado) / h);
              h = maxLado;
            }
          }
          const canvas = document.createElement("canvas");
          canvas.width = w;
          canvas.height = h;
          const ctx = canvas.getContext("2d");
          ctx.fillStyle = "#ffffff";
          ctx.fillRect(0, 0, w, h);
          ctx.drawImage(img, 0, 0, w, h);

          let qualidade = 0.72;
          let dataUrl = canvas.toDataURL("image/jpeg", qualidade);
          while (dataUrl.length > 39000 && qualidade > 0.35) {
            qualidade -= 0.1;
            dataUrl = canvas.toDataURL("image/jpeg", qualidade);
          }
          resolve(dataUrl);
        };
        img.src = reader.result;
      };
      reader.readAsDataURL(file);
    });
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
    const optsCat = CATEGORIAS.map((c) => `<option value="${esc(c)}">${esc(c)}</option>`).join("");

    return `
      <div id="${uid}" data-bot-publicar-root="true"
        class="bg-[#1E293B] border border-[#10B981]/50 p-3.5 rounded-2xl rounded-tl-sm shadow-md space-y-2.5 text-xs text-[#F8FAFC]">
        <div class="space-y-0.5">
          <p class="font-black text-[#EAB308] text-xs sm:text-sm">🚀 Publicação Expressa (Print + Link)</p>
          <p class="text-[11px] text-slate-300 leading-snug">Envie só o <strong>link</strong> e o <strong>print do anúncio</strong> — o OCR lê título, preço e % OFF automaticamente!</p>
        </div>

        <div class="space-y-2">
          <!-- 1. LINK AFILIADO -->
          <input type="url" data-bp-field="link" placeholder="1. Cole o link afiliado (https://meli.la/... ou link.amazon/...)"
            class="w-full px-3 py-2.5 rounded-xl bg-[#0F172A] border border-slate-700 text-xs text-white placeholder-slate-400 focus:outline-none focus:border-[#EAB308]" />

          <!-- 2. PRINT DO ANÚNCIO (DISPARA OCR AUTOMÁTICO) -->
          <div class="rounded-xl bg-[#0F172A] border border-dashed border-[#EAB308]/55 p-3 space-y-2">
            <label class="flex items-center justify-between gap-2 cursor-pointer">
              <span class="text-[11.5px] font-extrabold text-white">2. 📸 Print do anúncio</span>
              <span class="px-3 py-1.5 rounded-lg bg-[#EAB308] hover:bg-amber-400 text-[#0F172A] font-black text-[11px] transition">Escolher print</span>
              <input type="file" accept="image/*" data-bp-file class="hidden" />
            </label>
            <div data-bp-preview-wrap class="hidden flex items-center gap-2.5 pt-1">
              <img data-bp-preview src="" alt="Prévia" class="w-14 h-14 rounded-lg object-contain bg-white p-1 shrink-0" />
              <div class="min-w-0 space-y-0.5">
                <p data-bp-file-info class="text-[10.5px] text-emerald-300 font-bold leading-snug"></p>
                <p data-bp-ocr-progress class="text-[10.5px] text-[#EAB308] font-bold leading-snug"></p>
              </div>
            </div>
          </div>

          <!-- ALERTA ANTI-FRAUDE AUTOMÁTICO DO OCR -->
          <div data-bp-fraud-box class="hidden rounded-xl bg-red-500/15 border border-red-500/50 p-2.5 text-[11px] text-red-200 space-y-1">
            <p class="font-black text-red-300">🛑 Alerta Anti-Fraude detectado no print!</p>
            <p data-bp-fraud-list class="leading-snug"></p>
          </div>

          <!-- BLOQUEIO DE IMÓVEIS (NÃO ENTRA NA VITRINE DE VAREJO) -->
          <div data-bp-imovel-box class="hidden rounded-xl bg-amber-500/15 border border-amber-400/60 p-2.5 text-[11px] text-amber-100 space-y-1">
            <p class="font-black text-[#EAB308]">🏠 Anúncio de Imóvel detectado — publicação bloqueada no varejo!</p>
            <p class="leading-snug text-amber-200/90">Imóveis (casa, lote, apartamento, terreno, CRECI) não vão para a vitrine de produtos. Divulgue pela área de Serviços &amp; Indicações.</p>
          </div>

          <!-- RESUMO AUTOMÁTICO LIDO PELO OCR + CATEGORIA COM TROCA EM 1 CLIQUE -->
          <div data-bp-summary class="hidden rounded-xl bg-[#0F172A] border border-[#10B981]/40 p-2.5 space-y-2">
            <div class="flex items-center justify-between gap-2">
              <span class="text-[10px] font-black uppercase tracking-wider text-[#10B981]">✨ Lido automaticamente via OCR</span>
              <button type="button" data-bp-toggle-edit class="text-[10.5px] font-extrabold text-[#EAB308] hover:underline">✏️ Editar</button>
            </div>
            <p data-bp-sum-title class="font-bold text-white text-xs leading-snug line-clamp-2"></p>
            <p data-bp-sum-price class="font-black text-[#10B981] text-xs"></p>
            <div class="space-y-1 pt-0.5">
              <p data-bp-sum-cat class="text-[10px] font-bold text-slate-400">Categoria detectada (toque para trocar em 1 clique):</p>
              <div data-bp-cat-pills class="flex flex-wrap gap-1">
                ${CATEGORIAS.map((c) => `
                  <button type="button" data-bp-cat-pick="${esc(c)}"
                    class="text-[10px] font-extrabold px-2 py-1 rounded-lg border border-slate-700 bg-slate-900 text-slate-300 hover:border-[#EAB308] transition">
                    ${esc(c)}
                  </button>
                `).join("")}
              </div>
            </div>
          </div>

          <!-- CAMPOS EDITÁVEIS (RECOLHIDOS POR PADRÃO; ABREM SE PRECISAR AJUSTAR ALGO) -->
          <div data-bp-edit-wrap class="hidden space-y-2 pt-0.5">
            <input type="text" data-bp-field="titulo" placeholder="Título do produto"
              class="w-full px-3 py-2 rounded-xl bg-[#0F172A] border border-slate-700 text-xs text-white placeholder-slate-400 focus:outline-none focus:border-[#EAB308]" />

            <div class="grid grid-cols-2 gap-2">
              <input type="text" data-bp-field="preco_por" placeholder="Preço atual (ex.: R$ 199,90)"
                class="w-full px-3 py-2 rounded-xl bg-[#0F172A] border border-slate-700 text-xs text-white placeholder-slate-400 focus:outline-none focus:border-[#EAB308]" />
              <input type="text" data-bp-field="desconto" placeholder="% OFF (ex.: 35% OFF)"
                class="w-full px-3 py-2 rounded-xl bg-[#0F172A] border border-slate-700 text-xs text-white placeholder-slate-400 focus:outline-none focus:border-[#EAB308]" />
            </div>

            <div class="grid grid-cols-2 gap-2">
              <input type="text" data-bp-field="preco_de" placeholder="Preço antigo (opcional)"
                class="w-full px-3 py-2 rounded-xl bg-[#0F172A] border border-slate-700 text-xs text-white placeholder-slate-400 focus:outline-none focus:border-[#EAB308]" />
              <select data-bp-field="categoria"
                class="w-full px-3 py-2 rounded-xl bg-[#0F172A] border border-slate-700 text-xs text-white focus:outline-none focus:border-[#EAB308]">
                ${optsCat}
              </select>
            </div>

            <textarea rows="2" data-bp-field="descricao" placeholder="Descrição curta ou parcelamento (opcional)"
              class="w-full px-3 py-2 rounded-xl bg-[#0F172A] border border-slate-700 text-xs text-white placeholder-slate-400 focus:outline-none focus:border-[#EAB308] resize-none"></textarea>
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
    const fraudBox = rootEl.querySelector("[data-bp-fraud-box]");
    const fraudList = rootEl.querySelector("[data-bp-fraud-list]");
    const imovelBox = rootEl.querySelector("[data-bp-imovel-box]");
    const summaryBox = rootEl.querySelector("[data-bp-summary]");
    const sumTitle = rootEl.querySelector("[data-bp-sum-title]");
    const sumPrice = rootEl.querySelector("[data-bp-sum-price]");
    const sumCat = rootEl.querySelector("[data-bp-sum-cat]");
    const editWrap = rootEl.querySelector("[data-bp-edit-wrap]");
    const btnToggleEdit = rootEl.querySelector("[data-bp-toggle-edit]");

    const getField = (name) => rootEl.querySelector(`[data-bp-field="${name}"]`);

    const destacarPillCategoria = (catAtiva) => {
      rootEl.querySelectorAll("[data-bp-cat-pick]").forEach((btn) => {
        const ativo = btn.dataset.bpCatPick === catAtiva;
        btn.className = ativo
          ? "text-[10px] font-black px-2 py-1 rounded-lg border border-[#EAB308] bg-[#EAB308] text-[#0F172A] shadow-sm transition"
          : "text-[10px] font-bold px-2 py-1 rounded-lg border border-slate-700 bg-slate-900 text-slate-300 hover:border-[#EAB308] transition";
      });
    };

    const atualizarResumoVisual = () => {
      const titulo = getField("titulo")?.value.trim() || "(Título não identificado — toque em ✏️ Editar)";
      const precoPor = getField("preco_por")?.value.trim() || "Preço não identificado";
      const precoDe = getField("preco_de")?.value.trim() || "";
      const desconto = getField("desconto")?.value.trim() || "";
      const categoria = getField("categoria")?.value || "Ofertas Gerais";

      if (sumTitle) sumTitle.textContent = titulo;
      if (sumPrice) {
        sumPrice.textContent = [
          precoDe ? `De ${precoDe}` : "",
          precoPor,
          desconto ? `(${desconto})` : ""
        ].filter(Boolean).join(" • ");
      }
      if (sumCat) sumCat.textContent = `Categoria: ${categoria} (toque para trocar em 1 clique):`;
      destacarPillCategoria(categoria);
      summaryBox?.classList.remove("hidden");
    };

    rootEl.addEventListener("click", (e) => {
      const pill = e.target.closest("[data-bp-cat-pick]");
      if (!pill) return;
      const novaCat = pill.dataset.bpCatPick;
      const sel = getField("categoria");
      if (sel && novaCat) sel.value = novaCat;
      atualizarResumoVisual();
    });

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

    btnToggleEdit?.addEventListener("click", () => {
      const escondido = editWrap?.classList.toggle("hidden");
      if (btnToggleEdit) btnToggleEdit.textContent = escondido ? "✏️ Editar" : "▲ Ocultar edição";
    });

    rootEl.addEventListener("input", (e) => {
      if (e.target.matches("[data-bp-field]") && !summaryBox?.classList.contains("hidden")) {
        atualizarResumoVisual();
      }
    });

    fileInput?.addEventListener("change", async () => {
      const f = fileInput.files && fileInput.files[0];
      if (!f) return;

      fraudBox?.classList.add("hidden");
      imovelBox?.classList.add("hidden");
      bloqueadoImovel = false;
      try {
        // 1. Comprime imagem para o commit do GitHub
        imagemB64 = await comprimirImagemParaPayload(f);
        if (previewImg) previewImg.src = imagemB64;
        if (fileInfo) fileInfo.textContent = `Imagem pronta (${Math.round(imagemB64.length / 1024)} KB)`;
        previewWrap?.classList.remove("hidden");

        // 2. Executa OCR automático na foto original em alta resolução
        ocrRodando = true;
        if (btnSubmit) btnSubmit.disabled = true;
        if (ocrProgress) ocrProgress.textContent = "🔍 Lendo título e preço via OCR...";

        const textoOcr = await executarOcrNoNavegador(f, (pct) => {
          if (ocrProgress) ocrProgress.textContent = `🔍 Lendo print via OCR... ${pct}%`;
        });

        const dados = extrairDadosDoOcr(textoOcr);

        if (getField("titulo") && dados.titulo) getField("titulo").value = dados.titulo;
        if (getField("preco_por") && dados.preco_por) getField("preco_por").value = dados.preco_por;
        if (getField("preco_de") && dados.preco_de) getField("preco_de").value = dados.preco_de;
        if (getField("desconto") && dados.desconto) getField("desconto").value = dados.desconto;
        if (getField("categoria") && dados.categoria) getField("categoria").value = dados.categoria;
        if (getField("descricao") && dados.parcelamento) getField("descricao").value = dados.parcelamento;

        atualizarResumoVisual();

        bloqueadoImovel = Boolean(dados.ehImovel);
        imovelBox?.classList.toggle("hidden", !bloqueadoImovel);

        if (dados.alertasFraude.length > 0 && fraudBox && fraudList) {
          fraudList.textContent = dados.alertasFraude.join(" • ");
          fraudBox.classList.remove("hidden");
        }

        // Se o OCR não conseguiu extrair título ou preço, abre a área de edição automaticamente
        if (bloqueadoImovel) {
          if (ocrProgress) ocrProgress.textContent = "🏠 Imóvel detectado — bloqueado para vitrine de varejo.";
        } else if (!dados.titulo || !dados.preco_por) {
          editWrap?.classList.remove("hidden");
          if (btnToggleEdit) btnToggleEdit.textContent = "▲ Ocultar edição";
          if (ocrProgress) ocrProgress.textContent = "⚠️ OCR parcial — complete o que faltou abaixo.";
        } else {
          if (ocrProgress) ocrProgress.textContent = "✅ Dados extraídos! Confira a categoria e confirme.";
        }
      } catch (err) {
        editWrap?.classList.remove("hidden");
        if (ocrProgress) ocrProgress.textContent = "⚠️ OCR indisponível — preencha manualmente abaixo.";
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
        mostrarStatus("❌ Escolha o print/foto do anúncio para extrair os dados e publicar.", "erro");
        return;
      }
      if (titulo.length < 3 || !preco_por) {
        editWrap?.classList.remove("hidden");
        if (btnToggleEdit) btnToggleEdit.textContent = "▲ Ocultar edição";
        mostrarStatus("⚠️ O OCR não conseguiu ler título ou preço completos — ajuste nos campos abertos acima e confirme.", "erro");
        return;
      }
      if (!antiFraudeOk) {
        mostrarStatus("🛡️ Marque o Checklist Anti-Fraude antes de confirmar a publicação.", "erro");
        return;
      }

      ultimaOferta = { link, titulo, preco_por, preco_de, desconto, categoria, descricao, imagem_b64: imagemB64 };
      posActions?.classList.remove("hidden");

      if (!ALLE_PUBLISH_WORKER_URL) {
        mostrarStatus("⚠️ Worker não configurado em js/bot-publicar.js. Copy e JSON prontos abaixo!", "info");
        return;
      }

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
