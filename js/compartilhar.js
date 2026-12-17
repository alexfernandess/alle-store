/* ============================================================================
 * Central de Compartilhamentos — AlleStore
 * "Produtos e Serviços de Qualidade — Tudo em um só lugar!"
 * Organizada por janelas de horário sugerido (10h30, 14h30 e 18h30),
 * conectada dinamicamente ao produtos.json (oferta_ativa e preços) e com
 * suporte a Web Share API (navigator.share + arquivo de imagem vertical).
 * ============================================================================ */

const BLOCOS_COMPARTILHAMENTO = [
  {
    id: "bloco-10h30",
    horarioTitulo: "10h30",
    titulo: "10h30 • Oferta Âncora do Dia (Produtos)",
    subtitulo: "Pico da manhã — produto de alta conversão com entrega FULL antes do Natal",
    corBadge: "bg-emerald-600 text-white",
    itens: [
      {
        id: "creatina-dark-lab-1kg",
        tipo: "produto",
        ativo: true,
        produto_id: "ml-creatina-monohidratada-1kg-100-pura-dark-lab",
        titulo: "Creatina Monohidratada 1 kg 100% Pura Dark Lab",
        categoria: "Suplementos • Loja Oficial",
        horario: "09h00–10h30 • Pico da Manhã",
        preco_antigo: 159.90,
        preco_atual: 68.99,
        parcelamento: "12x de R$ 6,79",
        selo: "56% OFF • +750 MIL VENDIDOS • FULL",
        url_destino: "https://meli.la/1xnxN5B",
        copy_whatsapp:
          "https://meli.la/1xnxN5B\n\n⚡ *CREATINA MONOHIDRATADA 1 KG 100% PURA DARK LAB — 56% OFF!* 🔥\n\nPreço de pote pequeno no pacote de *1 KG* direto da Loja Oficial:\n✅ *De R$ 159,90 por apenas R$ 68,99 (56% OFF)*\n✅ Ou *12x de R$ 6,79*\n✅ *+750 mil vendidos • Nota 4.9★ (594.629 avaliações!)*\n✅ *Loja Oficial Dark Lab* • *Envio FULL* • 🎁 *Chega antes do Natal!*\n\n👉 Mais achados verificados na vitrine:\nhttps://alletechstore.com.br\n\n*Curtiu? Reaja com ❤️ e compartilhe com quem treina!*",
        copy_status:
          "⚡ *1 KG de Creatina 100% Pura Dark Lab* por *R$ 68,99 (56% OFF)* na Loja Oficial com envio FULL antes do Natal! 👉 https://meli.la/1xnxN5B"
      },
      {
        id: "power-bank-20000mah-bahrein",
        tipo: "produto",
        ativo: true,
        produto_id: "ml-carregador-portatil-power-bank-20000mah-bahrein-cabos",
        titulo: "Power Bank 20.000mAh Carga Rápida c/ Cabos Integrados",
        categoria: "Smartphones & Tech • Até R$ 100",
        horario: "10h30–12h00 • Viagens & Natal",
        preco_antigo: 108.90,
        preco_atual: 69.90,
        parcelamento: "12x de R$ 6,88",
        selo: "35% OFF • CABOS INTEGRADOS • FULL",
        url_destino: "https://meli.la/1Tmy7ux",
        copy_whatsapp:
          "https://meli.la/1Tmy7ux\n\n🔋 *POWER BANK 20.000mAh CARGA RÁPIDA + CABOS INTEGRADOS — 35% OFF!* 🎄\n\nCompatível com iPhone, Samsung, Xiaomi e Motorola sem precisar carregar fio solto:\n✅ *De R$ 108,90 por R$ 69,90 (35% OFF)*\n✅ *20.000mAh* com display + 4 cabos embutidos\n✅ *+10 mil vendidos (4.7★)* • *Envio FULL* • 🎁 *Chega antes do Natal!*\n\n👉 Confira todos os presentes até R$ 100 na vitrine:\nhttps://alletechstore.com.br\n\n*Curtiu? Reaja com ❤️ e encaminhe pra quem vai viajar!*",
        copy_status:
          "🔋 *Power Bank 20.000mAh c/ cabos embutidos (iPhone/Android)* por *R$ 69,90 (35% OFF)* — FULL antes do Natal! 👉 https://meli.la/1Tmy7ux"
      },
      {
        id: "ventilador-teto-led-bivolt",
        tipo: "produto",
        ativo: true,
        produto_id: "ml-ventilador-teto-led-52cm-controle-remoto-bivolt-soquete-e27",
        titulo: "Ventilador de Teto LED 52 cm c/ Controle Remoto (Bivolt)",
        categoria: "Casa & Decor • Até R$ 100",
        horario: "10h30–15h30 • Casa & Praticidade",
        preco_atual: 69.98,
        parcelamento: "12x de R$ 6,89",
        selo: "BIVOLT • CONTROLE REMOTO • FULL",
        url_destino: "https://meli.la/13334dX",
        copy_whatsapp:
          "https://meli.la/13334dX\n\n🌬️ *VENTILADOR DE TETO 52 CM COM LED + CONTROLE REMOTO — BIVOLT!* 💡🎄\n\nInstalação fácil direto no soquete comum (acompanha haste extensora e controle remoto):\n✅ *R$ 69,98* (ou *12x de R$ 6,89*)\n✅ *Bivolt (127/220V)* • Silencioso • 3 tons de luz LED\n✅ *+5 mil vendidos (4.7★)* • *Envio FULL* • 🎁 *Chega antes do Natal!*\n\n👉 Veja mais achados na vitrine:\nhttps://alletechstore.com.br\n\n*Curtiu? Reaja com ❤️ e compartilhe!*",
        copy_status:
          "🌬️💡 *Ventilador de Teto c/ LED e Controle Remoto (Bivolt)* — rosqueia no bocal comum! Só *R$ 69,98* no FULL 👉 https://meli.la/13334dX"
      },
      {
        id: "wap-w90",
        tipo: "produto",
        ativo: true,
        produto_id: "ml-robo-aspirador-wap-robot-w90-30w-preto",
        titulo: "Robô Aspirador WAP Robot W90 (3 em 1 • 30W)",
        categoria: "Oferta do Dia • Casa",
        horario: "10h30 • Pico da Manhã",
        preco_antigo: 514.14,
        preco_atual: 339.90,
        parcelamento: "12x de R$ 33,25",
        selo: "33% OFF • ENTREGA FULL ANTES DO NATAL",
        imagem_status: "assets/ofertas/Gemini_Generated_Image_wq3tnzwq3tnzwqt7.jpeg",
        url_destino: "https://alletechstore.com.br",
        copy_whatsapp:
          "🤖🔥 *OFERTA DO DIA • ALLESTORE!*\n\nPresentão de Natal (ou pra dar folga na limpeza da casa) com entrega *FULL* garantida antes do dia 25:\n\n🧹 *Robô Aspirador WAP Robot W90 (3 em 1 • 30W)*\n✅ Varre, aspira e passa pano automaticamente\n✅ Compacto — limpa embaixo de camas e sofás\n✅ *Entrega FULL • Chega antes do Natal!*\n\n🔥 De R$ 514,14 por apenas *R$ 339,90 (33% OFF)* *(ou 12x de R$ 33,25)*\n\n✨ *Produtos e Serviços de Qualidade — Tudo em um só lugar!*\n\n👉 Garanta o seu direto pelo nosso portal:\nhttps://alletechstore.com.br\n\n*Curtiu? Reaja com ❤️ e encaminhe pra quem vai amar ganhar tempo em casa!*",
        copy_status:
          "🤖🔥 *Oferta do Dia AlleStore!* Robô Aspirador *WAP W90 (3 em 1)* com *33% OFF* — de R$ 514,14 por *R$ 339,90* e entrega FULL antes do Natal! Garanta no portal 👉 https://alletechstore.com.br"
      },
      {
        id: "onix-2023-rede-amigos",
        tipo: "veiculo",
        ativo: true,
        titulo: "Chevrolet Onix 2023 1.0 Turbo LT Automático",
        subtitulo: "De R$ 71.990 por R$ 69.900 • Única Dona • 52.584 km • IPVA 2026 Pago • Garantia 10 anos na correia",
        categoria: "Rede de Amigos • Veículo Verificado",
        horario: "10h30 • Rede de Amigos DF",
        selo: "BAIXOU • R$ 69.900,00",
        url_destino: "https://alletechstore.com.br/#rede-amigos",
        copy_whatsapp:
          "🚗🔥 *BAIXOU! CHEVROLET ONIX 2023 • PROCEDÊNCIA VERIFICADA (REDE DE AMIGOS DF)!* 🛡️\n\nProcurando um carro automático impecável, econômico e de procedência real direto com quem você confia?\n\n✅ *Chevrolet Onix 2023 — 1.0 Turbo LT Automático*\n✅ *Única dona* • *52.584 km* • *IPVA 2026 Pago*\n✅ *Tranquilidade total:* correia dentada original com *garantia estendida de fábrica de 10 anos*\n🔥 *BAIXOU:* de ~R$ 71.990,00~ por apenas *R$ 69.900,00*!\n\n✨ *Produtos e Serviços de Qualidade — Tudo em um só lugar!*\n\n👉 Veja fotos completas e fale direto pelo portal:\nhttps://alletechstore.com.br/#rede-amigos\n\n*Conhece alguém procurando Onix automático no DF? Encaminhe essa oportunidade!* ❤️",
        copy_status:
          "🚗🔥 *BAIXOU! Chevrolet Onix 2023 1.0 Turbo LT Automático* na Rede de Amigos AlleStore: *única dona*, 52.584 km, IPVA 2026 pago e garantia de fábrica 10 anos na correia — de R$ 71.990 por *R$ 69.900*! 👉 https://alletechstore.com.br/#rede-amigos"
      }
    ]
  },
  {
    id: "bloco-14h30",
    horarioTitulo: "14h30",
    titulo: "14h30 • HUB de Parceiros Verificados (Serviços DF)",
    subtitulo: "Disparo rápido de utilidade pública e serviços de confiança em Brasília, DF e entorno",
    corBadge: "bg-amber-500 text-slate-950",
    itens: [
      {
        id: "parceiro-capital-das-chaves",
        tipo: "parceiro",
        ativo: true,
        titulo: "Capital das Chaves",
        subtitulo: "Chaves residenciais, portões e veículos • Brasília, DF e entorno",
        categoria: "HUB de Parceiros • Chaveiro",
        horario: "14h30 • Utilidade Pública",
        selo: "Atendimento Direto • DF e Entorno",
        url_destino: "https://alletechstore.com.br",
        copy_whatsapp:
          "🔑 *CAPITAL DAS CHAVES — CHAVEIRO VERIFICADO EM BRASÍLIA, DF E ENTORNO!* 🛡️\n\nSabe aquele contato de confiança que vale ouro salvar _antes_ do perrengue?\n\n✅ Chaves residenciais, portas e portões\n✅ Chaves de veículos (diversos modelos)\n✅ Atendimento direto e transparente em Brasília, DF e entorno\n\n✨ *Produtos e Serviços de Qualidade — Tudo em um só lugar!*\n\n👉 Acesse o *HUB de Parceiros* no portal AlleStore e fale direto no WhatsApp:\nhttps://alletechstore.com.br\n\n*Salve e encaminhe pra quem mora no DF e entorno!* ❤️",
        copy_status:
          "🔑 Trancou fora ou precisa de cópia residencial ou automotiva em Brasília e entorno? A *Capital das Chaves* é parceira verificada da AlleStore! Fale direto pelo portal: https://alletechstore.com.br"
      },
      {
        id: "mh-infostore",
        tipo: "parceiro",
        ativo: true,
        titulo: "MH InfoStore (Edgar)",
        subtitulo: "Assistência Técnica de Notebooks & Serviços Digitais • Brasília, DF",
        categoria: "Assistência & Serviços Digitais",
        horario: "14h30 • Assistência & Digital",
        selo: "PARCEIRO VERIFICADO • CUPOM ALLESTORE",
        url_destino: "https://alletechstore.com.br/#hub-parceiros",
        copy_whatsapp:
          "💻📄 *MH INFOSTORE (EDGAR) — ASSISTÊNCIA TÉCNICA & SERVIÇOS DIGITAIS NO DF!* ⚡\n\nPrecisando dar um gás no notebook ou resolver documentos sem perder tempo?\n\n✅ Assistência técnica e formatação (a partir de R$ 80)\n✅ Impressões rápidas via WhatsApp, xerox, plastificação e encadernação\n✅ 2ª via CPF, Nada Consta (TJDF/PCDF/PF), currículos, contratos e acessórios\n✅ Atendimento presencial e via WhatsApp em Brasília, DF • Cupom *ALLESTORE*\n\n✨ *Produtos e Serviços de Qualidade — Tudo em um só lugar!*\n\n👉 Fale direto com a *MH InfoStore* pelo HUB de Parceiros da AlleStore:\nhttps://alletechstore.com.br/#hub-parceiros\n\n*Curtiu? Encaminhe pra quem tá precisando no DF!* ❤️",
        copy_status:
          "💻📄 Olha essa indicação de confiança aqui no DF: *MH InfoStore* (manutenção de notebooks, formatação, impressões via WhatsApp e documentos). Vi no HUB de Parceiros da AlleStore: https://alletechstore.com.br/#hub-parceiros"
      },
      {
        id: "parceiro-seguro-veicular",
        tipo: "parceiro",
        ativo: true,
        titulo: "Seguro Veicular • Proteção Auto",
        subtitulo: "Cotação rápida e proteção completa personalizada por veículo",
        categoria: "HUB de Parceiros • Proteção Auto",
        horario: "14h30 • Proteção Auto",
        selo: "Cotação Gratuita • Carro e Moto",
        url_destino: "https://alletechstore.com.br",
        copy_whatsapp:
          "🛡️🚗 *SEGURO VEICULAR • PROTEÇÃO AUTO NO HUB DA ALLESTORE!*\n\nVai viajar no fim de ano ou a parcela do seu seguro aumentou?\n\n✅ Cotação gratuita, rápida e sem compromisso\n✅ Valor personalizado conforme o seu veículo (carro ou moto)\n✅ Atendimento direto com nossos parceiros verificados\n\n✨ *Produtos e Serviços de Qualidade — Tudo em um só lugar!*\n\n👉 Envie a placa e faça sua cotação pelo portal AlleStore:\nhttps://alletechstore.com.br\n\n*Compartilhe com quem vai pegar a estrada neste fim de ano!* ❤️",
        copy_status:
          "🛡️ Vai viajar no fim de ano ou tá rodando sem proteção? Faça sua cotação de *Seguro Veicular* direto com nossos parceiros verificados no HUB da AlleStore! 👉 https://alletechstore.com.br"
      },
      {
        id: "parceiro-batcar",
        tipo: "parceiro",
        ativo: false,
        status: "Em Integração",
        titulo: "Batcar",
        subtitulo: "Seminovos e veículos verificados no DF",
        categoria: "HUB de Parceiros • Seminovos DF",
        horario: "14h30 • Seminovos DF",
        selo: "Em Integração • Procedência Verificada",
        url_destino: "https://alletechstore.com.br",
        copy_whatsapp:
          "🚘🛡️ *BATCAR — SEMINOVOS E VEÍCULOS VERIFICADOS NO DF!* ✨\n\nProcurando seminovo de procedência com negociação transparente em Brasília e entorno?\n\n✅ Curadoria de seminovos verificados no DF\n✅ Atendimento direto pelo HUB de Parceiros da AlleStore\n\n👉 Confira e fale direto pelo portal:\nhttps://alletechstore.com.br",
        copy_status:
          "🚘🛡️ *Batcar* no HUB de Parceiros da AlleStore! Seminovos e veículos verificados no DF com procedência garantida 👉 https://alletechstore.com.br"
      }
    ]
  },
  {
    id: "bloco-18h30",
    horarioTitulo: "18h30",
    titulo: "18h30 • Fechamento do Dia (Resumo Curadoria + HUB)",
    subtitulo: "Fim de expediente — resumo completo de ofertas + serviços verificados",
    corBadge: "bg-indigo-600 text-white",
    itens: [
      {
        id: "atualizacoes-portal-esporte-lutas",
        tipo: "resumo",
        ativo: true,
        titulo: "Últimas Atualizações do Portal — 56 Achados + Esporte & Lutas",
        subtitulo: "Creatina 1kg R$ 68,99 + Power Bank R$ 69,90 + Ventilador LED R$ 69,98 + Nova Aba Esporte & Lutas",
        categoria: "Novidades do Portal • Vitrine Atualizada",
        horario: "18h30 • Divulgação Geral",
        selo: "VITRINE ATUALIZADA • +15 NOVOS ACHADOS",
        url_destino: "https://alletechstore.com.br",
        copy_whatsapp:
          "🚀✨ *VITRINE ALLESTORE ATUALIZADA — NOVOS ACHADOS VERIFICADOS NO AR!* 🎄\n\nAcabamos de subir uma leva pesada de ofertas com entrega *FULL* e selo *Chega antes do Natal* (além da nova categoria *🥊 Esporte & Lutas*!):\n\n⚡ *Top 4 Campeões abaixo de R$ 70:*\n• *Creatina 1 kg 100% Pura Dark Lab (Loja Oficial):* *R$ 68,99* (56% OFF)\n• *Power Bank 20.000mAh c/ Cabos Integrados:* *R$ 69,90* (35% OFF)\n• *Ventilador de Teto LED c/ Controle Remoto Bivolt:* *R$ 69,98*\n• *Kit 4 Camisetas Dry-Fit Sandrini (+250 mil vendidos):* *R$ 69,99* (~R$ 17,50 cada!)\n\n🥊 *Nova Aba Esporte & Lutas (Kit Luta & Academia em Casa):*\n• Suporte de Parede Aço BARRAFIXA 95 kg (*R$ 54,99*) + Sacos de Pancada (*a partir de R$ 89,90*) + Luvas Adidas/MMA + Rash Guard (*R$ 39,80*) e Bermuda No-Gi (*R$ 59,90*)\n• Halteres Sextavados RMG8 (*4.9★*), Barra de Porta Inox (*R$ 69,99*) e Kits Ajustáveis 3 em 1 de 15 kg (*R$ 197,90*) e 20 kg c/ Kettlebell (*R$ 237,40*)\n\n🤝 *HUB de Parceiros Verificados (DF • RJ • Em breve SP):*\n• Evogard Proteção Veicular, MH InfoStore, Capital das Chaves e Kelvis Lima (cupom *ALLESTORE*).\n\n👉 Explore tudo com 1 clique no portal:\nhttps://alletechstore.com.br\n\n*Curtiu? Reaja com ❤️ e encaminhe nos grupos da família e da academia!*",
        copy_status:
          "🚀 *Portal AlleStore atualizado!* Creatina 1kg Dark Lab *R$ 68,99*, Power Bank 20.000mAh *R$ 69,90*, Kit 4 Camisetas Dry-Fit *R$ 69,99* + nova aba *🥊 Esporte & Lutas*! Confira 👉 https://alletechstore.com.br"
      },
      {
        id: "fechamento-dia-resumo",
        tipo: "resumo",
        ativo: true,
        produto_id: "ml-robo-aspirador-wap-robot-w90-30w-preto",
        titulo: "Fechamento do Dia — Curadoria + HUB de Parceiros",
        subtitulo: "WAP W90 + Presentes até R$ 100 + Capital das Chaves + MH InfoStore + Proteção Auto",
        categoria: "Resumo do Dia • Curadoria + HUB",
        horario: "18h30 • Fim de Expediente",
        selo: "Tudo em um só lugar",
        url_destino: "https://alletechstore.com.br",
        copy_whatsapp:
          "🌙✨ *ALLESTORE — PRODUTOS E SERVIÇOS DE QUALIDADE, TUDO EM UM SÓ LUGAR!*\n\nFechando o dia com o resumo do que mais valeu a pena na nossa curadoria e no nosso HUB:\n\n🤖 *Robô Aspirador WAP Robot W90 (3 em 1 • 30W)*\n🔥 *R$ 339,90 (33% OFF)* • 12x R$ 33,25 • FULL • Chega antes do Natal\n\n🎁 *Filtro Especial Amigo Oculto:*\nPresentes verificados *até R$ 100,00* em 1 clique pra resolver o fim de ano sem estresse!\n\n🔑 *Capital das Chaves (Brasília, DF e entorno):*\nChaves residenciais, portões e veículos com atendimento direto e de confiança.\n\n💻 *MH InfoStore (Brasília, DF):*\nAssistência técnica de notebooks, formatação e serviços digitais rápidos.\n\n🛡️ *Seguro Veicular (Proteção Auto):*\nCotação rápida e proteção completa pro seu carro direto com nossos parceiros verificados!\n\n👉 Acesse tudo num só lugar pelo nosso portal:\nhttps://alletechstore.com.br\n\n*Curtiu? Reaja com ❤️ e encaminhe pra quem precisa aproveitar!*",
        copy_status:
          "✨ *Produtos e Serviços de Qualidade — Tudo em um só lugar!* Confira os achados de fim de expediente e nossos parceiros verificados no portal AlleStore 👉 https://alletechstore.com.br"
      }
    ]
  }
];

const PUBLICACOES_SEMANA = [
  {
    dia: "Novidade — Portal Atualizado",
    tema: "Últimas Atualizações AlleStore • Aba Esporte & Lutas + Achados até R$ 70",
    texto: [
      "🚀✨ *VITRINE ALLESTORE ATUALIZADA — NOVOS ACHADOS VERIFICADOS NO AR!* 🎄",
      "",
      "Acabamos de subir uma leva especial com entrega *FULL* antes do Natal e estrear a aba *🥊 Esporte & Lutas*:",
      "",
      "⚡ *Campeões de venda abaixo de R$ 70:*",
      "• *Creatina 1 kg Dark Lab (Loja Oficial):* *R$ 68,99* (56% OFF) 👉 https://meli.la/1xnxN5B",
      "• *Power Bank 20.000mAh c/ Cabos Integrados:* *R$ 69,90* (35% OFF) 👉 https://meli.la/1Tmy7ux",
      "• *Ventilador de Teto LED Bivolt c/ Controle:* *R$ 69,98* 👉 https://meli.la/13334dX",
      "• *Kit 4 Camisetas Dry-Fit Sandrini:* *R$ 69,99* (~R$ 17,50 cada) 👉 https://meli.la/1JXeSGf",
      "",
      "🥊 *Kit Luta & Academia em Casa:*",
      "• *Rash Guard Jiu-Jitsu:* *R$ 39,80* 👉 https://meli.la/1KA7Q73",
      "• *Suporte Parede Aço BARRAFIXA 95 kg:* *R$ 54,99* 👉 https://meli.la/1PTZbwW",
      "• *Bermuda Jiu-Jitsu No-Gi Inspira:* *R$ 59,90* 👉 https://meli.la/2caVQJK",
      "• *Saco de Pancada Gladiator 70cm:* *R$ 89,90* 👉 https://meli.la/2uvDxzN",
      "• *Luva de Boxe Adidas Speed 50:* *R$ 239,41* (6x s/ juros) 👉 https://meli.la/2S1Uk3A",
      "• *Kit Halteres & Barra 3 em 1 (15 kg):* *R$ 197,90* (64% OFF) 👉 https://meli.la/33Drdnk",
      "",
      "🌐 *Veja o catálogo completo + HUB de Parceiros:*",
      "https://alletechstore.com.br",
      "",
      "Curtiu? Reaja com ❤️ e compartilhe com quem tá precisando!"
    ].join("\n")
  },
  {
    dia: "Especial — Esporte & Lutas",
    tema: "🥊 Kit Luta em Casa (Boxe, Muay Thai & Jiu-Jitsu)",
    texto: [
      "🥊 *MONTE SEU TREINO DE LUTA EM CASA — SELEÇÃO VERIFICADA ALLESTORE!* 🥋🔥",
      "",
      "Itens campeões de avaliação com entrega rápida pelo Mercado Livre:",
      "",
      "🔩 *Suporte de Parede Aço BARRAFIXA (até 95 kg • FULL)* — *R$ 54,99* (29% OFF)",
      "👉 https://meli.la/1PTZbwW",
      "",
      "🥊 *Saco de Pancada Gladiator 70cm* — *R$ 89,90* | *Profissional Gorilla 160cm* — *R$ 188,69*",
      "👉 Compacto: https://meli.la/2uvDxzN | Profissional: https://meli.la/2w4xCVX",
      "",
      "✨ *Luva de Boxe Adidas Speed 50 (4.9★)* — *R$ 239,41* (6x s/ juros) | *Luva MMA FULL* — *R$ 62,00*",
      "👉 Adidas: https://meli.la/2S1Uk3A | MMA: https://meli.la/2ALpnmX",
      "",
      "🥋 *Conjunto Jiu-Jitsu & No-Gi:* Rash Guard *R$ 39,80* + Bermuda Inspira *R$ 59,90*",
      "👉 Rash Guard: https://meli.la/1KA7Q73 | Bermuda: https://meli.la/2caVQJK",
      "",
      "🌐 Veja tudo agrupado na aba *🥊 Esporte & Lutas*:",
      "https://alletechstore.com.br",
      "",
      "Curtiu? Reaja com ❤️ e compartilhe no grupo do treino!"
    ].join("\n")
  },
  {
    dia: "Especial — Academia em Casa",
    tema: "🏋️ Musculação & Fitness em Casa (Halteres, Barra & Dry-Fit)",
    texto: [
      "🏋️‍♂️ *ACADEMIA EM CASA SEM DESCULPA — OFERTAS COM ENVIO FULL!* 💪⚡",
      "",
      "👕 *Kit 4 Camisetas Dry-Fit Sandrini (+250 mil vendidos)* — *R$ 69,99* (~R$ 17,50 cada!)",
      "👉 https://meli.la/1JXeSGf",
      "",
      "💪 *Barra Fixa de Porta Ajustável Aço Inox (FULL)* — *R$ 69,99*",
      "👉 https://meli.la/22A73Uw",
      "",
      "🏋️ *Halteres Sextavados Emborrachados RMG8 (1º mais vendido • 4.9★):*",
      "• Par 3 kg (2 un.): *R$ 76,90* 👉 https://meli.la/2pgTJh8",
      "• Unidade 5 kg: *R$ 69,90* 👉 https://meli.la/2pc5LB2",
      "",
      "🔥 *Estações Ajustáveis 3 em 1 (Halteres + Barra):*",
      "• Kit 15 kg FAMILAR (64% OFF • FULL 2 dias): *R$ 197,90* 👉 https://meli.la/33Drdnk",
      "• Kit 20 kg + Kettlebell (22 peças • Nota 5.0★): *R$ 237,40 no Pix* 👉 https://meli.la/2HWZw9R",
      "• Kit 20 kg Ahead Sports (Loja Oficial): *R$ 289,90* 👉 https://meli.la/1hDiQoH",
      "",
      "🌐 Confira toda a vitrine em: https://alletechstore.com.br",
      "",
      "Curtiu? Reaja com ❤️ e compartilhe com quem tá focado no treino!"
    ].join("\n")
  },
  {
    dia: "Curadoria TI — Divulgação",
    tema: "Notebooks para TI • Acer 16GB + Dell i5 + Lista ML",
    texto: [
      "💻 *SELEÇÃO DE NOTEBOOKS PARA TI & PRODUTIVIDADE — CHEGA ANTES DO NATAL!* 🚀",
      "",
      "Separei dois modelos verificados com ótimo custo-benefício (e um link aberto pra você garimpar mais configurações no Mercado Livre):",
      "",
      "⚡ *1) Acer Aspire 5 — Ryzen 5 5500U • 16GB RAM • 512GB SSD • 15.6\" FHD (Linux)*",
      "✅ Já vem com *16GB de RAM* de fábrica • Escolha da Amazon • Frete Grátis antes do Natal",
      "💰 De ~R$ 4.780~ por *R$ 3.869,10 no Pix (19% OFF)* ou *10x de R$ 399,90 sem juros*",
      "🎟️ Prime + cartão Elo: *20% OFF* com cupom *ELO20PRIME*",
      "👉 https://link.amazon/B0doMdNEs",
      "",
      "🛡️ *2) Dell DC15 — Intel Core i5 (13ª Ger.) • 8GB • 512GB SSD • 15.6\" FHD (Win 11)*",
      "✅ *2º mais vendido em Notebooks* (+10 mil vendidos • Nota *4.9★* em 2.179 avaliações) • Loja Oficial Dell • *FULL Grátis amanhã*",
      "💰 De ~R$ 5.999~ por *R$ 4.830 (19% OFF)* em *10x de R$ 483 sem juros*",
      "👉 https://meli.la/13xbn91",
      "",
      "🔎 *Quer vasculhar mais opções (16GB, 32GB, i7, Ryzen 7)?* Pesquisa ampla no Mercado Livre:",
      "👉 https://meli.la/2hSeC6g",
      "",
      "🌐 Mais ofertas verificadas na vitrine: https://alletechstore.com.br"
    ].join("\n")
  },
  {
    dia: "Destaque — Divulgação",
    tema: "Notebook ASUS Vivobook 15 Core i5 • Escolha da Amazon",
    texto: [
      "https://link.amazon/B03NN4Gfc",
      "",
      "💻 *NOTEBOOK ASUS VIVOBOOK 15 CORE i5 — ESCOLHA DA AMAZON!* 🔥",
      "",
      "Máquina rápida e elegante pra trabalho, estudos ou presentão de Natal chegando antes do dia 25:",
      "✅ *De R$ 3.799,00 por R$ 3.149,10 no Pix* (17% OFF — 10% off à vista)",
      "✅ Ou *12x de R$ 291,62 sem juros* (R$ 3.499,00)",
      "✅ *Intel Core i5 • 8GB RAM • 512GB SSD • Tela 15.6\" Full HD* (KeepOS/Linux)",
      "✅ *Entrega GRÁTIS pela Amazon* • 🎁 *Chega 3 dias antes do Natal!*",
      "✅ Nota *4.5★ (95 avaliações)* • 🎟️ *Exclusivo Prime: 20% OFF no cartão Elo com o cupom ELO20PRIME*",
      "",
      "👉 Mais achados verificados na vitrine:",
      "https://alletechstore.com.br",
      "",
      "⚠️ _Preço, cupom e estoque sujeitos a alteração a qualquer momento._",
      "",
      "Curtiu? Reaja com ❤️ e compartilhe com quem tá precisando!"
    ].join("\n")
  },
  {
    dia: "Oferta do Dia (Seg)",
    tema: "Cadeira Ergonômica Begonia Mesh • 66% OFF",
    texto: [
      "https://meli.la/2i3xjEz",
      "",
      "🪑 *CADEIRA ESCRITÓRIO ERGONÔMICA BEGONIA MESH — 66% OFF!* 🔥",
      "",
      "1º lugar em Cadeiras para Escritório em *Oferta do Dia* na Loja Oficial:",
      "✅ *De R$ 299,99 por apenas R$ 100,99 (66% OFF)*",
      "✅ Ou *12x de R$ 9,98*",
      "✅ Encosto em tela Mesh respirável + base giratória cromada",
      "✅ *+10 mil vendidos • 4.6★ (1.008 avaliações)*",
      "✅ Entrega prevista antes do Natal (confira seu CEP)",
      "",
      "👉 Mais achados verificados na vitrine:",
      "https://alletechstore.com.br",
      "",
      "⚠️ _Oferta do Dia: preço e estoque sujeitos a alteração a qualquer momento._",
      "",
      "Curtiu? Reaja com ❤️ e compartilhe com quem tá precisando!"
    ].join("\n")
  },
  {
    dia: "Terça-feira",
    tema: "Presentes até R$ 100",
    texto: [
      "🎁 *PRESENTES ATÉ R$ 100 QUE CHEGAM ANTES DO NATAL!* 🎄",
      "",
      "Seleção econômica e certeira para amigo oculto ou família na AlleStore:",
      "",
      "🥤 *Garrafa Térmica Parede Dupla 500ml* — *R$ 34,39*",
      "💡 *Luminária de Mesa LED Articulada Touch* — *R$ 45,19*",
      "🎧 *Fone Bluetooth INOVA (até 50h de uso)* — *R$ 55,69*",
      "",
      "👉 Garanta o seu antes que o estoque acabe:",
      "https://alletechstore.com.br",
      "",
      "Curtiu? Reaja com ❤️ e compartilhe com quem tá precisando!"
    ].join("\n")
  },
  {
    dia: "Quinta-feira",
    tema: "Look de Fim de Ano",
    texto: [
      "✨ *LOOK DE FIM DE ANO COM PREÇO DE ACHADO!* 👟👖",
      "",
      "Para passar o Natal e o Réveillon no estilo sem gastar demais:",
      "",
      "👖 *Calça de Alfaiataria Masculina Slim Fit* — *abaixo de R$ 80* (Loja Oficial)",
      "👟 *Tênis Vizzano Casual Branco (Solado Ultra Leve)* — *R$ 99,99* (66% OFF)",
      "",
      "👉 Veja os tamanhos disponíveis na vitrine:",
      "https://alletechstore.com.br",
      "",
      "Curtiu? Reaja com ❤️ e compartilhe com quem tá precisando!"
    ].join("\n")
  },
  {
    dia: "Sexta-feira",
    tema: "Último Chamado Natal",
    texto: [
      "🚨 *ÚLTIMO CHAMADO DE NATAL — SMARTPHONES VERIFICADOS!* 📱🎄",
      "",
      "Ainda dá tempo de garantir o celular novo com entrega rápida e preço real:",
      "",
      "📱 *Xiaomi Poco C85 NFC (256GB / 8GB RAM)* — *R$ 1.428,99*",
      "📱 *Samsung Galaxy A07 (256GB / Câmera 50MP)* — *R$ 1.599*",
      "📱 *Samsung Galaxy S25 5G (256GB / 12GB RAM)* — Condição especial no Pix + Cupom!",
      "",
      "👉 Acesse a vitrine completa da AlleStore:",
      "https://alletechstore.com.br",
      "",
      "Curtiu? Reaja com ❤️ e compartilhe com quem tá precisando!"
    ].join("\n")
  }
];

let _produtosCompartilharCache = null;
let _itensRenderizadosCompartilhar = {};

function escaparHtmlCompartilhar(texto) {
  return String(texto || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function isModoAdminCompartilhar() {
  try {
    return new URLSearchParams(window.location.search).get("admin") === "1";
  } catch (e) {
    return false;
  }
}

async function obterProdutosParaCompartilhar() {
  if (Array.isArray(window.produtos) && window.produtos.length > 0) {
    return window.produtos;
  }
  if (typeof produtos !== "undefined" && Array.isArray(produtos) && produtos.length > 0) {
    return produtos;
  }
  if (Array.isArray(_produtosCompartilharCache)) {
    return _produtosCompartilharCache;
  }

  const caminhos = ["produtos.json", "data/produtos.json"];
  for (const caminho of caminhos) {
    try {
      const resp = await fetch(`${caminho}?v=${Date.now()}`, { cache: "no-store" });
      if (resp.ok) {
        const lista = await resp.json();
        if (Array.isArray(lista)) {
          _produtosCompartilharCache = lista;
          return lista;
        }
      }
    } catch (e) {
      // Tenta próximo caminho
    }
  }
  return [];
}

function parseNumeroBRCompartilhar(valor, centavos) {
  if (typeof valor === "number" && Number.isFinite(valor)) return valor;
  const base = String(valor || "").replace(/\./g, "").replace(",", ".").replace(/[^\d.]/g, "");
  if (!base) return null;
  if (centavos !== undefined && centavos !== null && String(centavos).trim() !== "" && !base.includes(".")) {
    const num = Number(`${base}.${String(centavos).replace(/\D/g, "")}`);
    return Number.isFinite(num) ? num : null;
  }
  const num = Number(base);
  return Number.isFinite(num) ? num : null;
}

function formatarMoedaBRCompartilhar(valor) {
  return Number(valor || 0).toLocaleString("pt-BR", {
    style: "currency",
    currency: "BRL"
  });
}

function hidratarItemComCatalogo(item, produtosCatalogo) {
  if (!item.produto_id && item.tipo !== "produto") {
    return { ...item };
  }
  const prod = produtosCatalogo.find(
    (p) => p && (p.oferta_id === item.id || p.id === item.id || p.id === item.produto_id)
  );

  if (item.tipo === "produto") {
    if (!prod || prod.oferta_ativa !== true) {
      return null;
    }
  }

  if (!prod) {
    return { ...item };
  }

  const precoAtualCatalogo = parseNumeroBRCompartilhar(prod.preco) ?? parseNumeroBRCompartilhar(prod.precoPor) ?? item.preco_atual;
  const precoAntigoCatalogo = parseNumeroBRCompartilhar(prod.precoDe, prod.precoDeCentavos) ?? item.preco_antigo;
  const precoAtualFmt = precoAtualCatalogo ? formatarMoedaBRCompartilhar(precoAtualCatalogo) : "";
  const precoAntigoFmt = precoAntigoCatalogo ? formatarMoedaBRCompartilhar(precoAntigoCatalogo) : "";
  const descontoCatalogo = prod.desconto || "";

  let copyWa = item.copy_whatsapp;
  let copySt = item.copy_status;

  if (item.preco_atual && precoAtualCatalogo && Math.abs(precoAtualCatalogo - item.preco_atual) > 0.009) {
    const antigoStr = formatarMoedaBRCompartilhar(item.preco_atual).replace(/\u00a0/g, " ");
    const novoStr = precoAtualFmt.replace(/\u00a0/g, " ");
    copyWa = copyWa.replaceAll(antigoStr, novoStr);
    copySt = copySt.replaceAll(antigoStr, novoStr);
  }
  if (item.preco_antigo && precoAntigoCatalogo && Math.abs(precoAntigoCatalogo - item.preco_antigo) > 0.009) {
    const antigoStr = formatarMoedaBRCompartilhar(item.preco_antigo).replace(/\u00a0/g, " ");
    const novoStr = precoAntigoFmt.replace(/\u00a0/g, " ");
    copyWa = copyWa.replaceAll(antigoStr, novoStr);
    copySt = copySt.replaceAll(antigoStr, novoStr);
  }

  return {
    ...item,
    preco_atual: precoAtualCatalogo ?? item.preco_atual,
    preco_antigo: precoAntigoCatalogo ?? item.preco_antigo,
    selo: item.tipo === "produto" && descontoCatalogo
      ? `${descontoCatalogo} • ENTREGA FULL ANTES DO NATAL`
      : item.selo,
    copy_whatsapp: copyWa,
    copy_status: copySt
  };
}

function feedbackBotaoCompartilhar(btnEl, textoFeedback, textoOriginal, duracaoMs = 2200) {
  if (!btnEl) return;
  const labelOriginal = textoOriginal || btnEl.dataset.labelOriginal || btnEl.textContent.trim();
  btnEl.dataset.labelOriginal = labelOriginal;
  if (btnEl._feedbackTimer) clearTimeout(btnEl._feedbackTimer);
  btnEl.textContent = textoFeedback;
  btnEl.classList.add("!bg-emerald-600", "!text-white", "!border-emerald-600");
  btnEl._feedbackTimer = setTimeout(() => {
    btnEl.textContent = labelOriginal;
    btnEl.classList.remove("!bg-emerald-600", "!text-white", "!border-emerald-600");
  }, duracaoMs);
}

function copiarTextoSimplesCompartilhar(texto, onSuccess) {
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

function copiarItemCompartilhar(itemKey, tipo, btnEl) {
  const item = _itensRenderizadosCompartilhar[itemKey];
  if (!item) return;
  const texto = tipo === "status" ? item.copy_status : item.copy_whatsapp;
  const rotuloOriginal = tipo === "status" ? "💬 Copiar Frase Status" : "📋 Copiar Copy WhatsApp";
  copiarTextoSimplesCompartilhar(texto, () => {
    if (typeof registrarClique === "function") {
      registrarClique("compartilhar_copiar_" + tipo, item.id);
    }
    feedbackBotaoCompartilhar(btnEl, "✅ Copiado!", rotuloOriginal);
  });
}

async function acionarCompartilharNativo(itemKey, btnEl) {
  const item = _itensRenderizadosCompartilhar[itemKey];
  if (!item) return;
  const rotuloOriginal = item.imagem_status ? "📲 Compartilhar c/ Imagem" : "📲 Compartilhar";

  const executarFallbackWhatsApp = () => {
    copiarTextoSimplesCompartilhar(item.copy_whatsapp, () => {});
    feedbackBotaoCompartilhar(btnEl, "✅ Pronto para compartilhar", rotuloOriginal, 2500);
    if (typeof registrarClique === "function") {
      registrarClique("compartilhar_fallback_wa", item.id);
    }
    const waUrl = "https://wa.me/?text=" + encodeURIComponent(item.copy_whatsapp);
    window.open(waUrl, "_blank", "noopener,noreferrer");
  };

  if (typeof navigator === "undefined" || typeof navigator.share !== "function") {
    executarFallbackWhatsApp();
    return;
  }

  try {
    let sharePayload = {
      title: item.titulo,
      text: item.copy_status || item.copy_whatsapp,
      url: item.url_destino || "https://alletechstore.com.br"
    };

    if (item.imagem_status && typeof File === "function") {
      try {
        const resp = await fetch(item.imagem_status);
        if (resp.ok) {
          const blob = await resp.blob();
          const mimeType = blob.type || "image/jpeg";
          const file = new File([blob], `allestore-${item.id}.jpg`, { type: mimeType });
          if (typeof navigator.canShare === "function" && navigator.canShare({ files: [file] })) {
            sharePayload = {
              title: item.titulo,
              text: item.copy_status,
              url: item.url_destino || "https://alletechstore.com.br",
              files: [file]
            };
          } else {
            executarFallbackWhatsApp();
            return;
          }
        }
      } catch (imgErr) {
        executarFallbackWhatsApp();
        return;
      }
    }

    await navigator.share(sharePayload);
    if (typeof registrarClique === "function") {
      registrarClique("compartilhar_webshare", item.id);
    }
    feedbackBotaoCompartilhar(btnEl, "✅ Pronto para compartilhar", rotuloOriginal, 2500);
  } catch (err) {
    if (err && err.name === "AbortError") {
      return;
    }
    executarFallbackWhatsApp();
  }
}

function renderizarCardItemCompartilhar(item) {
  const itemKey = item.id;
  _itensRenderizadosCompartilhar[itemKey] = item;

  const isProduto = item.tipo === "produto";
  const temPreco = isProduto && typeof item.preco_atual === "number";
  const precoDeFmt = item.preco_antigo ? formatarMoedaBRCompartilhar(item.preco_antigo) : "";
  const precoPorFmt = temPreco ? formatarMoedaBRCompartilhar(item.preco_atual) : "";

  const borderClass = isProduto
    ? "border-2 border-emerald-500/50 dark:border-brand-yellow/60 bg-gradient-to-br from-emerald-50/90 via-white to-amber-50/70 dark:from-slate-900 dark:via-slate-900 dark:to-emerald-950/60 shadow-md"
    : "border border-slate-200 dark:border-slate-700/80 bg-white dark:bg-slate-900/90 shadow-sm";

  const labelShare = item.imagem_status ? "📲 Compartilhar c/ Imagem" : "📲 Compartilhar";

  return `
    <article class="rounded-2xl ${borderClass} p-4 space-y-3 min-w-0">
      <div class="flex flex-wrap items-center justify-between gap-2">
        <span class="inline-flex items-center gap-1 text-[11px] font-black uppercase tracking-wider px-2.5 py-1 rounded-full bg-slate-900 text-brand-yellow dark:bg-brand-yellow/20 dark:text-brand-yellow">
          ⏰ ${escaparHtmlCompartilhar(item.horario)}
        </span>
        ${item.selo ? `
          <span class="text-[10px] font-extrabold uppercase tracking-wide px-2.5 py-1 rounded-full bg-emerald-100 text-emerald-900 dark:bg-emerald-500/20 dark:text-emerald-300">
            ${escaparHtmlCompartilhar(item.selo)}
          </span>
        ` : ""}
      </div>

      <div class="flex items-start gap-3">
        ${item.imagem_status ? `
          <img
            src="${escaparHtmlCompartilhar(item.imagem_status)}"
            alt="${escaparHtmlCompartilhar(item.titulo)}"
            loading="lazy"
            class="w-16 h-24 shrink-0 object-cover rounded-xl border border-slate-200 dark:border-slate-700 shadow-sm bg-slate-900" />
        ` : ""}
        <div class="min-w-0 flex-1 space-y-1">
          <h4 class="text-sm font-black text-slate-900 dark:text-white leading-snug">
            ${escaparHtmlCompartilhar(item.titulo)}
          </h4>
          ${item.subtitulo ? `
            <p class="text-[11px] font-medium text-slate-600 dark:text-slate-300 leading-snug">
              ${escaparHtmlCompartilhar(item.subtitulo)}
            </p>
          ` : ""}
          ${temPreco ? `
            <div class="flex flex-wrap items-baseline gap-2 pt-0.5">
              ${precoDeFmt ? `<span class="text-xs text-slate-400 line-through">${escaparHtmlCompartilhar(precoDeFmt)}</span>` : ""}
              <span class="text-base font-black text-emerald-700 dark:text-brand-yellow">${escaparHtmlCompartilhar(precoPorFmt)}</span>
              ${item.parcelamento ? `<span class="text-[11px] font-semibold text-slate-600 dark:text-slate-300">(${escaparHtmlCompartilhar(item.parcelamento)})</span>` : ""}
            </div>
          ` : ""}
        </div>
      </div>

      <div class="space-y-2">
        <div class="rounded-xl bg-slate-50 dark:bg-slate-950/70 border border-slate-200/90 dark:border-slate-800 p-3 text-xs leading-relaxed text-slate-700 dark:text-slate-200 whitespace-pre-line break-words max-h-36 overflow-y-auto">
          ${escaparHtmlCompartilhar(item.copy_whatsapp)}
        </div>
        <div class="rounded-xl bg-amber-50/80 dark:bg-slate-950/50 border border-amber-200/80 dark:border-slate-800 px-3 py-2 text-[11px] leading-relaxed text-slate-700 dark:text-slate-300 break-words">
          <span class="font-extrabold text-amber-800 dark:text-brand-yellow">Status:</span>
          ${escaparHtmlCompartilhar(item.copy_status)}
        </div>
      </div>

      <div class="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-0.5">
        <button
          type="button"
          onclick="copiarItemCompartilhar('${escaparHtmlCompartilhar(itemKey)}', 'whatsapp', this)"
          class="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-xl text-xs font-extrabold border border-slate-300 dark:border-slate-600 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-900 dark:text-white transition">
          📋 Copiar Copy WhatsApp
        </button>
        <button
          type="button"
          onclick="copiarItemCompartilhar('${escaparHtmlCompartilhar(itemKey)}', 'status', this)"
          class="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-xl text-xs font-extrabold border border-amber-300 dark:border-brand-yellow/40 bg-amber-100/80 hover:bg-amber-200/80 dark:bg-brand-yellow/15 dark:hover:bg-brand-yellow/25 text-amber-950 dark:text-brand-yellow transition">
          💬 Copiar Frase Status
        </button>
        <button
          type="button"
          onclick="acionarCompartilharNativo('${escaparHtmlCompartilhar(itemKey)}', this)"
          class="sm:col-span-2 w-full inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 rounded-xl text-xs font-extrabold bg-green-600 hover:bg-green-500 text-white shadow-sm transition">
          ${labelShare}
        </button>
      </div>
    </article>
  `;
}

async function renderizarCentralCompartilhamentos() {
  const container = document.getElementById("shareHubLista");
  if (!container) return;

  _itensRenderizadosCompartilhar = {};
  const mostrarDias = isModoAdminCompartilhar();
  const produtosCatalogo = await obterProdutosParaCompartilhar();

  const blocosHtml = BLOCOS_COMPARTILHAMENTO.map((bloco) => {
    const cardsHtml = bloco.itens
      .filter((item) => item.ativo === true)
      .map((item) => hidratarItemComCatalogo(item, produtosCatalogo))
      .filter(Boolean)
      .map((item) => renderizarCardItemCompartilhar(item))
      .join("");

    if (!cardsHtml) return "";

    return `
      <section class="space-y-2.5" aria-label="${escaparHtmlCompartilhar(bloco.titulo)}">
        <div class="flex flex-col gap-0.5 px-1">
          <div class="flex items-center gap-2">
            <span class="inline-flex items-center px-2 py-0.5 rounded-md text-[10px] font-black uppercase tracking-wider ${bloco.corBadge}">
              ${escaparHtmlCompartilhar(bloco.horarioTitulo)}
            </span>
            <h3 class="text-xs sm:text-sm font-black uppercase tracking-wide text-slate-900 dark:text-white">
              ${escaparHtmlCompartilhar(bloco.titulo.replace(/^[\d:h]+\s*•\s*/i, ""))}
            </h3>
          </div>
          <p class="text-[11px] text-slate-500 dark:text-slate-400">
            ${escaparHtmlCompartilhar(bloco.subtitulo)}
          </p>
        </div>
        <div class="space-y-3">
          ${cardsHtml}
        </div>
      </section>
    `;
  }).filter(Boolean).join("");

  const publicacoesHtml = PUBLICACOES_SEMANA.map((item, idx) => {
    const waHref = "https://wa.me/?text=" + encodeURIComponent(item.texto);
    const badgeDiaHtml = mostrarDias
      ? `<span class="inline-flex items-center gap-1.5 text-[11px] font-black uppercase tracking-wider px-2.5 py-1 rounded-full bg-amber-100 text-amber-900 dark:bg-brand-yellow/20 dark:text-brand-yellow">
            📅 ${escaparHtmlCompartilhar(item.dia)}
          </span>`
      : "";
    return `
      <article class="rounded-2xl border border-slate-200 dark:border-slate-700/80 bg-white dark:bg-slate-900/90 p-4 shadow-sm space-y-3 min-w-0">
        <div class="flex flex-wrap items-center justify-between gap-2">
          ${badgeDiaHtml}
          <span class="text-xs font-extrabold text-slate-800 dark:text-slate-100 truncate">
            ${escaparHtmlCompartilhar(item.tema)}
          </span>
        </div>

        <div class="rounded-xl bg-slate-50 dark:bg-slate-950/70 border border-slate-200/80 dark:border-slate-800 p-3 text-xs leading-relaxed text-slate-700 dark:text-slate-200 whitespace-pre-line break-words max-h-40 overflow-y-auto">
          ${escaparHtmlCompartilhar(item.texto)}
        </div>

        <div class="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-0.5">
          <button
            type="button"
            onclick="copiarTextoCompartilhamento(${idx}, this)"
            class="w-full inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 rounded-xl text-xs font-extrabold border border-slate-300 dark:border-slate-600 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-900 dark:text-white transition">
            📋 Copiar Texto
          </button>
          <a
            href="${waHref}"
            target="_blank"
            rel="noopener noreferrer"
            onclick="if (typeof registrarClique === 'function') registrarClique('compartilhar_wa', '${escaparHtmlCompartilhar(item.dia)}')"
            class="w-full inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 rounded-xl text-xs font-extrabold bg-green-600 hover:bg-green-500 text-white shadow-sm transition">
            📲 Enviar no WhatsApp
          </a>
        </div>
      </article>
    `;
  }).join("");

  const gradeSemanalHtml = `
    <details class="rounded-2xl border border-slate-200 dark:border-slate-700/80 bg-white/70 dark:bg-slate-900/60 p-3">
      <summary class="cursor-pointer select-none text-xs font-extrabold text-slate-700 dark:text-slate-200 flex items-center justify-between">
        <span>📅 Mais publicações prontas da semana (${PUBLICACOES_SEMANA.length})</span>
        <span class="text-[11px] text-slate-400">Expandir ▾</span>
      </summary>
      <div class="space-y-3 mt-3">
        ${publicacoesHtml}
      </div>
    </details>
  `;

  container.innerHTML = blocosHtml + gradeSemanalHtml;
}

function copiarTextoCompartilhamento(idx, btnEl) {
  const item = PUBLICACOES_SEMANA[idx];
  if (!item) return;

  copiarTextoSimplesCompartilhar(item.texto, () => {
    if (typeof registrarClique === "function") {
      registrarClique("compartilhar_copiar", item.dia);
    }
    feedbackBotaoCompartilhar(btnEl, "✅ Copiado!", "📋 Copiar Texto");
  });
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
    // Silencioso caso bloqueado pelo navegador
  }
  document.body.removeChild(ta);
}

function abrirCentralCompartilhamentos() {
  const modal = document.getElementById("shareHubModal");
  if (!modal) return;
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
