import asyncio
import json
from datetime import datetime
from pathlib import Path
import httpx

ROOT_DIR = Path(__file__).resolve().parent.parent
SAIDA_BFF = ROOT_DIR / "data" / "bff_copies.json"
PRODUTOS_JSON = ROOT_DIR / "produtos.json"
FALLBACK_IMAGEM_PORTAL = Path("assets/geral/alle-store-produtos.png").as_posix()

# 1. Base de itens monitorados pelo Static BFF (caminhos relativos em assets/...)
ITENS = [
    {
        "id": "beleza-autocuidado",
        "pilar": "beleza",
        "titulo": "Beleza & Autocuidado (a partir de R$ 29)",
        "url": "https://alletechstore.com.br",
        "image_url": Path("assets/publicacoes/beleza-autocuidado.jpg").as_posix(),
    },
    {
        "id": "ilimitada",
        "pilar": "gran",
        "titulo": "Assinatura Ilimitada 11",
        "url": "https://mais.app/fUzlTV",
        "image_url": Path("assets/geral/Alle Tech - Gran.jpeg").as_posix(),
    },
    {
        "id": "ses-df",
        "pilar": "gran",
        "titulo": "SES-DF Especialista",
        "url": "https://mais.app/H3p9F9",
        "image_url": Path("assets/geral/Alle Tech - Gran.jpeg").as_posix(),
    },
    {
        "id": "s26-ultra",
        "pilar": "varejo",
        "titulo": "Samsung Galaxy S26 Ultra 5G",
        "url": "https://meli.la/2Q9FZyz",
        "image_url": "",
    },
]

# 2. Ganchos rotativos por pilar (muda automaticamente a cada dia)
GANCHOS = {
    "beleza": [
        "💄 Especial Beleza & Autocuidado a partir de R$ 29:",
        "✨ Presentes femininos verificados na AlleStore:",
        "🌸 Curadoria especial de Beleza & Autocuidado:",
    ],
    "gran": [
        "🎓 Foco no edital 2027:",
        "🚀 Preparação de alto nível com o Gran:",
        "📚 Seu próximo passo rumo à aprovação:",
    ],
    "varejo": [
        "🔥 Achado verificado de hoje:",
        "⚡ Oportunidade de tecnologia no radar:",
        "💎 Seleção AlleStore do dia:",
    ],
}

# Domínios de encurtadores que bloqueiam clientes HTTP automatizados (validados manualmente no navegador)
DOMINIOS_BLOQUEIO_BOT = ("mais.app",)


def normalizar_caminho_relativo(caminho: str) -> str:
    limpo = str(caminho or "").strip().replace("\\", "/")
    if not limpo:
        return ""
    if limpo.startswith(("http://", "https://")):
        return limpo
    return Path(limpo.lstrip("./")).as_posix()


def carregar_imagens_customizadas_existentes() -> dict[str, str]:
    """Preserva artes customizadas (ex.: assets/publicacoes/...) já vinculadas no bff_copies.json."""
    mapa: dict[str, str] = {}
    if not SAIDA_BFF.exists():
        return mapa
    try:
        dados = json.loads(SAIDA_BFF.read_text(encoding="utf-8"))
        if isinstance(dados, list):
            for entry in dados:
                if not isinstance(entry, dict):
                    continue
                item_id = str(entry.get("id") or "").strip()
                img = normalizar_caminho_relativo(entry.get("image_url") or entry.get("imagem") or "")
                if item_id and img and img.startswith("assets/publicacoes/"):
                    mapa[item_id] = img
    except Exception:
        pass
    return mapa


def carregar_mapa_imagens_catalogo() -> dict[str, str]:
    """Lê produtos.json para usar a imagem do produto como fallback automático."""
    mapa: dict[str, str] = {}
    if not PRODUTOS_JSON.exists():
        return mapa
    try:
        produtos = json.loads(PRODUTOS_JSON.read_text(encoding="utf-8"))
        if isinstance(produtos, list):
            for p in produtos:
                if not isinstance(p, dict):
                    continue
                img = normalizar_caminho_relativo(p.get("imagem_card") or p.get("imagem") or "")
                if not img:
                    continue
                if p.get("id"):
                    mapa[str(p["id"]).strip()] = img
                if p.get("link"):
                    mapa[str(p["link"]).strip()] = img
    except Exception:
        pass
    return mapa


def resolver_image_url(item: dict, custom_existentes: dict[str, str], catalogo_imgs: dict[str, str]) -> str:
    candidatos = [
        custom_existentes.get(item["id"], ""),
        normalizar_caminho_relativo(item.get("image_url") or item.get("imagem") or ""),
        catalogo_imgs.get(item["id"], ""),
        catalogo_imgs.get(item.get("url", ""), ""),
    ]
    for cand in candidatos:
        if not cand:
            continue
        if cand.startswith(("http://", "https://")):
            return cand
        if (ROOT_DIR / cand).exists():
            return Path(cand).as_posix()
    return FALLBACK_IMAGEM_PORTAL


# 3. Checagem assíncrona de estabilidade do link
async def checar_link(client: httpx.AsyncClient, item: dict) -> dict:
    headers = {
        "User-Agent": (
            "Mozilla/5.0 (Windows NT 10.0; Win64; x64) "
            "AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36"
        )
    }
    try:
        resp = await client.head(item["url"], headers=headers, follow_redirects=True, timeout=10.0)
        status = resp.status_code
        if status in (403, 405):
            resp_get = await client.get(item["url"], headers=headers, follow_redirects=True, timeout=10.0)
            status = resp_get.status_code
    except httpx.RequestError:
        status = 0

    bloqueado_por_bot = any(d in item["url"] for d in DOMINIOS_BLOQUEIO_BOT) and status in (403, 404)
    ativo = (200 <= status < 400) or bloqueado_por_bot
    return {
        **item,
        "status_http": status,
        "verificacao": "manual_navegador" if bloqueado_por_bot else ("http_ok" if ativo else "inativo"),
        "ativo": ativo,
    }


# 4. Monta a copy escolhendo o gancho pelo dia do ano (tm_yday)
def montar_copy(item: dict, dia_do_ano: int) -> str:
    lista_ganchos = GANCHOS.get(item["pilar"], ["✨ Destaque AlleStore:"])
    gancho = lista_ganchos[dia_do_ano % len(lista_ganchos)]

    if item["pilar"] == "gran":
        return (
            f"{gancho}\n"
            f"*{item['titulo']}*\n\n"
            f"🎟️ Cupom: `alexfernandess`\n"
            f"👉 Link verificado:\n{item['url']}"
        )

    if item["pilar"] == "beleza":
        return (
            f"{gancho}\n"
            f"*{item['titulo']}*\n\n"
            f"✨ Seleção especial com Fran by Franciny Ehlke, Perfume Yara, Eudora Siàge e L'Oréal!\n"
            f"👉 Confira no portal AlleStore:\n{item['url']}"
        )

    return (
        f"{gancho}\n"
        f"*{item['titulo']}*\n\n"
        f"👉 Garanta pelo link verificado:\n{item['url']}"
    )


# 5. Orquestrador principal
async def main() -> None:
    dia_do_ano = datetime.now().timetuple().tm_yday
    print(f"⚙️ Rodando Static BFF (Dia {dia_do_ano} do ano)...")

    custom_existentes = carregar_imagens_customizadas_existentes()
    catalogo_imgs = carregar_mapa_imagens_catalogo()

    async with httpx.AsyncClient() as client:
        tarefas = [checar_link(client, i) for i in ITENS]
        resultados = await asyncio.gather(*tarefas)

    for r in resultados:
        icone = "✅" if r["ativo"] else "⚠️"
        print(f"  {icone} [{r['pilar']}] {r['id']} -> HTTP {r['status_http']} ({r['url']})")

    bff_payload = []
    for r in resultados:
        if not r["ativo"]:
            continue
        img_rel = resolver_image_url(r, custom_existentes, catalogo_imgs)
        bff_payload.append(
            {
                "id": r["id"],
                "pilar": r["pilar"],
                "titulo": r["titulo"],
                "url": r["url"],
                "image_url": img_rel,
                "status_http": r["status_http"],
                "verificacao": r["verificacao"],
                "copy_whatsapp": montar_copy(r, dia_do_ano),
            }
        )

    SAIDA_BFF.parent.mkdir(parents=True, exist_ok=True)
    SAIDA_BFF.write_text(
        json.dumps(bff_payload, indent=2, ensure_ascii=False) + "\n",
        encoding="utf-8",
    )

    inativos = [r["id"] for r in resultados if not r["ativo"]]
    print(f"✅ Gerado: {len(bff_payload)} ativos | ⚠️ Inativos: {inativos}")


if __name__ == "__main__":
    asyncio.run(main())
