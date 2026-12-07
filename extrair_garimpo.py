import csv
import json
import re
import time
import unicodedata
from pathlib import Path

import requests
from bs4 import BeautifulSoup

# Configurações de arquivos
ARQUIVO_ENTRADA = Path("links_natal.txt")
ARQUIVO_JSON_SAIDA = Path("rascunho_natal.json")
ARQUIVO_CSV_SAIDA = Path("resumo_garimpo.csv")

# Cabeçalhos para simular um navegador comum no Brasil
HEADERS = {
    "User-Agent": (
        "Mozilla/5.0 (Windows NT 10.0; Win64; x64) "
        "AppleWebKit/537.36 (KHTML, like Gecko) "
        "Chrome/131.0.0.0 Safari/537.36"
    ),
    "Accept-Language": "pt-BR,pt;q=0.9,en-US;q=0.8,en;q=0.7",
}

STOPWORDS = {
    "para", "com", "sem", "por", "dos", "das", "uma", "uns", "umas",
    "que", "mais", "novo", "nova", "original", "cor", "cores", "ate",
    "mercado", "livre", "unidade", "unidades",
}


def remover_acentos(texto: str) -> str:
    nfkd = unicodedata.normalize("NFKD", texto)
    return "".join(c for c in nfkd if not unicodedata.combining(c))


def gerar_slug(titulo: str) -> str:
    limpo = remover_acentos(titulo.lower())
    limpo = re.sub(r"[^a-z0-9\s]", "", limpo)
    partes = limpo.split()[:9]
    return "ml-" + "-".join(partes)


def formatar_brl(valor: float) -> str:
    return f"{valor:,.2f}".replace(",", "X").replace(".", ",").replace("X", ".")


def separar_reais_centavos(valor: float) -> tuple[str, str]:
    formatado = formatar_brl(valor)
    reais, centavos = formatado.split(",")
    return reais, centavos


def adivinhar_categoria(titulo: str) -> str:
    t = remover_acentos(titulo.lower())
    if any(p in t for p in ["panetone", "panettone", "chocotone", "natal", "lindt", "bauducco"]):
        return "natal"
    if any(p in t for p in ["iphone", "celular", "smartphone", "galaxy", "xiaomi", "smartwatch", "carregador", "fone"]):
        return "mobile"
    if any(p in t for p in ["notebook", "monitor", "teclado", "mouse", "cadeira gamer", "ps5", "xbox", "smart tv", "tv ", "ssd", "pc "]):
        return "setup"
    if any(p in t for p in ["whey", "creatina", "proteina", "termogenico", "suplemento"]):
        return "suplementos"
    if any(p in t for p in ["tenis", "camiseta", "calca", "meia", "top ", "chuteira", "bike", "spinning"]):
        return "esporte"
    return "casa"


def gerar_keywords(titulo: str, categoria: str) -> list[str]:
    palavras_brutas = re.findall(r"[a-zA-ZÀ-ÿ0-9]+", titulo.lower())
    kws = []
    for p in palavras_brutas:
        sem_acento = remover_acentos(p)
        if len(sem_acento) >= 3 and sem_acento not in STOPWORDS:
            if p not in kws:
                kws.append(p)
            if sem_acento != p and sem_acento not in kws:
                kws.append(sem_acento)

    for extra in [categoria, "presente", "natal"]:
        if extra not in kws:
            kws.append(extra)
    return kws[:18]


def extrair_preco_andes(elemento) -> float | None:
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


def analisar_json_ld(soup: BeautifulSoup) -> dict:
    dados = {}
    scripts = soup.find_all("script", type="application/ld+json")

    for script in scripts:
        conteudo = script.string or script.get_text()
        if not conteudo:
            continue
        try:
            obj = json.loads(conteudo)
        except json.JSONDecodeError:
            continue

        candidatos = []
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
                    dados["titulo"] = item["name"].strip()

                imagem = item.get("image")
                if isinstance(imagem, list) and imagem:
                    dados["imagem"] = imagem[0]
                elif isinstance(imagem, str):
                    dados["imagem"] = imagem

                offers = item.get("offers")
                if isinstance(offers, list) and offers:
                    offers = offers[0]
                if isinstance(offers, dict) and offers.get("price") is not None:
                    try:
                        dados["preco"] = float(str(offers["price"]).replace(",", "."))
                    except ValueError:
                        pass

                rating = item.get("aggregateRating")
                if isinstance(rating, dict):
                    dados["nota"] = rating.get("ratingValue")
                    dados["avaliacoes"] = rating.get("ratingCount") or rating.get("reviewCount")
                return dados

    return dados


def extrair_produto(url: str, sessao: requests.Session) -> dict:
    resultado = {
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
        resp = sessao.get(url, headers=HEADERS, timeout=15, allow_redirects=True)
        resp.raise_for_status()
    except requests.RequestException as erro:
        resultado["status"] = f"ERRO_CONEXAO ({erro.__class__.__name__})"
        return resultado

    soup = BeautifulSoup(resp.text, "html.parser")

    # 1. Tenta ler os dados estruturados (JSON-LD)
    ld = analisar_json_ld(soup)
    resultado["titulo"] = ld.get("titulo", "")
    resultado["imagem"] = ld.get("imagem", "")
    resultado["preco"] = ld.get("preco")
    resultado["nota"] = ld.get("nota")
    resultado["avaliacoes"] = ld.get("avaliacoes")

    # 2. Complementos pelo HTML (título, foto, preço atual e preço riscado)
    if not resultado["titulo"]:
        h1 = soup.select_one("h1.ui-pdp-title")
        og_title = soup.find("meta", property="og:title")
        if h1:
            resultado["titulo"] = h1.get_text(strip=True)
        elif og_title and og_title.get("content"):
            resultado["titulo"] = og_title["content"].split("|")[0].strip()

    if not resultado["imagem"]:
        og_img = soup.find("meta", property="og:image")
        if og_img and og_img.get("content"):
            resultado["imagem"] = og_img["content"].strip()

    # Preço riscado (De:)
    preco_anterior_el = soup.select_one("s.andes-money-amount--previous")
    resultado["preco_de"] = extrair_preco_andes(preco_anterior_el)

    # Preço atual (se não veio no JSON-LD)
    if resultado["preco"] is None:
        meta_price = soup.find("meta", itemprop="price")
        if meta_price and meta_price.get("content"):
            try:
                resultado["preco"] = float(meta_price["content"])
            except ValueError:
                pass

    if resultado["preco"] is None:
        bloco_preco = soup.select_one(".ui-pdp-price__second-line .andes-money-amount")
        resultado["preco"] = extrair_preco_andes(bloco_preco)

    # Verifica se o ML bloqueou com verificação humana / página genérica
    if not resultado["titulo"] or resultado["preco"] is None:
        resultado["status"] = "VERIFICAR_MANUAL"
        return resultado

    # Calcula desconto real quando existe preço anterior maior
    if resultado["preco_de"] and resultado["preco_de"] > resultado["preco"]:
        pct = round((1 - (resultado["preco"] / resultado["preco_de"])) * 100)
        resultado["desconto_pct"] = max(pct, 0)

    return resultado


def montar_item_catalogo(dados: dict) -> dict:
    titulo = dados["titulo"]
    preco = dados["preco"]
    preco_de = dados["preco_de"]
    desconto_pct = dados["desconto_pct"]
    categoria = adivinhar_categoria(titulo)

    item = {
        "id": gerar_slug(titulo),
        "loja": "ml",
        "categoria": categoria,
        "preco": preco,
        "precoPor": formatar_brl(preco),
    }

    if preco_de and preco_de > preco:
        reais_de, centavos_de = separar_reais_centavos(preco_de)
        item["precoDe"] = reais_de
        item["precoDeCentavos"] = centavos_de
        item["desconto"] = f"{desconto_pct}% OFF"
        alerta = f"De R$ {formatar_brl(preco_de)} por R$ {formatar_brl(preco)} ({desconto_pct}% OFF) no ML"
    else:
        item["desconto"] = ""
        alerta = f"R$ {formatar_brl(preco)} • Confira cupom e Pix no ML"

    nota_txt = ""
    if dados.get("nota"):
        av = f" em {dados['avaliacoes']} avaliações" if dados.get("avaliacoes") else ""
        nota_txt = f"Nota {dados['nota']} ⭐{av}. "

    badge = f"{desconto_pct}% OFF 🔥" if desconto_pct >= 15 else "Garimpo Natal ✨"
    badge_cor = "bg-red-600 text-white" if desconto_pct >= 30 else "bg-green-600 text-white"

    item.update({
        "horarioDisparo": "",
        "keywords": gerar_keywords(titulo, categoria),
        "titulo": titulo,
        "badge": badge,
        "badgeCor": badge_cor,
        "opiniao": f"{nota_txt}[REVISAR OPINIÃO DA CURADORIA ANTES DE SUBIR]",
        "alerta": alerta,
        "link": "[GERAR_LINK_MELI_LA]",
        "imagem": dados["imagem"],
        "_url_original_referencia": dados["url_original"],
    })
    return item


def main():
    if not ARQUIVO_ENTRADA.exists():
        print(f"Crie o arquivo '{ARQUIVO_ENTRADA}' com uma URL do Mercado Livre por linha.")
        return

    linhas = [
        linha.strip()
        for linha in ARQUIVO_ENTRADA.read_text(encoding="utf-8").splitlines()
        if linha.strip() and not linha.strip().startswith("#")
    ]

    # Remove duplicados preservando a ordem
    urls = list(dict.fromkeys(linhas))
    print(f"Encontradas {len(urls)} URLs únicas em '{ARQUIVO_ENTRADA}'. Iniciando leitura...\n")

    sessao = requests.Session()
    resultados = []

    for i, url in enumerate(urls, start=1):
        print(f"[{i}/{len(urls)}] Lendo: {url[:70]}...")
        dados = extrair_produto(url, sessao)
        resultados.append(dados)
        # Pausa curta para evitar bloqueio temporário do Mercado Livre
        time.sleep(1.3)

    # Ordena os válidos do maior desconto para o menor
    validos = sorted(
        [r for r in resultados if r["status"] == "OK"],
        key=lambda x