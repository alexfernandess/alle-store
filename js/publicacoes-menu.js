/* ============================================================================
 * MÓDULO DE ABAS SPA — PAINEL DE PUBLICAÇÕES ALLESTORE
 * Abas: + Novo Produto | Parceiros & Imóveis | Favoritos / Alle Bot | Tutorial
 * Zero dependências externas • Tema Claro/Escuro • Padrão Ultra-Clean
 * ============================================================================ */

(function () {
  const WISHLIST_STORAGE_KEY = "alle_store_wishlist_v1";
  const FALLBACK_IMAGEM = "assets/geral/alle-store-produtos.png";

  const TEMPLATE_IMOVEIS_JSON = [
    {
      id: "imovel-exemplo-aguas-claras",
      titulo: "Apartamento 3 Quartos c/ Suíte • Águas Claras, DF",
      tipo: "Apartamento",
      finalidade: "Venda",
      localizacao: "Águas Claras, Brasília - DF",
      metragem: "86 m² • 2 vagas",
      valor: "R$ 680.000",
      parceiro: "Parceiro Verificado AlleStore",
      descricao: "Imóvel pronto para morar, andar alto, lazer completo e documentação regularizada.",
      image_url: "assets/geral/alle-store-produtos.png",
      link: "https://alletechstore.com.br/"
    }
  ];

  const PARCEIROS_SOBRIOS = [
    {
      id: "evogard",
      nome: "Evogard Proteção Veicular",
      categoria: "Proteção Auto • DF e Entorno",
      resumo: "Cotação personalizada por veículo com atendimento consultivo e benefício para indicados AlleStore (Cupom: ALLESTORE).",
      link: "https://alletechstore.com.br/#hub-parceiros",
      copy: "*Evogard • Proteção Veicular (DF e Entorno)*\n\nCotação personalizada pro seu veículo • Cupom: *ALLESTORE*\n\n*Indicação verificada AlleStore* 👇🏼\n🔗 https://alletechstore.com.br/#hub-parceiros"
    },
    {
      id: "capital-das-chaves",
      nome: "Capital das Chaves",
      categoria: "Chaveiro Residencial & Automotivo • DF",
      resumo: "Cópias residenciais, portões e chaves automotivas com atendimento de confiança em Brasília e entorno.",
      link: "https://alletechstore.com.br/#hub-parceiros",
      copy: "*Capital das Chaves • Brasília, DF e Entorno*\n\nChaves residenciais, portões e automotivas com atendimento de confiança.\n\n*Indicação verificada AlleStore* 👇🏼\n🔗 https://alletechstore.com.br/#hub-parceiros"
    },
    {
      id: "mh-infostore",
      nome: "MH InfoStore (Edgar)",
      categoria: "Assistência Técnica & Serviços Digitais • Taguatinga, DF",
      resumo: "Manutenção e formatação de notebooks, impressões via WhatsApp, certidões e documentos.",
      link: "https://alletechstore.com.br/#hub-parceiros",
      copy: "*MH InfoStore • Assistência Técnica & Serviços Digitais (DF)*\n\nNotebooks, formatação, impressões via WhatsApp e documentos • Cupom: *ALLESTORE*\n\n*Indicação verificada AlleStore* 👇🏼\n🔗 https://alletechstore.com.br/#hub-parceiros"
    },
    {
      id: "kelvis-lima",
      nome: "Kelvis Lima — Consultoria Fitness & Nutrição",
      categoria: "Saúde & Performance • Online (Brasil e Exterior)",
      resumo: "Acompanhamento personalizado com pós-graduado em Nutrição e Educação Física (Cupom: ALLESTORE).",
      link: "https://alletechstore.com.br/#hub-parceiros",
      copy: "*Kelvis Lima • Consultoria Fitness & Nutrição Online*\n\nAcompanhamento personalizado • Cupom: *ALLESTORE*\n\n*Indicação verificada AlleStore* 👇🏼\n🔗 https://alletechstore.com.br/#hub-parceiros"
    }
  ];

  let imoveisCarregados = null; // null = ainda não buscou, [] = vazio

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

  function parseNumeroPreco(str) {
    const limpo = String(str || "").replace(/[^\d.,]/g, "").trim();
    if (!limpo) return 0;
    const normalizado = limpo.includes(",")
      ? limpo.replace(/\./g, "").replace(",", ".")
      : limpo;
    const n = parseFloat(normalizado);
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

  function rotuloLoja(loja) {
    if (loja === "shopee") return "Achei na Shopee";
    if (loja === "amazon") return "Achei na Amazon";
    if (loja === "magalu") return "Achei na Magalu";
    return "Achei no Mercado Livre";
  }

  function montarObjetoProdutoFormulario() {
    const titulo = (document.getElementById("npTitulo")?.value || "").trim() || "Nome do Produto";
    const categoria = document.getElementById("npCategoria")?.value || "Conforto & Lar";
    const loja = document.getElementById("npLoja")?.value || "ml";
    const precoDeRaw = (document.getElementById("npPrecoDe")?.value || "").trim();
    const precoPixRaw = (document.getElementById("npPrecoPix")?.value || "").trim() || "99,90";
    const parcelamento = (document.getElementById("npParcelamento")?.value || "").trim();
    const descontoRaw = (document.getElementById("npDesconto")?.value || "").trim();
    const link = (document.getElementById("npLink")?.value || "").trim() || "https://meli.la/seu-link";
    const imageUrlRaw = (document.getElementById("npImageUrl")?.value || "").trim();

    const precoNum = parseNumeroPreco(precoPixRaw);
    const precoDeFmt = precoDeRaw ? formatarMoedaBr(precoDeRaw) : "";
    const precoPorFmt = formatarMoedaBr(precoPixRaw);
    const descFmt = descontoRaw ? (descontoRaw.includes("%") ? descontoRaw.toUpperCase() : `${descontoRaw}% OFF`) : "";
    const imgFinal = imageUrlRaw || FALLBACK_IMAGEM;

    const badgePartes = [];
    if (descFmt) badgePartes.push(descFmt);
    badgePartes.push("OFERTA VERIFICADA");
    const badge = badgePartes.join(" • ");

    const alertaPartes = [];
    if (precoDeFmt) alertaPartes.push(`De ${precoDeFmt} por ${precoPorFmt}`);
    else alertaPartes.push(precoPorFmt);
    if (descFmt) alertaPartes.push(descFmt);
    if (parcelamento) alertaPartes.push(parcelamento);

    const kws = Array.from(new Set(
      slugify(titulo).split("-").filter((w) => w.length >= 3)
        .concat(categoria.toLowerCase().split(/\s+/).filter((w) => w.length >= 3))
        .concat(precoNum > 0 && precoNum <= 100 ? ["ate 100"] : [])
    ));

    const produtoJson = {
      id: slugify(titulo),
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
      imagem: imgFinal,
      imagem_card: imgFinal,
      alerta: alertaPartes.join(" • "),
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
    const copyStatus = [
      `*${titulo}*`,
      linhaPreco,
      `🛒 ${link}`
    ].join("\n");

    return { produtoJson, copyGrupos, copyStatus, imgFinal };
  }

  function atualizarPreviaNovoProduto() {
    const previewCard = document.getElementById("npPreviewCard");
    const preGrupos = document.getElementById("npCopyGrupos");
    const preStatus = document.getElementById("npCopyStatus");
    const preJson = document.getElementById("npJsonPreview");
    if (!previewCard) return;

    const { produtoJson, copyGrupos, copyStatus, imgFinal } = montarObjetoProdutoFormulario();

    previewCard.innerHTML = `
      <div class="np-preview-img-wrap">
        <img src="${esc(imgFinal)}" alt="${esc(produtoJson.titulo)}" onerror="this.onerror=null;this.src='${FALLBACK_IMAGEM}';" />
      </div>
      <div class="offer-meta">
        <div class="badges">
          <span class="badge" style="background:#10b981;color:#052e16;">${esc(produtoJson.badge)}</span>
          <span class="badge">${esc(produtoJson.categoria)}</span>
        </div>
        <h3 class="offer-title" style="font-size:17px;">${esc(produtoJson.titulo)}</h3>
        <div class="offer-price">
          ${produtoJson.preco_de ? `<span class="price-old">De ${esc(produtoJson.preco_de)}</span>` : ""}
          <span class="price-now">${esc(produtoJson.preco_por)}</span>
        </div>
        <p class="offer-why">${esc(produtoJson.parcelamento)}</p>
        <a class="offer-link" href="${esc(produtoJson.link)}" target="_blank" rel="noopener noreferrer">🔗 ${esc(produtoJson.link)} ↗</a>
      </div>
    `;

    if (preGrupos) preGrupos.textContent = copyGrupos;
    if (preStatus) preStatus.textContent = copyStatus;
    if (preJson) preJson.textContent = JSON.stringify(produtoJson, null, 2);
  }

  async function baixarProdutosJsonAtualizado(ctx) {
    const { produtoJson } = montarObjetoProdutoFormulario();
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

    // Evita duplicidade pelo id ou link e insere o novo produto no topo
    const semDuplicado = listaAtual.filter(
      (p) => p && p.id !== produtoJson.id && (!produtoJson.link || p.link !== produtoJson.link)
    );
    const atualizado = [produtoJson, ...semDuplicado];

    const blob = new Blob([JSON.stringify(atualizado, null, 2) + "\n"], { type: "application/json;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "produtos.json";
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    ctx?.showToast?.(`⬇️ produtos.json atualizado baixado (${atualizado.length} produtos)!`);
  }

  function inicializarAbaNovoProduto(ctx) {
    const container = document.getElementById("tabNovoProduto");
    if (!container || container.dataset.inited === "true") return;
    container.dataset.inited = "true";

    container.innerHTML = `
      <section class="glass bento-panel">
        <div class="bento-head">
          <div>
            <span class="badge" style="background:#eab308;color:#0f172a;">➕ CADASTRO RÁPIDO</span>
            <h2 class="offer-title" style="margin-top:6px;">Cadastrar Nova Oferta (Padrão AlleStore)</h2>
            <p class="offer-why">Preencha os campos para visualizar o card, copiar as copies Ultra-Clean e gerar o JSON pronto para o <code>produtos.json</code>.</p>
          </div>
          <button type="button" class="btn btn-wa" id="btnNpIrFotoBot">📸 Enviar Print da Galeria (Alle Bot)</button>
        </div>

        <div class="np-grid">
          <form id="formNovoProduto" class="np-form" autocomplete="off">
            <label class="np-field np-full">
              <span>Título do produto *</span>
              <input id="npTitulo" type="text" placeholder="Ex.: Smart TV Philco 60&quot; 4K UHD Roku" required />
            </label>

            <label class="np-field">
              <span>Categoria</span>
              <select id="npCategoria">
                <option value="Conforto & Lar">Conforto &amp; Lar</option>
                <option value="Autocuidado & Estilo">Autocuidado &amp; Estilo</option>
                <option value="Setup & Estudos">Setup &amp; Estudos</option>
                <option value="Rotina & Movimento">Rotina &amp; Movimento</option>
                <option value="Kids & Férias">Kids &amp; Férias</option>
              </select>
            </label>

            <label class="np-field">
              <span>Loja / Marketplace</span>
              <select id="npLoja">
                <option value="ml">Mercado Livre</option>
                <option value="shopee">Shopee</option>
                <option value="amazon">Amazon</option>
                <option value="magalu">Magalu</option>
              </select>
            </label>

            <label class="np-field">
              <span>Preço Pix / Atual *</span>
              <input id="npPrecoPix" type="text" placeholder="Ex.: 2.627,99" required />
            </label>

            <label class="np-field">
              <span>Preço Antigo (De)</span>
              <input id="npPrecoDe" type="text" placeholder="Ex.: 4.999,00 (opcional)" />
            </label>

            <label class="np-field">
              <span>% OFF</span>
              <input id="npDesconto" type="text" placeholder="Ex.: 47% OFF" />
            </label>

            <label class="np-field">
              <span>Parcelamento / Entrega</span>
              <input id="npParcelamento" type="text" placeholder="Ex.: 10x de R$ 292 s/ juros • Frete Grátis FULL" />
            </label>

            <label class="np-field np-full">
              <span>Link de afiliado *</span>
              <input id="npLink" type="url" placeholder="https://meli.la/..." required />
            </label>

            <label class="np-field np-full">
              <span>image_url (caminho relativo ou URL)</span>
              <input id="npImageUrl" type="text" placeholder="assets/publicacoes/nome-da-arte.jpg" />
              <small class="offer-why">Salve novas artes 4:5 em <code>assets/publicacoes/</code>. Se ficar vazio, usa a miniatura padrão do portal.</small>
            </label>

            <div class="np-actions np-full">
              <button type="button" class="btn btn-copy" id="btnNpCopiarJson">📋 Copiar JSON</button>
              <button type="button" class="btn btn-wa" id="btnNpBaixarProdutos">⬇️ Baixar produtos.json atualizado</button>
              <button type="reset" class="btn" id="btnNpLimpar">↺ Limpar campos</button>
            </div>
          </form>

          <div class="np-preview-col">
            <div class="np-subcard">
              <div class="channel-head">
                <span class="channel-title">👁️ Prévia do Card</span>
              </div>
              <div id="npPreviewCard" class="np-preview-card"></div>
            </div>

            <div class="np-subcard">
              <div class="channel-head">
                <span class="channel-title">💬 Copy Ultra-Clean (Grupos)</span>
                <button type="button" class="btn btn-sm btn-copy" id="btnNpCopyGrupos">📋 Copiar</button>
              </div>
              <pre id="npCopyGrupos" class="msg-pre"></pre>
            </div>

            <div class="np-subcard">
              <div class="channel-head">
                <span class="channel-title">📱 Copy Ultra-Clean (Status)</span>
                <button type="button" class="btn btn-sm btn-copy" id="btnNpCopyStatus">📋 Copiar</button>
              </div>
              <pre id="npCopyStatus" class="msg-pre"></pre>
            </div>

            <details class="np-subcard">
              <summary class="channel-title" style="cursor:pointer;">🧩 Ver objeto JSON gerado</summary>
              <pre id="npJsonPreview" class="msg-pre" style="margin-top:10px;font-size:11.5px;max-height:240px;overflow:auto;"></pre>
            </details>
          </div>
        </div>
      </section>
    `;

    const form = document.getElementById("formNovoProduto");
    form?.addEventListener("input", atualizarPreviaNovoProduto);
    form?.addEventListener("change", atualizarPreviaNovoProduto);
    form?.addEventListener("reset", () => setTimeout(atualizarPreviaNovoProduto, 20));

    document.getElementById("btnNpCopiarJson")?.addEventListener("click", () => {
      const { produtoJson } = montarObjetoProdutoFormulario();
      ctx?.copiarTexto?.(JSON.stringify(produtoJson, null, 2));
      ctx?.showToast?.("✅ JSON do produto copiado!");
    });

    document.getElementById("btnNpBaixarProdutos")?.addEventListener("click", () => {
      baixarProdutosJsonAtualizado(ctx);
    });

    document.getElementById("btnNpCopyGrupos")?.addEventListener("click", () => {
      const { copyGrupos } = montarObjetoProdutoFormulario();
      ctx?.copiarTexto?.(copyGrupos);
    });

    document.getElementById("btnNpCopyStatus")?.addEventListener("click", () => {
      const { copyStatus } = montarObjetoProdutoFormulario();
      ctx?.copiarTexto?.(copyStatus);
    });

    document.getElementById("btnNpIrFotoBot")?.addEventListener("click", () => {
      ctx?.trocarAba?.("favoritos");
    });

    atualizarPreviaNovoProduto();
  }

  async function renderizarAbaParceirosImoveis(ctx) {
    const container = document.getElementById("tabParceirosImoveis");
    if (!container) return;

    if (imoveisCarregados === null) {
      container.innerHTML = `<section class="glass bento-panel"><p class="offer-why">Carregando carteira de imóveis e parceiros verificados...</p></section>`;
      try {
        const resp = await fetch(`data/imoveis.json?v=${Date.now()}`, { cache: "no-store" });
        if (resp.ok) {
          const data = await resp.json();
          imoveisCarregados = Array.isArray(data) ? data : [];
        } else {
          imoveisCarregados = [];
        }
      } catch (_) {
        imoveisCarregados = [];
      }
    }

    const imoveisHtml = imoveisCarregados.length
      ? `<div class="sober-grid">${imoveisCarregados.map((im) => {
          const img = im.image_url || im.imagem || FALLBACK_IMAGEM;
          const copyImovel = im.copy || [
            `*${im.titulo || "Imóvel Verificado"}*`,
            im.localizacao ? `📍 ${im.localizacao}${im.metragem ? ` • ${im.metragem}` : ""}` : "",
            im.valor ? `Valor: *${im.valor}*` : "",
            "",
            `*Atendimento consultivo AlleStore* 👇🏼`,
            `🔗 ${im.link || "https://alletechstore.com.br/"}`
          ].filter(Boolean).join("\n");
          return `
            <article class="sober-card">
              <div class="sober-thumb">
                <img src="${esc(img)}" alt="${esc(im.titulo || "Imóvel")}" onerror="this.onerror=null;this.src='${FALLBACK_IMAGEM}';" data-zoom-img="${esc(img)}" data-zoom-title="${esc(im.titulo || "Imóvel")}" />
              </div>
              <div class="sober-body">
                <div class="badges">
                  <span class="sober-pill">${esc(im.finalidade || "Imóvel Verificado")}</span>
                  ${im.tipo ? `<span class="sober-pill">${esc(im.tipo)}</span>` : ""}
                </div>
                <h3 class="sober-title">${esc(im.titulo || "Imóvel sem título")}</h3>
                ${im.localizacao ? `<p class="offer-why">📍 ${esc(im.localizacao)}${im.metragem ? ` • ${esc(im.metragem)}` : ""}</p>` : ""}
                ${im.valor ? `<p class="sober-price">${esc(im.valor)}</p>` : ""}
                ${im.descricao ? `<p class="offer-why">${esc(im.descricao)}</p>` : ""}
                <div class="card-actions" style="margin-top:8px;">
                  <button type="button" class="btn" data-sober-copy="${encodeURIComponent(copyImovel)}">📋 Copiar Apresentação</button>
                  <button type="button" class="btn" data-copy-img="${esc(img)}" data-img-name="${esc(slugify(im.titulo || "imovel"))}.jpg">🖼️ Copiar Imagem</button>
                </div>
              </div>
            </article>
          `;
        }).join("")}</div>`
      : `
        <div class="sober-empty">
          <div style="font-size:28px;">🏛️</div>
          <h3 class="sober-title">Nenhum imóvel cadastrado em <code>data/imoveis.json</code> ainda</h3>
          <p class="offer-why" style="max-width:560px;">
            Esta área é separada do varejo e usa comunicação sóbria (sem gatilhos de liquidação).
            Assim que o arquivo <code>data/imoveis.json</code> for criado com os imóveis dos parceiros, os cards aparecerão automaticamente aqui.
          </p>
          <button type="button" class="btn" id="btnCopiarTemplateImovel">📋 Copiar modelo de data/imoveis.json</button>
        </div>
      `;

    const parceirosHtml = PARCEIROS_SOBRIOS.map((p) => `
      <article class="sober-card">
        <div class="sober-body">
          <span class="sober-pill">${esc(p.categoria)}</span>
          <h3 class="sober-title">${esc(p.nome)}</h3>
          <p class="offer-why">${esc(p.resumo)}</p>
          <div class="card-actions" style="margin-top:10px;">
            <button type="button" class="btn" data-sober-copy="${encodeURIComponent(p.copy)}">📋 Copiar Indicação</button>
            <a class="btn" href="${esc(p.link)}" target="_blank" rel="noopener noreferrer">↗ Ver no Portal</a>
          </div>
        </div>
      </article>
    `).join("");

    container.innerHTML = `
      <section class="glass bento-panel sober-panel">
        <div class="bento-head">
          <div>
            <span class="sober-pill">ATENDIMENTO CONSULTIVO • SEM LIQUIDAÇÃO</span>
            <h2 class="offer-title" style="margin-top:6px;">🏢 Imóveis Verificados</h2>
            <p class="offer-why">Carteira isolada do varejo — comunicação sóbria, transparente e focada em confiança.</p>
          </div>
        </div>
        ${imoveisHtml}
      </section>

      <section class="glass bento-panel sober-panel">
        <div class="bento-head">
          <div>
            <span class="sober-pill">REDE DE CONFIANÇA • DF E ONLINE</span>
            <h2 class="offer-title" style="margin-top:6px;">🤝 Parceiros &amp; Serviços Verificados</h2>
            <p class="offer-why">Indicações prontas para compartilhar com privacidade preservada (sem telefones expostos).</p>
          </div>
        </div>
        <div class="sober-grid">${parceirosHtml}</div>
      </section>
    `;

    document.getElementById("btnCopiarTemplateImovel")?.addEventListener("click", () => {
      ctx?.copiarTexto?.(JSON.stringify(TEMPLATE_IMOVEIS_JSON, null, 2));
      ctx?.showToast?.("✅ Modelo de data/imoveis.json copiado!");
    });
  }

  function lerWishlistPortal() {
    try {
      const salvo = JSON.parse(localStorage.getItem(WISHLIST_STORAGE_KEY) || "null");
      if (salvo && Array.isArray(salvo.itens)) return salvo;
    } catch (_) {}
    return { tipo: "desejos", nome: "", itens: [] };
  }

  function renderizarAbaFavoritosBot(ctx) {
    const container = document.getElementById("tabFavoritosBot");
    if (!container) return;

    const roteiro = ctx?.getRoteiro?.() || [];
    const favoritosMap = ctx?.getFavoritos?.() || {};
    const favPainel = roteiro.filter((it) => favoritosMap[it.id]);

    const wishlist = lerWishlistPortal();
    const catalogo = ctx?.getCatalogoProdutos?.() || [];
    const mapaCat = {};
    catalogo.forEach((p) => { if (p && p.id) mapaCat[p.id] = p; });
    const itensWishlist = (wishlist.itens || []).map((id) => mapaCat[id]).filter(Boolean);

    const favPainelHtml = favPainel.length
      ? `<div class="sober-grid">${favPainel.map((it) => {
          const img = ctx?.resolverImagemItem?.(it) || FALLBACK_IMAGEM;
          const copy = it.tipo === "intermediaria" ? it.versaoGrupos : it.copyGrupos;
          return `
            <article class="sober-card">
              <div class="sober-thumb">
                <img src="${esc(img)}" alt="${esc(it.titulo || it.tema)}" onerror="this.onerror=null;this.src='${FALLBACK_IMAGEM}';" />
              </div>
              <div class="sober-body">
                <div class="badges">
                  <span class="badge step">🕒 ${esc(it.horario)}</span>
                  <span class="badge" style="background:#eab308;color:#0f172a;">⭐ Favorito</span>
                </div>
                <h3 class="sober-title">${esc(it.titulo || it.tema)}</h3>
                ${it.precoPor ? `<p class="sober-price">${esc(it.precoPor)}</p>` : ""}
                <div class="card-actions" style="margin-top:8px;">
                  <button type="button" class="btn btn-copy" data-sober-copy="${encodeURIComponent(copy || "")}">📋 Copiar Copy</button>
                  <button type="button" class="btn" data-ir-card="${esc(it.id)}">🔎 Ver na Fila</button>
                  <button type="button" class="btn" data-toggle-fav="${esc(it.id)}">✕ Remover</button>
                </div>
              </div>
            </article>
          `;
        }).join("")}</div>`
      : `<p class="offer-why">Você ainda não favoritou nenhum card na <strong>Fila do Dia</strong>. Clique em <strong>☆ Favoritar</strong> em qualquer oferta para fixá-la aqui.</p>`;

    const wishlistHtml = itensWishlist.length
      ? `<div class="sober-grid">${itensWishlist.map((p) => `
          <article class="sober-card">
            <div class="sober-thumb">
              <img src="${esc(p.imagem_card || p.imagem || FALLBACK_IMAGEM)}" alt="${esc(p.titulo)}" onerror="this.onerror=null;this.src='${FALLBACK_IMAGEM}';" />
            </div>
            <div class="sober-body">
              <span class="sober-pill">${esc(p.categoria || "Portal")}</span>
              <h3 class="sober-title">${esc(p.titulo)}</h3>
              <p class="sober-price">${esc(p.preco_por || "")}</p>
              <div class="card-actions" style="margin-top:8px;">
                <a class="btn btn-wa" href="${esc(p.link)}" target="_blank" rel="noopener noreferrer">🛒 Abrir Oferta</a>
              </div>
            </div>
          </article>
        `).join("")}</div>`
      : `<p class="offer-why">Nenhum item salvo na <strong>Minha Lista</strong> do portal principal ainda. Você pode montar listas direto em <a href="index.html" class="offer-link" style="text-decoration:underline;">alletechstore.com.br</a>.</p>`;

    container.innerHTML = `
      <div id="alleBotUploadHost"></div>

      <section class="glass bento-panel">
        <div class="bento-head">
          <div>
            <span class="badge" style="background:#eab308;color:#0f172a;">⭐ FAVORITOS DO PAINEL (${favPainel.length})</span>
            <h2 class="offer-title" style="margin-top:6px;">Ofertas Favoritadas para Disparo Rápido</h2>
          </div>
        </div>
        ${favPainelHtml}
      </section>

      <section class="glass bento-panel">
        <div class="bento-head">
          <div>
            <span class="badge" style="background:#10b981;color:#052e16;">🎁 LISTA DO PORTAL (${itensWishlist.length})</span>
            <h2 class="offer-title" style="margin-top:6px;">Itens Salvos em "Minha Lista"</h2>
          </div>
          <a href="index.html" class="btn">↗ Abrir Portal</a>
        </div>
        ${wishlistHtml}
      </section>

      <section class="glass bento-panel">
        <div class="bento-head">
          <div>
            <span class="badge step">🤖 ALLE BOT &amp; ATALHOS GRAN</span>
            <h2 class="offer-title" style="margin-top:6px;">Recursos Rápidos do Alle Bot</h2>
            <p class="offer-why">Acesso direto ao cupom oficial, Assinatura Ilimitada e Tutorial com Assistente Virtual.</p>
          </div>
        </div>
        <div class="card-actions">
          <button type="button" class="btn btn-copy" data-sober-copy="${encodeURIComponent("alexfernandess")}">🎟️ Copiar Cupom: alexfernandess</button>
          <a class="btn btn-wa" href="https://mais.app/fUzlTV" target="_blank" rel="noopener noreferrer">🎓 Gran Ilimitada 11</a>
          <button type="button" class="btn" id="btnFavAbrirTutorial">🤖 Abrir Tutorial &amp; Voz</button>
          <a class="btn" href="index.html">🌐 Abrir Portal c/ Alle Bot</a>
        </div>
      </section>
    `;

    document.getElementById("btnFavAbrirTutorial")?.addEventListener("click", () => {
      ctx?.trocarAba?.("tutorial");
    });

    window.AlleBotUpload?.montarWidgetAlleBotUpload?.("alleBotUploadHost", ctx);
  }

  function renderizarAbaTutorial() {
    const container = document.getElementById("tabTutorial");
    if (!container || container.dataset.inited === "true") return;
    container.dataset.inited = "true";

    const guiaHtml = window.AlleGuiaPublicacao
      ? window.AlleGuiaPublicacao.montarHtmlGuia({ modo: "pagina" })
      : `<p class="offer-why">Carregue o arquivo <code>js/guia-publicacao.js</code> para visualizar o tutorial interativo.</p>`;

    container.innerHTML = `
      <section class="glass bento-panel">
        <div class="bento-head">
          <div>
            <span class="badge" style="background:#eab308;color:#0f172a;">🤖 TUTORIAL INTERATIVO + VOZ</span>
            <h2 class="offer-title" style="margin-top:6px;">Guia de Publicação &amp; Assistente Virtual</h2>
            <p class="offer-why">Passo a passo atualizado com o novo menu (Fila do Dia, + Novo Produto, Parceiros &amp; Imóveis e Favoritos).</p>
          </div>
        </div>
        ${guiaHtml}
      </section>
    `;

    const root = container.querySelector('[data-alle-guia-root="true"]');
    if (root && window.AlleGuiaPublicacao) {
      window.AlleGuiaPublicacao.ligarEventosGuia(root);
    }
  }

  window.AllePublicacoesMenu = {
    inicializarAbaNovoProduto,
    renderizarAbaParceirosImoveis,
    renderizarAbaFavoritosBot,
    renderizarAbaTutorial
  };
})();
