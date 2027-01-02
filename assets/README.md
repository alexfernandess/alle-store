# Padrão Oficial de Organização de Mídia — AlleTechStore

Este guia documenta a arquitetura **Domain-Driven Assets** (Mídia Organizada por Domínio de Negócio) e as regras de **Git Hygiene & LGPD** adotadas no portal `alletechstore.com.br`.

> **Por que seguir este padrão?**
> O portal é publicado via **GitHub Pages (Linux *case-sensitive*)**. Tudo o que está dentro de `assets/` vai para a internet pública e permanece no histórico do Git. Separar produção de rascunho mantém o site rápido, os links estáveis e o repositório seguro.

---

## 1. Estrutura de Pastas (Fonte Única de Verdade)

```text
alletechstore/
├── .inbox/                       # 🔒 IGNORADO NO GIT (.gitignore)
│   ├── temp/                     # Prints crus, testes de imagem e rascunhos
│   ├── referencias/              # Manuais internos de afiliados, PDFs de estudo
│   └── documentos-privados/      # Contratos preenchidos, autorizações com dados pessoais (LGPD)
│
└── assets/                       # 🌐 APENAS MÍDIA FINAL DE PRODUÇÃO (ZERO ARQUIVOS SOLTOS NA RAIZ)
    ├── geral/                    # Marca global: logos, avatares Alle Tech, fallback e QR Codes
    ├── produtos/                 # Fotos dos produtos ativos em produtos.json (relação 1:1 auditada)
    ├── campanhas/                # Banners sazonais da Home (ex: hero-ferias-reveillon.jpg)
    ├── publicacoes/              # Artes finais p/ WhatsApp e Instagram (prefixo YYYY-MM-DD-tema.jpg)
    ├── parceiros/                # Logos e fotos da Rede de Amigos / Serviços DF
    ├── anuncios/                 # Classificados verificados (1 subpasta por item: anuncios/<slug>/)
    ├── imoveis/                  # Empreendimentos e imóveis (1 subpasta por imóvel: imoveis/<slug>/)
    └── ofertas/                  # Acervo legado referenciado pela Central de Compartilhamento
```

---

## 2. Padrão Exclusivo para Imóveis (`assets/imoveis/<slug>/`)

Cada imóvel ou empreendimento deve possuir sua própria pasta em `kebab-case`:

```text
assets/imoveis/
└── residencial-exemplo-aguas-claras/
    ├── capa.webp                 # Foto principal da fachada/sala (otimizada)
    ├── apresentacao.pdf          # Material comercial público (SEM dados pessoais/contratos!)
    └── fotos/
        ├── 01-fachada.webp
        ├── 02-sala.webp
        └── 03-cozinha.webp
```

> ⚠️ **Regra LGPD (Privacidade Obrigatória):** **NUNCA** salve contratos preenchidos, autorizações de venda assinadas, CPFs, telefones pessoais ou documentos de proprietários dentro de `assets/`. Esses arquivos devem ficar exclusivamente em `.inbox/documentos-privados/` (ignorado pelo `.gitignore`).

---

## 3. Convenções de Nomenclatura & Performance Web

1. **`kebab-case` estrito:** apenas letras minúsculas, números e hífens (`-`).
   - ✅ `samsung-galaxy-a17-256gb-azul.webp`, `2027-01-02-ofertas-do-dia.jpg`
   - ❌ `Foto Final (2).JPEG`, `Residencial - Morada Nova.pdf` *(espaços e acentos geram `%20` / `%C3%A7` e quebram em servidores Linux)*.
2. **Formatos recomendados (Core Web Vitals):**
   - **Fotos de catálogo e imóveis:** `.webp` (ideal `< 150 KB`) ou `.jpg` otimizado (`< 300 KB`).
   - **Ícones e vetores:** `.svg`.
   - **Vídeos / PDFs pesados (> 5 MB):** evitar acumular arquivos gigantes no Git; quando possível, comprimir ou hospedar em nuvem (Google Drive / Cloudflare R2).
3. **Validação contínua:** antes de qualquer `git push`, rode `node scripts/validar_ofertas.mjs` para garantir 0 imagens quebradas, 0 imagens órfãs em `assets/produtos/` e 0 exposições de LGPD.
