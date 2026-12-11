#!/usr/bin/env python3
"""
extrair_ofertas.py — Extrator Seguro de Garimpo e Ofertas da Alle Store
(versão corrigida e unificada a partir de extrair_garimpo.py)

Funcionalidades:
1. Higieniza o arquivo de entrada (padrão: `links_natal.txt`):
   - Ignora linhas vazias, comentários (`#`) e URLs fora de `mercadolivre.com.br` / `meli.la`.
   - Remove duplicatas pelo código do produto (`MLB`/`MLBU`) preservando a ordem.
   - Remove parâmetros/tokens de sessão (`?` e `#`) de URLs longas do Mercado Livre.
2. Faz leitura pública segura (`requests` + `BeautifulSoup`, sem perfil logado)
   com pausa de 2.5s entre requisições.
3. Gera:
   - `novos_produtos.json`: objetos no schema do `produtos.json` atual
     (com `"link": "PENDENTE_MELI_LA"` para URLs longas ou mantendo o próprio
     link quando a entrada já for `https://meli.la/...`).
   - `para_gerar_melila.txt`: URLs limpas, uma por linha, na mesma ordem.
   - `resumo_garimpo.csv`: planilha resumo (status, categoria, título, preços, desconto, nota).

Uso no ambiente virtual (venv):
  .\\venv\\Scripts\\python.exe extrair_ofertas.py
  .\\venv\\Scripts\\python.exe extrair_ofertas.py --entrada links_melila.txt
  .\\venv\\Scripts\\python.exe extrair_ofertas.py --limite 5
"""

from __future__ import annotations

import argparse
import csv
import json
import re
import time
import unicodedata
from pathlib import Path
from typing import Any
from urllib.parse import urlparse

import requests
from bs4 import BeautifulSoup


BASE_DIR = Path(__file__).resolve().parent
ARQUIVO_ENTRADA_PADRAO = BASE_DIR / "links_natal.txt"
ARQUIVO_JSON_SAIDA = BASE_DIR / "novos_produtos.json"
ARQUIVO_LINKS_SAIDA = BASE_DIR / "para_gerar_melila.txt"
ARQUIVO_CSV_SAIDA = BASE_DIR / "resumo_garimpo.csv"

INTERVALO_SEGUNDOS = 2.5
TIMEOUT_SEGUNDOS = 15

HEADERS = {
    "User-Agent": (
        "Mozilla/5.0 (Windows NT 10.0; Win64; x64) "
        "AppleWebKit/537.36 (KHTML, like Gecko) "
        "Chrome/131.0.0.0 Safari/537.36"
    ),
    "Accept": "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
    "Accept-Language": "pt-BR,pt;q=0.9,en-US;q=0.8,en;q=0.7",
}

HORARIOS_PADRAO = ["09:30", "12:00", "14:00", "15:30", "18:30", "20:30", "21:00"]

STOPWORDS = {
    "para", "com", "sem", "por", "dos", "das", "uma", "uns", "umas",
    "que", "mais", "novo", "nova", "original", "cor", "cores", "ate",
    "mercado", "livre", "unidade", "unidades", "modelo", "marca",
}


def remover_acentos(texto: str) -> str:
    nfkd = unicodedata.normalize("NFKD", texto or "")
    return "".join(c for c in nfkd if not unicodedata.combining(c))


def gerar_slug(titulo: str) -> str:
    limpo = remover_acentos(titulo.lower())
    limpo = re.sub(r"[^a-z0-9\s]", " ", limpo)
    partes = limpo.split()[:9]
    return "ml-" + "-".join(partes) if partes else "ml-produto"


def formatar_brl(valor: float) -> str:
    return f"{valor:,.2f}".replace(",", "X").replace(".", ",").replace("X", ".")


def separar_reais_centavos(valor: float) -> tuple[str, str]:
    reais, centavos = formatar_brl(valor).split(",")
    return reais, centavos


def parse_float_brl(texto: str) -> float | None:
    if not texto:
        return None
    limpo = re.sub(r"[^\d,\.]", "", texto.strip())
    if not limpo:
        return None
    if "," in limpo:
        limpo = limpo.replace(".", "").replace(",", ".")
    else:
        partes = limpo.split(".")
        if len(partes) > 1 and len(partes[-1]) == 3:
            limpo = limpo.replace(".", "")
    try:
        val = float(limpo)
        return val if val > 0 else None
    except ValueError:
        return None


def extrair_chave_produto(url_limpa: str) -> str:
    m = re.search(r"/(?:p|up)/(MLBU?\d+)", url_limpa, re.IGNORECASE)
    if m:
        return m.group(1).upper()
    m = re.search(r"(MLB-\d+)", url_limpa, re.IGNORECASE)
    if m:
        return m.group(1).replace("-", "").upper()
    return url_limpa.lower()


def limpar_url_ml(linha: str) -> str | None:
    texto = linha.strip()
    if not texto or texto.startswith("#"):
        return None
    url_base = re.split(r"[?#]", texto, maxsplit=1)[0].strip()
    try:
        parsed = urlparse(url_base)
    except ValueError:
        return None

    host = (parsed.hostname or "").lower()
    if parsed.scheme not in ("http", "https"):
        return None
    permitido = (
        host == "mercadolivre.com.br"
        or host.endswith(".mercadolivre.com.br")
        or host == "meli.la"
    )
    return url_base if permitido else None


def carregar_links_higienizados(caminho: Path) -> tuple[list[str], dict[str, int]]:
    linhas = caminho.read_text(encoding="utf-8").splitlines()
    vistos: set[str] = set()
    urls_limpas: list[str] = []
    stats = {
        "total_linhas": len(linhas),
        "ignoradas_vazias_ou_comentarios": 0,
        "ignoradas_fora_ml": 0,
        "duplicadas_removidas": 0,
    }

    for raw in linhas:
        s = raw.strip()
        if not s or s.startswith("#"):
            stats["ignoradas_vazias_ou_comentarios"] += 1
            continue
        url_limpa = limpar_url_ml(s)
        if not url_limpa:
            stats["ignoradas_fora_ml"] += 1
            continue
        chave = extrair_chave_produto(url_limpa)
        if chave in vistos:
            stats["duplicadas_removidas"] += 1
            continue
        vistos.add(chave)
        urls_limpas.append(url_limpa)

    return urls_limpas, stats


def titulo_fallback_da_url(url_limpa: str) -> str:
    path = urlparse(url_limpa).path.strip("/")
    if not path or urlparse(url_limpa).hostname == "meli.la":
        return ""
    segmento = path.split("/")[0]
    segmento = re.sub(r"^MLB-\d+-", "", segmento, flags=re.IGNORECASE)
    segmento = re.sub(r"-_JM$", "", segmento, flags=re.IGNORECASE)
    palavras = [p for p in segmento.split("-") if p]
    return " ".join(palavras).title() if palavras else ""


def promover_imagem_alta_res(url: str) -> str:
    if not url:
        return ""
    url = url.strip()
    if "mlstatic.com" in url:
        url = re.sub(r"/D_Q_NP_", "/D_NQ_NP_2X_", url)
        url = re.sub(r"/D_NQ_NP_(?!2X_)", "/D_NQ_NP_2X_", url)
    return url


def sugerir_categorias(titulo: str, url_limpa: str = "") -> tuple[str, str]:
    """
    Retorna (categoriaSugerida, categoria_vitrine):
      - categoriaSugerida em {'Natal', 'Casa', 'Tech', 'Infantil', 'Saúde'}
      - categoria_vitrine compatível com os filtros de index.html/js/app.js
    """
    t = remover_acentos(f"{titulo} {url_limpa}".lower())

    if any(p in t for p in ("panetone", "panettone", "chocotone", "natal", "pisca", "cascata", "lindt", "bauducco")):
        return "Natal", "natal"
    if any(p in t for p in ("infantil", "lego", "minecraft", "patinete", "caminhao", "dinossauro", "brinquedo", "crianca", "bebe")):
        return "Infantil", "presentes"
    if any(p in t for p in (
        "whey", "creatina", "proteina", "termogenico", "suplemento", "omega", "mega-3",
        "skincare", "protetor solar", "avene", "cicalfate", "principia", "massageador", "aparador"
    )):
        if any(p in t for p in ("whey", "creatina", "proteina", "termogenico", "suplemento", "omega", "mega-3")):
            return "Saúde", "suplementos"
        return "Saúde", "presentes"
    if any(p in t for p in (
        "iphone", "celular", "smartphone", "galaxy", "xiaomi", "smartwatch", "carregador",
        "fone", "bluetooth", "soundcore", "anker", "notebook", "monitor", "teclado", "mouse",
        "cadeira gamer", "ps5", "xbox", "smart tv", "qled", "tv ", "ssd", "pc "
    )):
        if any(p in t for p in ("iphone", "celular", "smartphone", "galaxy", "xiaomi", "smartwatch", "carregador", "fone", "bluetooth")):
            return "Tech", "mobile"
        return "Tech", "setup"
    if any(p in t for p in ("tenis", "camiseta", "calca", "meia", "top ", "chuteira", "bike", "bicicleta", "spinning", "bola", "futebol")):
        return "Infantil", "esporte"
    return "Casa", "casa"


def gerar_keywords(titulo: str, categoria: str, cat_sugerida: str) -> list[str]:
    palavras_brutas = re.findall(r"[a-zA-ZÀ-ÿ0-9]+", titulo.lower())
    kws: list[str] = []
    for p in palavras_brutas:
        sem_acento = remover_acentos(p)
        if len(sem_acento) >= 3 and sem_acento not in STOPWORDS:
            if p not in kws:
                kws.append(p)
            if sem_acento != p and sem_acento not in kws:
                kws.append(sem_acento)

    for extra in (categoria, remover_acentos(cat_sugerida.lower()), "presente", "natal"):
        if extra and extra not in kws:
            kws.append(extra)
    return kws[:18]


def extrair_preco_andes(elemento: Any) -> float | None:
    if not elemento:
        return None
    frac = elemento.select_one(".andes-money-amount__fraction")
    if not frac:
        return None
    reais = re.sub(r"[^\d]", "", frac.get_text(strip=True))
    cents_el = elemento.select_one(".andes-money-amount__cents")
    centavos = re.sub(r"[^\d]", "", cents_el.get_text(strip=True)) if cents_el else "00"
    if not reais:
        return None
    try:
        return float(f"{reais}.{centavos.zfill(2)}")
    except ValueError:
        return None


def analisar_json_ld(soup: BeautifulSoup) -> dict[str, Any]:
    dados: dict[str, Any] = {}
    for script in soup.find_all("script", type="application/ld+json"):
        conteudo = script.string or script.get_text()
        if not conteudo:
            continue
        try:
            obj = json.loads(conteudo)
        except json.JSONDecodeError:
            continue

        candidatos: list[Any] = []
        if isinstance(obj, list):
            candidatos.extend(obj)
        elif isinstance(obj, dict):
            if "@graph" in obj and isinstance(obj["@graph"], list):
                candidatos.extend(obj["@graph"])
            else:
                candidatos.append(obj)

        for item in candidatos:
            if not isinstance(item, dict):
                continue
            tipo = item.get("@type", "")
            if tipo == "Product" or (isinstance(tipo, list) and "Product" in tipo):
                if item.get("name"):
                    dados["titulo"] = str(item["name"]).strip()
                imagem = item.get("image")
                if isinstance(imagem, list) and imagem:
                    dados["imagem"] = str(imagem[0])
                elif isinstance(imagem, str):
                    dados["imagem"] = imagem

                offers = item.get("offers")
                if isinstance(offers, list) and offers:
                    offers = offers[0]
                if isinstance(offers, dict) and offers.get("price") is not None:
                    dados["preco"] = parse_float_brl(str(offers["price"]))

                rating = item.get("aggregateRating")
                if isinstance(rating, dict):
                    dados["nota"] = rating.get("ratingValue")
                    dados["avaliacoes"] = rating.get("ratingCount") or rating.get("reviewCount")
                return dados
    return dados


def extrair_produto(url: str, sessao: requests.Session) -> dict[str, Any]:
    resultado: dict[str, Any] = {
        "url_original": url,
        "status": "OK",
        "titulo": "",
        "preco": None,
        "preco_de": None,
        "desconto_pct": 0,
        "nota": None,
        "avaliacoes": None,
        "imagem": "",
    }

    try:
        resp = sessao.get(url, headers=HEADERS, timeout=TIMEOUT_SEGUNDOS, allow_redirects=True)
        resp.raise_for_status()
    except requests.RequestException as erro:
        resultado["status"] = f"ERRO_CONEXAO ({erro.__class__.__name__})"
        resultado["titulo"] = titulo_fallback_da_url(url)
        return resultado

    soup = BeautifulSoup(resp.text, "html.parser")

    # 1. Dados estruturados (JSON-LD)
    ld = analisar_json_ld(soup)
    resultado["titulo"] = ld.get("titulo", "")
    resultado["imagem"] = ld.get("imagem", "")
    resultado["preco"] = ld.get("preco")
    resultado["nota"] = ld.get("nota")
    resultado["avaliacoes"] = ld.get("avaliacoes")

    # 2. Complementos pelo HTML e Open Graph (inclusive links meli.la)
    og_title_el = soup.find("meta", attrs={"property": "og:title"})
    og_title_raw = (og_title_el.get("content") or "").strip() if og_title_el else ""

    if not resultado["titulo"]:
        h1 = soup.select_one("h1.ui-pdp-title")
        if h1 and h1.get_text(strip=True):
            resultado["titulo"] = h1.get_text(strip=True)
        elif og_title_raw:
            t_limpo = re.sub(r"\s*[-|]\s*R\$.*$", "", og_title_raw).strip()
            t_limpo = re.sub(r"\s*[-|]\s*Mercado\s*Livre.*$", "", t_limpo, flags=re.IGNORECASE).strip()
            if not re.search(r"perfil social|mercado livre", t_limpo, re.IGNORECASE):
                resultado["titulo"] = t_limpo

    if not resultado["imagem"]:
        img_el = soup.select_one("img.ui-pdp-gallery__figure__image")
        if img_el:
            resultado["imagem"] = img_el.get("data-zoom") or img_el.get("src") or ""
    if not resultado["imagem"]:
        og_img = soup.find("meta", attrs={"property": "og:image"})
        if og_img and og_img.get("content"):
            resultado["imagem"] = og_img["content"].strip()
    resultado["imagem"] = promover_imagem_alta_res(resultado["imagem"])

    # Preço riscado (De:)
    preco_anterior_el = soup.select_one("s.andes-money-amount--previous, .ui-pdp-price__original-value")
    resultado["preco_de"] = extrair_preco_andes(preco_anterior_el)

    # Preço atual
    if resultado["preco"] is None:
        meta_price = soup.find("meta", attrs={"itemprop": "price"})
        if meta_price and meta_price.get("content"):
            resultado["preco"] = parse_float_brl(meta_price["content"])
    if resultado["preco"] is None:
        bloco_preco = soup.select_one(".ui-pdp-price__second-line .andes-money-amount")
        resultado["preco"] = extrair_preco_andes(bloco_preco)
    if resultado["preco"] is None and og_title_raw:
        m_preco = re.search(r"R\$\s*([\d\.,]+)", og_title_raw)
        if m_preco:
            resultado["preco"] = parse_float_brl(m_preco.group(1))

    if not resultado["titulo"]:
        resultado["titulo"] = titulo_fallback_da_url(url) or "Produto Mercado Livre"

    # Verifica se faltou preço (ex.: verificação humana no ML)
    if resultado["preco"] is None:
        resultado["status"] = "VERIFICAR_MANUAL"
        return resultado

    # Calcula desconto real quando existe preço anterior maior
    if resultado["preco_de"] and resultado["preco_de"] > resultado["preco"]:
        pct = round((1 - (resultado["preco"] / resultado["preco_de"])) * 100)
        resultado["desconto_pct"] = max(pct, 0)
    else:
        resultado["preco_de"] = None

    return resultado


def montar_item_catalogo(dados: dict[str, Any], indice: int) -> dict[str, Any]:
    titulo = dados["titulo"]
    preco = dados["preco"]
    preco_de = dados["preco_de"]
    desconto_pct = dados["desconto_pct"]
    url_orig = dados["url_original"]
    cat_sugerida, categoria = sugerir_categorias(titulo, url_orig)

    eh_meli_la = urlparse(url_orig).hostname == "meli.la"
    link_final = url_orig if eh_meli_la else "PENDENTE_MELI_LA"

    item: dict[str, Any] = {
        "id": gerar_slug(titulo),
        "loja": "ml",
        "categoria": categoria,
        "categoriaSugerida": cat_sugerida,
        "preco": preco,
        "precoDe": "",
        "precoDeCentavos": "",
        "precoPor": formatar_brl(preco) if preco is not None else "",
        "desconto": "",
        "textoCupom": "Confira oferta no ML ›",
        "horarioDisparo": HORARIOS_PADRAO[indice % len(HORARIOS_PADRAO)],
    }

    if preco is not None and preco_de and preco_de > preco:
        reais_de, centavos_de = separar_reais_centavos(preco_de)
        item["precoDe"] = reais_de
        item["precoDeCentavos"] = centavos_de
        item["desconto"] = f"{desconto_pct}% OFF"
        alerta = f"De R$ {formatar_brl(preco_de)} por R$ {formatar_brl(preco)} ({desconto_pct}% OFF) no ML"
    elif preco is not None:
        alerta = f"R$ {formatar_brl(preco)} • Confira cupom e Pix no ML"
    else:
        alerta = "Confira preço e condições atualizadas no Mercado Livre"

    nota_txt = ""
    if dados.get("nota"):
        av = f" em {dados['avaliacoes']} avaliações" if dados.get("avaliacoes") else ""
        nota_txt = f"Nota {dados['nota']} ⭐{av}. "

    badge = f"{desconto_pct}% OFF 🔥" if desconto_pct >= 15 else f"Achado {cat_sugerida} ✨"
    badge_cor = "bg-red-600 text-white" if desconto_pct >= 30 else "bg-green-600 text-white"

    item.update({
        "keywords": gerar_keywords(titulo, categoria, cat_sugerida),
        "titulo": titulo,
        "badge": badge,
        "badgeCor": badge_cor,
        "opiniao": f"{nota_txt}Achado curado na categoria {cat_sugerida} — confira avaliações, frete e cupom ativo no Mercado Livre.",
        "alerta": alerta,
        "link": link_final,
        "imagem": dados["imagem"],
    })
    return item


def salvar_csv_resumo(caminho: Path, resultados: list[dict[str, Any]]) -> None:
    campos = [
        "status", "categoria_sugerida", "categoria_vitrine", "titulo",
        "preco", "preco_de", "desconto_pct", "nota", "avaliacoes",
        "imagem", "url_original",
    ]
    with caminho.open("w", encoding="utf-8-sig", newline="") as f:
        writer = csv.DictWriter(f, fieldnames=campos, delimiter=";")
        writer.writeheader()
        for r in resultados:
            cat_sug, cat_vit = sugerir_categorias(r["titulo"], r["url_original"])
            writer.writerow({
                "status": r["status"],
                "categoria_sugerida": cat_sug,
                "categoria_vitrine": cat_vit,
                "titulo": r["titulo"],
                "preco": formatar_brl(r["preco"]) if r["preco"] is not None else "",
                "preco_de": formatar_brl(r["preco_de"]) if r["preco_de"] is not None else "",
                "desconto_pct": f"{r['desconto_pct']}%" if r["desconto_pct"] else "",
                "nota": r.get("nota") or "",
                "avaliacoes": r.get("avaliacoes") or "",
                "imagem": r["imagem"],
                "url_original": r["url_original"],
            })


def main() -> None:
    parser = argparse.ArgumentParser(description="Extrator seguro de ofertas do Mercado Livre para a Alle Store.")
    parser.add_argument("--entrada", type=Path, default=ARQUIVO_ENTRADA_PADRAO, help="Arquivo de URLs (padrão: links_natal.txt)")
    parser.add_argument("--saida-json", type=Path, default=ARQUIVO_JSON_SAIDA, help="JSON de saída (padrão: novos_produtos.json)")
    parser.add_argument("--saida-links", type=Path, default=ARQUIVO_LINKS_SAIDA, help="Lista auxiliar para gerar meli.la")
    parser.add_argument("--saida-csv", type=Path, default=ARQUIVO_CSV_SAIDA, help="Resumo em CSV (padrão: resumo_garimpo.csv)")
    parser.add_argument("--delay", type=float, default=INTERVALO_SEGUNDOS, help="Pausa em segundos entre requisições (padrão: 2.5)")
    parser.add_argument("--limite", type=int, default=0, help="Processar apenas os N primeiros links (0 = todos)")
    args = parser.parse_args()

    if not args.entrada.exists():
        print(f"Crie o arquivo '{args.entrada}' com uma URL do Mercado Livre por linha.")
        return

    urls, stats = carregar_links_higienizados(args.entrada)
    if args.limite > 0:
        urls = urls[: args.limite]

    print(f"Arquivo lido: {args.entrada.name} ({stats['total_linhas']} linhas)")
    print(f"  - Vazias/comentários ignorados: {stats['ignoradas_vazias_ou_comentarios']}")
    print(f"  - Fora do Mercado Livre ignorados: {stats['ignoradas_fora_ml']}")
    print(f"  - Duplicadas removidas: {stats['duplicadas_removidas']}")
    print(f"  - URLs limpas prontas: {len(urls)}\n")

    sessao = requests.Session()
    resultados: list[dict[str, Any]] = []

    for i, url in enumerate(urls, start=1):
        print(f"[{i}/{len(urls)}] Lendo: {url[:80]}")
        dados = extrair_produto(url, sessao)
        resultados.append(dados)
        preco_txt = f"R$ {formatar_brl(dados['preco'])}" if dados["preco"] is not None else "N/D"
        print(f"   -> {dados['status']} | {dados['titulo'][:60]} | {preco_txt}")
        if i < len(urls):
            time.sleep(max(args.delay, 0.0))

    # Preserva a ordem original para pareamento 1-a-1 com para_gerar_melila.txt
    itens_catalogo = [montar_item_catalogo(r, idx) for idx, r in enumerate(resultados)]
    args.saida_json.write_text(json.dumps(itens_catalogo, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    args.saida_links.write_text("\n".join(urls) + ("\n" if urls else ""), encoding="utf-8")

    # CSV ordenado do maior desconto para o menor para facilitar triagem visual
    resultados_csv = sorted(
        resultados,
        key=lambda x: (x["status"] == "OK", x["desconto_pct"], x["preco"] or 0),
        reverse=True,
    )
    salvar_csv_resumo(args.saida_csv, resultados_csv)

    qtd_ok = sum(1 for r in resultados if r["status"] == "OK")
    qtd_manual = sum(1 for r in resultados if r["status"] != "OK")

    print("\n================ RESUMO FINAL ================")
    print(f"Processados:       {len(resultados)}")
    print(f"Extraídos (OK):    {qtd_ok}")
    print(f"Revisão manual:    {qtd_manual}")
    print(f"JSON gerado:       {args.saida_json}")
    print(f"Links p/ meli.la:  {args.saida_links}")
    print(f"Planilha CSV:      {args.saida_csv}")


if __name__ == "__main__":
    main()
