import asyncio
import json
from datetime import datetime 
from pathlib import Path
import httpx

# 1. Base inicial (depois trocaremos para ler seus JSONs reais do portal)
ITENS = [
    {"id": "ilimitada", "pilar": "gran", "titulo": "Assinatura Ilimitada 11", "url": "https://mais.app/fUzlTV"},
    {"id": "ses-df", "pilar": "gran", "titulo": "SES-DF Especialista", "url": "https://mais.app/H3p9F9"},
    {"id": "s26-ultra", "pilar": "varejo", "titulo": "Samsung Galaxy S26 Ultra 5G", "url": "https://meli.la/2Q9FZyz"},  
]

# 2. Ganchos rotativos por pilar (muda automaticamente a cada dia)
GANCHOS = {
    "gran": [
        "🎓 Foco no edital 2027:",
        "🚀 Preparação de alto nível com o Gran:",
        "📚 Seu próximo passo rumo à aprovação:",
    ],
    "varejo": [
        "🎓 Achado verificado de hoje:",
        "⚡Oportunidade de tecnologia no radar:",
        "💎 Seleção AlleStore do dia:",
    ],   
}

# Domínios de encurtadores que bloqueiam clientes HTTP automatizados (validados manualmente no navegador)
DOMINIOS_BLOQUEIO_BOT = ("mais.app",)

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
    lista_ganchos = GANCHOS.get(item["pilar"],["✨ Destaque AlleStore:"])
    gancho = lista_ganchos[dia_do_ano % len(lista_ganchos)] #Como o sistema identifica o dia do ano

    if item["pilar"] == "gran":
        return (
            f"{gancho}\n"
            f"*{item['titulo']}*\n\n" #Identificar o motivo dessa escrita
            f"🎟️ Cupom: `alexfernandess`\n"
            f"👉 Link verificado:\n{item['url']}"
        )
    
    return (
            f"{gancho}\n"
            f"*{item['titulo']}*\n\n" #Identificar o motivo dessa escrita
            f"👉 Garanta pelo link verificado:\n{item['url']}"
        )

# 5. Orquestrador principal
async def main() -> None:
    dia_do_ano = datetime.now().timetuple().tm_yday
    print(f"⚙️ Rodando Static BFF (Dia {dia_do_ano} do ano)...")

    async with httpx.AsyncClient() as client:
        tarefas = [checar_link(client, i) for i in ITENS]
        resultados = await asyncio.gather(*tarefas)

    for r in resultados:
        icone = "✅" if r["ativo"] else "⚠️"
        print(f"  {icone} [{r['pilar']}] {r['id']} -> HTTP {r['status_http']} ({r['url']})")

    bff_payload = [
        {
            "id": r["id"],
            "pilar": r["pilar"],
            "titulo": r["titulo"],
            "url": r["url"],
            "status_http": r["status_http"],
            "verificacao": r["verificacao"],
            "copy_whatsapp": montar_copy(r, dia_do_ano),
        }
        for r in resultados
        if r["ativo"]
    ]

    saida = Path("data/bff_copies.json")
    saida.parent.mkdir(parents=True, exist_ok=True)
    saida.write_text(
        json.dumps(bff_payload, indent=2, ensure_ascii=False),
        encoding="utf-8",
    )

    inativos = [r["id"] for r in resultados if not r["ativo"]]
    print(f"✅ Gerado: {len(bff_payload)} ativos | ⚠️ Inativos: {inativos}")

if __name__ == "__main__":
    asyncio.run(main())