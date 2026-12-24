/* ============================================================================
 * ALLE BOT PUBLICAR — PUBLICAÇÃO DIRETA NA HOME VIA CLOUDFLARE WORKER + GITHUB ACTIONS
 * Fluxo: Alle Bot -> "Publicar" -> Senha -> Link + Print/Descrição -> Confirmar Publicação
 * Comprime a imagem no navegador (<= 38 KB) para caber em 1 único commit atômico da Action.
 * ============================================================================ */

(function () {
  // Cole aqui a URL do seu Cloudflare Worker após subir worker/cloudflare-publish-worker.js
  // Exemplo: "https://allestore-publicar.SEU-SUBDOMINIO.workers.dev"
  const ALLE_PUBLISH_WORKER_URL = "https://allestore-publicar.alexfernandess.workers.dev";

  const DOMINIOS_PERMITIDOS = [
    "meli.la",
    "mercadolivre.com.br",
    "amzn.to",
    "link.amazon",
    "s.shopee.com.br",
    "magazineluiza.onelink.me"
  ];

  const CATEGORIAS = [
    "Estudos & Ferramentas",
    "Casa & Cozinha",
    "Beleza",
    "Esporte & Fitness",
    "Infantil"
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
    const avisoWorker = !ALLE_PUBLISH_WORKER_URL
      ? `<p class="text-[10.5px] text-amber-300/90 bg-amber-500/10 border border-amber-400/30 rounded-lg px-2.5 py-1.5 leading-snug">
          ⚙️ Modo prévia local: cole a URL do Cloudflare Worker em <code>js/bot-publicar.js</code> para disparar a GitHub Action automaticamente.
        </p>`
      : "";

    return `
      <div id="${uid}" data-bot-publicar-root="true"
        class="bg-[#1E293B] border border-[#10B981]/50 p-3.5 rounded-2xl rounded-tl-sm shadow-md space-y-2.5 text-xs text-[#F8FAFC]">
        <div class="space-y-0.5">
          <p class="font-black text-[#EAB308] text-xs sm:text-sm">🚀 Publicar Oferta Direto no Portal</p>
          <p class="text-[11px] text-slate-300 leading-snug">Preencha o link, anexe o print/foto e confirme — entra no 1º card de "Pra você".</p>
        </div>

        ${avisoWorker}

        <div class="space-y-2">
          <input type="url" data-bp-field="link" placeholder="1. Link afiliado (https://meli.la/... ou link.amazon/...)"
            class="w-full px-3 py-2 rounded-xl bg-[#0F172A] border border-slate-700 text-xs text-white placeholder-slate-400 focus:outline-none focus:border-[#EAB308]" />

          <input type="text" data-bp-field="titulo" placeholder="2. Nome do produto (ex.: Fone JBL Tune 530BT Preto)"
            class="w-full px-3 py-2 rounded-xl bg-[#0F172A] border border-slate-700 text-xs text-white placeholder-slate-400 focus:outline-none focus:border-[#EAB308]" />

          <div class="grid grid-cols-2 gap-2">
            <input type="text" data-bp-field="preco_por" placeholder="Preço atual (ex.: R$ 199,90)"
              class="w-full px-3 py-2 rounded-xl bg-[#0F172A] border border-slate-700 text-xs text-white placeholder-slate-400 focus:outline-none focus:border-[#EAB308]" />
            <input type="text" data-bp-field="desconto" placeholder="% OFF (opcional, ex.: 35% OFF)"
              class="w-full px-3 py-2 rounded-xl bg-[#0F172A] border border-slate-700 text-xs text-white placeholder-slate-400 focus:outline-none focus:border-[#EAB308]" />
          </div>

          <select data-bp-field="categoria"
            class="w-full px-3 py-2 rounded-xl bg-[#0F172A] border border-slate-700 text-xs text-white focus:outline-none focus:border-[#EAB308]">
            ${optsCat}
          </select>

          <textarea rows="2" data-bp-field="descricao" placeholder="Descrição curta ou destaque (opcional)"
            class="w-full px-3 py-2 rounded-xl bg-[#0F172A] border border-slate-700 text-xs text-white placeholder-slate-400 focus:outline-none focus:border-[#EAB308] resize-none"></textarea>

          <div class="rounded-xl bg-[#0F172A] border border-dashed border-slate-600 p-2.5 space-y-2">
            <label class="flex items-center justify-between gap-2 cursor-pointer">
              <span class="text-[11px] font-bold text-slate-200">📸 Print ou foto do produto</span>
              <span class="px-2.5 py-1 rounded-lg bg-[#EAB308] text-[#0F172A] font-black text-[11px]">Escolher foto</span>
              <input type="file" accept="image/*" data-bp-file class="hidden" />
            </label>
            <div data-bp-preview-wrap class="hidden flex items-center gap-2.5 pt-1">
              <img data-bp-preview src="" alt="Prévia" class="w-14 h-14 rounded-lg object-contain bg-white p-1 shrink-0" />
              <span data-bp-file-info class="text-[10.5px] text-emerald-300 font-semibold leading-snug"></span>
            </div>
          </div>

          <label class="flex items-start gap-2 rounded-xl bg-emerald-500/10 border border-emerald-500/30 p-2.5 cursor-pointer select-none">
            <input type="checkbox" data-bp-antifraud class="mt-0.5 accent-[#10B981] shrink-0" />
            <span class="text-[10.5px] text-emerald-100 leading-snug">
              <strong>Checklist Anti-Fraude:</strong> conferi reputação da loja, preço compatível com a categoria e nenhum pedido de pagamento/tela por fora.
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
    let ultimaOferta = null;

    const statusEl = rootEl.querySelector("[data-bp-status]");
    const btnSubmit = rootEl.querySelector("[data-bp-submit]");
    const posActions = rootEl.querySelector("[data-bp-pos-actions]");
    const fileInput = rootEl.querySelector("[data-bp-file]");
    const previewWrap = rootEl.querySelector("[data-bp-preview-wrap]");
    const previewImg = rootEl.querySelector("[data-bp-preview]");
    const fileInfo = rootEl.querySelector("[data-bp-file-info]");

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

    fileInput?.addEventListener("change", async () => {
      const f = fileInput.files && fileInput.files[0];
      if (!f) return;
      try {
        imagemB64 = await comprimirImagemParaPayload(f);
        if (previewImg) previewImg.src = imagemB64;
        if (fileInfo) fileInfo.textContent = `Imagem pronta (${Math.round(imagemB64.length / 1024)} KB otimizada)`;
        previewWrap?.classList.remove("hidden");
      } catch (err) {
        mostrarStatus(err.message || "Erro ao processar a imagem.", "erro");
      }
    });

    btnSubmit?.addEventListener("click", async () => {
      const link = rootEl.querySelector('[data-bp-field="link"]')?.value.trim() || "";
      const titulo = rootEl.querySelector('[data-bp-field="titulo"]')?.value.trim() || "";
      const preco_por = rootEl.querySelector('[data-bp-field="preco_por"]')?.value.trim() || "";
      const desconto = rootEl.querySelector('[data-bp-field="desconto"]')?.value.trim() || "";
      const categoria = rootEl.querySelector('[data-bp-field="categoria"]')?.value || "Estudos & Ferramentas";
      const descricao = rootEl.querySelector('[data-bp-field="descricao"]')?.value.trim() || "";
      const antiFraudeOk = rootEl.querySelector("[data-bp-antifraud]")?.checked;

      if (!linkValido(link)) {
        mostrarStatus("❌ Informe um link afiliado válido (https://meli.la/..., link.amazon/... ou s.shopee.com.br/...).", "erro");
        return;
      }
      if (titulo.length < 3) {
        mostrarStatus("❌ Informe o nome do produto.", "erro");
        return;
      }
      if (!preco_por) {
        mostrarStatus("❌ Informe o preço atual (ex.: R$ 199,90).", "erro");
        return;
      }
      if (!antiFraudeOk) {
        mostrarStatus("🛡️ Marque o Checklist Anti-Fraude antes de confirmar a publicação.", "erro");
        return;
      }

      ultimaOferta = { link, titulo, preco_por, desconto, categoria, descricao, imagem_b64: imagemB64 };
      posActions?.classList.remove("hidden");

      if (!ALLE_PUBLISH_WORKER_URL) {
        mostrarStatus("⚠️ Worker ainda não configurado em js/bot-publicar.js. Sua Copy e o JSON já estão prontos nos botões abaixo!", "info");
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
    montarCardPublicacaoHtml,
    ligarEventosCardPublicacao
  };
})();
