#!/usr/bin/env python3
"""
atualizar_diario.py — Automação Diária da Alle Store (alletechstore.com.br)

Funções:
1. Lê links do programa de afiliados do Mercado Livre (arquivo de entrada opcional,
   ex.: links_dia.txt) e extrai título, preço atual, preço anterior, desconto, nota e imagem.
2. Atualiza o catálogo `produtos.json` mantendo deduplicação, intercalação de categorias
   (sem repetições adjacentes) e horários estratégicos de disparo (`horarioDisparo`).
3. Gera automaticamente `disparos.html` com roteiro intercalado anti-fadiga, botões de
   WhatsApp, cópia de imagem/mensagem, checklist diário e **agendador em tempo real com
   alertas visuais e sonoros sutis** no momento de cada disparo.

Uso:
  # Apenas regenerar disparos.html a partir do produtos.json atual:
  python atualizar_diario.py --apenas-painel

  # Ler links novos de links_dia.txt, atualizar produtos.json e gerar disparos.html:
  python atualizar_diario.py --links links_dia.txt
"""

from __future__ import annotations

import argparse
import datetime as dt
import json
import re
import time
import unicodedata
from pathlib import Path
from typing import Any

try:
    import requests
    from bs4 import BeautifulSoup
except ImportError:
    requests = None  # type: ignore
    BeautifulSoup = None  # type: ignore


BASE_DIR = Path(__file__).resolve().parent
ARQUIVO_PRODUTOS = BASE_DIR / "produtos.json"
ARQUIVO_DISPAROS = BASE_DIR / "disparos.html"
ARQUIVO_LINKS_PADRAO = BASE_DIR / "links_dia.txt"

PORTAL_URL = "https://alletechstore.com.br/"
GRUPO_VIP_URL = "https://chat.whatsapp.com/DgY3dUiEdRr1S0L4qCiPZt"

HORARIOS_PADRAO = ["09:30", "12:00", "14:00", "15:30", "18:30", "20:30", "21:00"]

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

ROTULOS_CATEGORIA = {
    "natal": "🎄 Natal & Panetones",
    "presentes": "🎁 Presentes & Acessórios",
    "setup": "💻 Notebooks & Setup",
    "suplementos": "💪 Suplementos",
    "casa": "🏠 Casa & Eletro",
    "esporte": "⚽ Esporte & Lazer",
    "mobile": "📱 Smartphones",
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
    reais, centavos = formatar_brl(valor).split(",")
    return reais, centavos


def adivinhar_categoria(titulo: str) -> str:
    t = remover_acentos(titulo.lower())
    if any(p in t for p in ["panetone", "panettone", "chocotone", "lindt", "bauducco"]):
        return "natal"
    if any(p in t for p in ["relogio", "perfume", "colonia", "egeo", "boticario", "colar", "brinco", "kit presente"]):
        return "presentes"
    if any(p in t for p in ["iphone", "celular", "smartphone", "galaxy", "xiaomi", "smartwatch", "carregador", "fone"]):
        return "mobile"
    if any(p in t for p in ["notebook", "monitor", "teclado", "mouse", "cadeira gamer", "ps5", "xbox", "ssd", "pc "]):
        return "setup"
    if any(p in t for p in ["whey", "creatina", "proteina", "termogenico", "suplemento"]):
        return "suplementos"
    if any(p in t for p in ["tenis", "camiseta", "meia", "top ", "chuteira", "bike", "bicicleta", "spinning"]):
        return "esporte"
    return "casa"


def gerar_keywords(titulo: str, categoria: str) -> list[str]:
    palavras = re.findall(r"[a-zA-ZÀ-ÿ0-9]+", titulo.lower())
    kws: list[str] = []
    for p in palavras:
        sem = remover_acentos(p)
        if len(sem) >= 3 and sem not in STOPWORDS:
            if p not in kws:
                kws.append(p)
            if sem != p and sem not in kws:
                kws.append(sem)
    for extra in [categoria, "presente", "oferta"]:
        if extra not in kws:
            kws.append(extra)
    return kws[:18]


def sugerir_horario(categoria: str, preco: float | None, usados: dict[str, int]) -> str:
    """Escolhe um horário estratégico conforme categoria e faixa de preço."""
    if categoria in ("setup", "mobile"):
        candidatos = ["15:30", "12:00", "20:30", "09:30"]
    elif categoria in ("presentes", "natal"):
        candidatos = ["14:00", "20:30", "18:30", "12:00"]
    elif categoria == "esporte" and (preco or 0) >= 300:
        candidatos = ["18:30", "20:30", "15:30"]
    elif (preco or 0) <= 100:
        candidatos = ["12:00", "14:00", "21:00", "09:30"]
    else:
        candidatos = ["15:30", "18:30", "20:30", "14:00"]

    for h in candidatos:
        if usados.get(h, 0) < 2:
            usados[h] = usados.get(h, 0) + 1
            return h
    for h in HORARIOS_PADRAO:
        if usados.get(h, 0) < 2:
            usados[h] = usados.get(h, 0) + 1
            return h
    return "15:30"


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


def analisar_json_ld(soup: Any) -> dict[str, Any]:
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
            if isinstance(obj.get("@graph"), list):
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
                img = item.get("image")
                if isinstance(img, list) and img:
                    dados["imagem"] = img[0]
                elif isinstance(img, str):
                    dados["imagem"] = img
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


def extrair_produto_ml(url: str, sessao: Any) -> dict[str, Any]:
    res: dict[str, Any] = {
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
    except Exception as erro:
        res["status"] = f"ERRO_CONEXAO ({erro.__class__.__name__})"
        return res

    soup = BeautifulSoup(resp.text, "html.parser")
    ld = analisar_json_ld(soup)
    res.update({
        "titulo": ld.get("titulo", ""),
        "imagem": ld.get("imagem", ""),
        "preco": ld.get("preco"),
        "nota": ld.get("nota"),
        "avaliacoes": ld.get("avaliacoes"),
    })

    if not res["titulo"]:
        h1 = soup.select_one("h1.ui-pdp-title")
        og_t = soup.find("meta", property="og:title")
        if h1:
            res["titulo"] = h1.get_text(strip=True)
        elif og_t and og_t.get("content"):
            res["titulo"] = og_t["content"].split("|")[0].strip()

    if not res["imagem"]:
        og_i = soup.find("meta", property="og:image")
        if og_i and og_i.get("content"):
            res["imagem"] = og_i["content"].strip()

    res["preco_de"] = extrair_preco_andes(soup.select_one("s.andes-money-amount--previous"))

    if res["preco"] is None:
        meta_p = soup.find("meta", itemprop="price")
        if meta_p and meta_p.get("content"):
            try:
                res["preco"] = float(meta_p["content"])
            except ValueError:
                pass
    if res["preco"] is None:
        res["preco"] = extrair_preco_andes(soup.select_one(".ui-pdp-price__second-line .andes-money-amount"))

    if not res["titulo"] or res["preco"] is None:
        res["status"] = "VERIFICAR_MANUAL"
        return res

    if res["preco_de"] and res["preco_de"] > res["preco"]:
        res["desconto_pct"] = max(round((1 - (res["preco"] / res["preco_de"])) * 100), 0)

    return res


def montar_produto_json(dados: dict[str, Any], link_afiliado: str, horario: str) -> dict[str, Any]:
    titulo = dados["titulo"]
    preco = float(dados["preco"])
    preco_de = dados.get("preco_de")
    desconto_pct = int(dados.get("desconto_pct") or 0)
    categoria = adivinhar_categoria(titulo)

    item: dict[str, Any] = {
        "id": gerar_slug(titulo),
        "loja": "ml",
        "categoria": categoria,
        "preco": round(preco, 2),
        "precoPor": formatar_brl(preco),
    }

    if preco_de and preco_de > preco:
        reais_de, cents_de = separar_reais_centavos(preco_de)
        item["precoDe"] = reais_de
        item["precoDeCentavos"] = cents_de
        item["desconto"] = f"{desconto_pct}% OFF"
        alerta = f"De R$ {formatar_brl(preco_de)} por R$ {formatar_brl(preco)} ({desconto_pct}% OFF) no ML"
    else:
        item["desconto"] = ""
        alerta = f"R$ {formatar_brl(preco)} • Oferta verificada no Mercado Livre"

    nota_txt = ""
    if dados.get("nota"):
        av = f" ({dados['avaliacoes']} avaliações)" if dados.get("avaliacoes") else ""
        nota_txt = f"Nota {dados['nota']} ⭐{av}. "

    badge = f"{desconto_pct}% OFF 🔥" if desconto_pct >= 15 else "Oferta Verificada ✨"
    badge_cor = "bg-red-600 text-white" if desconto_pct >= 30 else "bg-green-600 text-white"

    item.update({
        "textoCupom": "Confira Pix e parcelas ›",
        "horarioDisparo": horario,
        "keywords": gerar_keywords(titulo, categoria),
        "titulo": titulo,
        "badge": badge,
        "badgeCor": badge_cor,
        "opiniao": f"{nota_txt}Selecionado na curadoria diária da Alle Store com ótimo custo-benefício no Mercado Livre.",
        "alerta": alerta,
        "link": link_afiliado,
        "imagem": dados.get("imagem", ""),
    })
    return item


def deduplicar_e_intercalar(lista: list[dict[str, Any]]) -> list[dict[str, Any]]:
    seen_id: set[str] = set()
    seen_link: set[str] = set()
    seen_title: set[str] = set()
    deduped: list[dict[str, Any]] = []

    for p in lista:
        pid = str(p.get("id", "")).strip()
        plink = str(p.get("link", "")).strip().lower()
        ptitle = str(p.get("titulo", "")).strip().lower()
        if pid in seen_id or (plink and plink in seen_link) or (ptitle and ptitle in seen_title):
            continue
        seen_id.add(pid)
        if plink:
            seen_link.add(plink)
        if ptitle:
            seen_title.add(ptitle)
        deduped.append(p)

    pendentes = list(deduped)
    resultado: list[dict[str, Any]] = []
    while pendentes:
        ultima = resultado[-1].get("categoria") if resultado else None
        counts: dict[str, int] = {}
        for item in pendentes:
            c = str(item.get("categoria", "casa"))
            counts[c] = counts.get(c, 0) + 1
        restante = len(pendentes)
        cat_obrigatoria = next((c for c, q in counts.items() if c != ultima and q * 2 > restante), None)

        idx = -1
        if cat_obrigatoria:
            idx = next((i for i, it in enumerate(pendentes) if it.get("categoria") == cat_obrigatoria), -1)
        else:
            if len(resultado) < 4:
                top_cats = {r.get("categoria") for r in resultado}
                idx = next(
                    (i for i, it in enumerate(pendentes) if it.get("categoria") != ultima and it.get("categoria") not in top_cats),
                    -1,
                )
            if idx == -1:
                idx = next((i for i, it in enumerate(pendentes) if it.get("categoria") != ultima), -1)
        if idx == -1:
            idx = 0
        resultado.append(pendentes.pop(idx))
    return resultado


def parse_linha_entrada(linha: str) -> tuple[str, str, str]:
    """
    Suporta 3 formatos em links_dia.txt:
      1) https://meli.la/xxxx
      2) 14:00 | https://meli.la/xxxx
      3) 14:00 | https://produto.mercadolivre.com.br/... | https://meli.la/xxxx
    Retorna (horario, url_para_extracao, link_afiliado).
    """
    partes = [p.strip() for p in linha.split("|") if p.strip()]
    horario = ""
    if partes and re.fullmatch(r"\d{2}:\d{2}", partes[0]):
        horario = partes.pop(0)

    if len(partes) >= 2:
        return horario, partes[0], partes[1]
    if len(partes) == 1:
        return horario, partes[0], partes[0]
    return horario, "", ""


def montar_mensagens_oferta(p: dict[str, Any], horario: str) -> dict[str, str]:
    titulo = p.get("titulo", "Oferta Alle Store")
    link = p.get("link", PORTAL_URL)
    opiniao = p.get("opiniao", "Oferta verificada na curadoria Alle Store.")
    alerta = p.get("alerta", "")
    preco_por = p.get("precoPor") or (formatar_brl(float(p["preco"])) if isinstance(p.get("preco"), (int, float)) else "")
    preco_de = ""
    if p.get("precoDe"):
        preco_de = f"R$ {p['precoDe']},{p.get('precoDeCentavos') or '00'}"
    desconto = p.get("desconto", "")
    cat = p.get("categoria", "casa")
    emoji = {
        "natal": "🎄", "presentes": "🎁", "setup": "🖥️", "suplementos": "💪",
        "esporte": "🚲", "mobile": "📱", "casa": "🏠",
    }.get(cat, "🔥")

    preco_fmt = f"De ~{preco_de}~ por *R$ {preco_por}*" if preco_de and preco_por else (f"Por *R$ {preco_por}*" if preco_por else alerta)
    off_txt = f" (*{desconto}*)" if desconto else ""

    bairro = (
        f"Pessoal do bairro, passando pra compartilhar uma oferta real que acabei de verificar hoje 👇\n\n"
        f"{emoji} *{titulo}*\n"
        f"{opiniao}\n"
        f"💰 {preco_fmt}{off_txt}\n"
        f"🔗 {link}\n\n"
        f"Veja mais *Promoções & Cupons Verificados* no portal:\n"
        f"🌐 {PORTAL_URL}\n\n"
        f"_Preços sujeitos a alteração._"
    )

    amigos = (
        f"Fala galera! Olha o achado que entrou agora no radar ({horario}) 👇\n\n"
        f"{emoji} *{titulo}*\n"
        f"{preco_fmt}{off_txt} — {alerta or opiniao}\n"
        f"👉 {link}\n\n"
        f"Mais *Promoções & Cupons Verificados* no portal:\n"
        f"🌐 {PORTAL_URL}"
    )

    vip = (
        f"🔥 *PROMOÇÕES VERIFICADAS DO DIA | ALLE STORE* ⚡\n\n"
        f"{emoji} *{titulo}*\n"
        f"✨ {opiniao}\n"
        f"💰 {alerta or (preco_fmt + off_txt)}\n"
        f"👉 Link direto: {link}\n\n"
        f"🛍️ *Promoções & Cupons Verificados na vitrine:*\n"
        f"{PORTAL_URL}\n\n"
        f"⚠️ _Preços e estoque podem mudar a qualquer momento._"
    )

    status_tela_1 = (
        f"{emoji} *{desconto + ': ' if desconto else ''}{titulo[:60]}*\n"
        f"{preco_fmt} • Confira antes que acabe ⚡\n"
        f"👉 Link direto no próximo status!"
    )

    status_tela_2 = (
        f"⚡ *Link direto — Oferta das {horario}:*\n"
        f"{emoji} *{titulo[:46]} (R$ {preco_por}):* {link}\n"
        f"🌐 *Vitrine e Grupo VIP:* {PORTAL_URL}"
    )

    return {
        "bairro": bairro,
        "amigos": amigos,
        "vip": vip,
        "statusTela1": status_tela_1,
        "statusTela2": status_tela_2,
    }


def gerar_disparos_html(produtos: list[dict[str, Any]]) -> None:
    hoje = dt.date.today()
    data_iso = hoje.strftime("%Y-%m-%d")
    data_br = hoje.strftime("%d/%m/%Y")

    # Ordena os produtos do dia por horarioDisparo (atribuindo horário padrão se vazio)
    usados: dict[str, int] = {}
    for p in produtos:
        h = str(p.get("horarioDisparo") or "").strip()
        if re.fullmatch(r"\d{2}:\d{2}", h):
            usados[h] = usados.get(h, 0) + 1

    ofertas_com_horario: list[tuple[str, dict[str, Any]]] = []
    for p in produtos:
        h = str(p.get("horarioDisparo") or "").strip()
        if not re.fullmatch(r"\d{2}:\d{2}", h):
            h = sugerir_horario(str(p.get("categoria", "casa")), p.get("preco"), usados)
        ofertas_com_horario.append((h, p))

    ofertas_com_horario.sort(key=lambda pair: pair[0])

    intermediarias = [
        {
            "tipo": "intermediaria",
            "id": "inter-1-lista-presentes",
            "ordem": "INTERCALAÇÃO 1",
            "horario": "",
            "tema": "Guia Passo a Passo: Lista de Presentes no Portal Alle Store",
            "versaoGrupos": (
                f"🎁 *Dica rápida: você sabia que pode montar sua Lista de Presentes grátis no Portal Alle Store?*\n\n"
                f"Funciona sem criar conta nem senha e evita presente repetido no *Natal, Amigo Oculto, Aniversário ou Chá de Casa Nova*:\n\n"
                f"1️⃣ Acesse {PORTAL_URL}\n"
                f"2️⃣ Use a busca instantânea ou o filtro *Presentes até R$ 100*\n"
                f"3️⃣ Toque no ❤️ nos seus favoritos para salvar na *Minha Lista*\n"
                f"4️⃣ Clique em *Compartilhar no WhatsApp* e envie para a família ou amigos!\n\n"
                f"_Promoções & Cupons Verificados em um só lugar._ ✨"
            ),
            "versaoStatus": (
                f"🎁 *Monte sua Lista de Presentes grátis!*\n"
                f"Escolha seus favoritos no portal, toque no ❤️ e compartilhe no WhatsApp sem presente repetido.\n"
                f"🌐 {PORTAL_URL}"
            ),
        },
        {
            "tipo": "intermediaria",
            "id": "inter-2-bem-estar",
            "ordem": "INTERCALAÇÃO 2",
            "horario": "",
            "tema": "Pílula de Saúde & Bem-Estar",
            "versaoGrupos": (
                "💧 *Pausa rápida no meio do dia:* você já bebeu água na última hora?\n\n"
                "Aproveita esse lembrete para:\n"
                "• Tomar um copo cheio de água agora 🥤\n"
                "• Levantar 3 minutinhos e alongar ombros e pescoço 🧘\n"
                "• Descansar os olhos olhando para longe da tela 👀\n\n"
                "Pequenas pausas mudam a disposição do resto do dia!\n\n"
                "🌿 _Dica de bem-estar Alle Store_"
            ),
            "versaoStatus": (
                "💧 *Lembrete do bem:* beba um copo d'água agora e alongue os ombros por 2 minutinhos!\n"
                "🌿 _Dica de bem-estar Alle Store_"
            ),
        },
        {
            "tipo": "intermediaria",
            "id": "inter-3-enquete",
            "ordem": "INTERCALAÇÃO 3",
            "horario": "",
            "tema": "Enquete Rápida de Curadoria",
            "versaoGrupos": (
                "🗳️ *Enquete rápida da Alle Store!* O que você mais quer ver nas próximas buscas de *Promoções & Cupons Verificados*?\n\n"
                "Responda com o número aqui no grupo 👇\n"
                "1️⃣ *Presentes até R$ 100*\n"
                "2️⃣ *Casa, Eletro & Cozinha*\n"
                "3️⃣ *Tech, Monitores & Setup*\n"
                "4️⃣ *Esporte, Relógios & Perfumes*\n\n"
                "_Lembre-se: o que não achar na vitrine, é só pedir que eu garimpo pra você!_ 🔎"
            ),
            "versaoStatus": (
                "🗳️ *O que você quer ver nos próximos achados?*\n"
                "1) Até R$ 100 | 2) Casa & Eletro | 3) Tech | 4) Esporte & Presentes\n"
                "Manda aqui que eu garimpo pra você! 🔎"
            ),
        },
    ]

    roteiro: list[dict[str, Any]] = []
    inter_idx = 0
    for idx, (horario, p) in enumerate(ofertas_com_horario, start=1):
        preco_de = f"R$ {p['precoDe']},{p.get('precoDeCentavos') or '00'}" if p.get("precoDe") else ""
        preco_por = f"R$ {p['precoPor']}" if p.get("precoPor") else (
            f"R$ {formatar_brl(float(p['preco']))}" if isinstance(p.get("preco"), (int, float)) else ""
        )
        roteiro.append({
            "tipo": "oferta",
            "id": p.get("id", f"oferta-{idx}"),
            "ordem": f"OFERTA {idx} • {horario}",
            "horario": horario,
            "categoria": ROTULOS_CATEGORIA.get(str(p.get("categoria", "casa")), "🔥 Oferta"),
            "selo": p.get("badge") or p.get("desconto") or "Oferta Verificada",
            "titulo": p.get("titulo", ""),
            "precoDe": preco_de,
            "precoPor": preco_por,
            "desconto": p.get("desconto", ""),
            "link": p.get("link", PORTAL_URL),
            "imagem": p.get("imagem", ""),
            "canais": montar_mensagens_oferta(p, horario),
        })
        if inter_idx < len(intermediarias) and idx % 2 == 1 and idx < len(ofertas_com_horario):
            roteiro.append(intermediarias[inter_idx])
            inter_idx += 1

    roteiro_json = json.dumps(roteiro, ensure_ascii=False, indent=2)

    html = f"""<!DOCTYPE html>
<html lang="pt-BR">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <meta name="robots" content="noindex, nofollow" />
  <title>Painel de Disparos WhatsApp • Alle Store ({data_br})</title>
  <style>
    :root {{
      --bg: #eef2f7;
      --bg-grad-1: rgba(250, 204, 21, 0.18);
      --bg-grad-2: rgba(22, 163, 74, 0.14);
      --surface: rgba(255, 255, 255, 0.78);
      --surface-strong: rgba(255, 255, 255, 0.94);
      --border: rgba(15, 23, 42, 0.1);
      --text: #0f172a;
      --muted: #475569;
      --accent: #f59e0b;
      --accent-soft: rgba(245, 158, 11, 0.14);
      --wa: #16a34a;
      --wa-hover: #15803d;
      --inter-bg: rgba(16, 185, 129, 0.1);
      --inter-border: rgba(16, 185, 129, 0.35);
      --code-bg: rgba(241, 245, 249, 0.9);
      --shadow: 0 12px 32px rgba(15, 23, 42, 0.08);
    }}

    html.dark {{
      --bg: #070d19;
      --bg-grad-1: rgba(250, 204, 21, 0.1);
      --bg-grad-2: rgba(16, 185, 129, 0.12);
      --surface: rgba(17, 24, 39, 0.72);
      --surface-strong: rgba(17, 24, 39, 0.92);
      --border: rgba(148, 163, 184, 0.16);
      --text: #f8fafc;
      --muted: #94a3b8;
      --accent: #ffe600;
      --accent-soft: rgba(255, 230, 0, 0.14);
      --wa: #22c55e;
      --wa-hover: #16a34a;
      --inter-bg: rgba(16, 185, 129, 0.12);
      --inter-border: rgba(52, 211, 153, 0.35);
      --code-bg: rgba(15, 23, 42, 0.85);
      --shadow: 0 14px 36px rgba(0, 0, 0, 0.45);
    }}

    * {{ box-sizing: border-box; margin: 0; padding: 0; }}
    html {{ scroll-behavior: smooth; }}

    body {{
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Inter, sans-serif;
      background-color: var(--bg);
      background-image:
        radial-gradient(circle at 10% 10%, var(--bg-grad-1), transparent 36%),
        radial-gradient(circle at 90% 15%, var(--bg-grad-2), transparent 38%);
      background-attachment: fixed;
      color: var(--text);
      line-height: 1.5;
      min-height: 100vh;
      padding-bottom: 64px;
      transition: background-color 0.25s ease, color 0.25s ease;
    }}

    .glass {{
      background: var(--surface);
      backdrop-filter: blur(16px);
      -webkit-backdrop-filter: blur(16px);
      border: 1px solid var(--border);
      box-shadow: var(--shadow);
    }}

    .topbar {{
      position: sticky;
      top: 0;
      z-index: 40;
      background: var(--surface-strong);
      backdrop-filter: blur(18px);
      -webkit-backdrop-filter: blur(18px);
      border-bottom: 1px solid var(--border);
    }}

    .container {{ max-width: 1160px; margin: 0 auto; padding: 0 16px; }}
    .topbar-inner {{ padding: 12px 0; display: flex; flex-direction: column; gap: 10px; }}
    .topbar-row {{ display: flex; align-items: center; justify-content: space-between; gap: 12px; flex-wrap: wrap; }}

    .brand {{ display: flex; align-items: center; gap: 10px; }}
    .brand-logo {{
      width: 38px; height: 38px; border-radius: 12px;
      background: linear-gradient(135deg, #ffe600, #f59e0b);
      color: #0f172a; font-weight: 900; font-size: 18px;
      display: grid; place-items: center;
      box-shadow: 0 4px 12px rgba(245, 158, 11, 0.35);
    }}
    .brand h1 {{ font-size: 16px; font-weight: 800; letter-spacing: -0.02em; }}
    .brand p {{ font-size: 12px; color: var(--muted); }}

    .stats-bar {{ display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }}
    .stat-pill {{
      font-size: 12px; font-weight: 700; padding: 6px 11px;
      border-radius: 999px; background: var(--accent-soft); border: 1px solid var(--border);
    }}
    .stat-pill.progress {{ background: rgba(22, 163, 74, 0.14); color: #15803d; }}
    html.dark .stat-pill.progress {{ color: #4ade80; }}

    .scheduler-bar {{
      display: flex; align-items: center; justify-content: space-between; gap: 10px; flex-wrap: wrap;
      padding: 9px 14px; border-radius: 14px;
      background: linear-gradient(135deg, rgba(15, 23, 42, 0.06), rgba(245, 158, 11, 0.12));
      border: 1px solid var(--border);
      font-size: 12px;
    }}
    html.dark .scheduler-bar {{
      background: linear-gradient(135deg, rgba(255, 230, 0, 0.08), rgba(16, 185, 129, 0.12));
    }}
    .scheduler-info {{ display: flex; align-items: center; gap: 10px; flex-wrap: wrap; }}
    .clock-badge {{
      font-variant-numeric: tabular-nums; font-weight: 900; font-size: 13px;
      padding: 4px 10px; border-radius: 8px; background: #0f172a; color: #ffe600;
    }}
    .scheduler-controls {{ display: flex; align-items: center; gap: 6px; flex-wrap: wrap; }}

    .due-banner {{
      display: flex; align-items: center; justify-content: space-between; gap: 12px; flex-wrap: wrap;
      padding: 12px 16px; border-radius: 14px;
      background: linear-gradient(135deg, #16a34a, #059669);
      color: #ffffff; font-size: 13px; font-weight: 700;
      box-shadow: 0 8px 24px rgba(22, 163, 74, 0.35);
      animation: subtlePop 0.35s ease;
    }}
    @keyframes subtlePop {{
      from {{ opacity: 0; transform: translateY(-6px); }}
      to {{ opacity: 1; transform: translateY(0); }}
    }}

    @keyframes pulseDue {{
      0%, 100% {{ box-shadow: 0 0 0 2px rgba(34, 197, 94, 0.65), 0 12px 32px rgba(22, 163, 74, 0.22); }}
      50% {{ box-shadow: 0 0 0 5px rgba(250, 204, 21, 0.65), 0 14px 36px rgba(22, 163, 74, 0.35); }}
    }}
    .offer-block.is-due {{
      border-color: rgba(34, 197, 94, 0.75);
      animation: pulseDue 2.4s ease-in-out infinite;
    }}
    .badge.due-now {{
      background: #16a34a; color: #ffffff;
    }}

    .icon-btn {{
      cursor: pointer; border: 1px solid var(--border); background: var(--surface);
      color: var(--text); font-size: 12px; font-weight: 700; padding: 6px 11px;
      border-radius: 10px; transition: transform 0.15s ease, border-color 0.2s ease;
    }}
    .icon-btn:hover {{ border-color: var(--accent); transform: translateY(-1px); }}

    .filters {{ display: flex; gap: 8px; overflow-x: auto; padding-bottom: 2px; scrollbar-width: none; }}
    .filters::-webkit-scrollbar {{ display: none; }}
    .filter-btn {{
      cursor: pointer; white-space: nowrap; border: 1px solid var(--border);
      background: var(--surface); color: var(--muted); font-size: 12px; font-weight: 700;
      padding: 7px 13px; border-radius: 999px; transition: all 0.2s ease;
    }}
    .filter-btn:hover {{ color: var(--text); border-color: var(--accent); }}
    .filter-btn.active {{
      background: linear-gradient(135deg, #ffe600, #f59e0b); color: #0f172a;
      border-color: transparent; box-shadow: 0 4px 14px rgba(245, 158, 11, 0.3);
    }}

    main {{ padding-top: 22px; display: flex; flex-direction: column; gap: 22px; }}
    .offer-block {{ border-radius: 24px; padding: 20px; display: flex; flex-direction: column; gap: 18px; scroll-margin-top: 170px; }}
    .offer-header {{ display: grid; grid-template-columns: 180px 1fr; gap: 18px; align-items: center; }}
    @media (max-width: 720px) {{ .offer-header {{ grid-template-columns: 1fr; }} }}

    .img-box {{
      background: #ffffff; border-radius: 18px; padding: 12px;
      border: 1px solid rgba(15, 23, 42, 0.08);
      display: flex; flex-direction: column; align-items: center; gap: 10px;
    }}
    .img-box img {{ width: 100%; height: 140px; object-fit: contain; display: block; }}
    .img-actions {{ display: grid; grid-template-columns: 1fr; gap: 6px; width: 100%; }}

    .btn {{
      cursor: pointer; display: inline-flex; align-items: center; justify-content: center; gap: 6px;
      border: 1px solid var(--border); background: var(--surface-strong); color: var(--text);
      font-size: 12px; font-weight: 700; padding: 8px 12px; border-radius: 10px;
      text-decoration: none; transition: all 0.15s ease;
    }}
    .btn:hover {{ border-color: var(--accent); transform: translateY(-1px); }}
    .btn-sm {{ font-size: 11px; padding: 6px 10px; border-radius: 8px; }}
    .btn-wa {{ background: var(--wa); border-color: transparent; color: #ffffff; }}
    .btn-wa:hover {{ background: var(--wa-hover); border-color: transparent; color: #ffffff; }}
    .btn-copy {{ background: linear-gradient(135deg, #ffe600, #f59e0b); border-color: transparent; color: #0f172a; }}
    .btn-check.sent {{ background: rgba(22, 163, 74, 0.16); border-color: rgba(22, 163, 74, 0.45); color: #15803d; }}
    html.dark .btn-check.sent {{ color: #4ade80; }}

    .offer-meta {{ display: flex; flex-direction: column; gap: 8px; }}
    .badges {{ display: flex; gap: 8px; flex-wrap: wrap; align-items: center; }}
    .badge {{ font-size: 11px; font-weight: 800; padding: 4px 10px; border-radius: 999px; background: var(--accent-soft); color: var(--text); }}
    .badge.step {{ background: #0f172a; color: #ffe600; }}
    html.dark .badge.step {{ background: #ffe600; color: #0f172a; }}

    .offer-title {{ font-size: 19px; font-weight: 900; letter-spacing: -0.02em; line-height: 1.25; }}
    .offer-price {{ display: flex; align-items: baseline; gap: 10px; flex-wrap: wrap; }}
    .price-old {{ font-size: 13px; color: var(--muted); text-decoration: line-through; }}
    .price-now {{ font-size: 22px; font-weight: 900; color: #15803d; }}
    html.dark .price-now {{ color: #4ade80; }}
    .offer-link {{ font-size: 12px; color: var(--muted); word-break: break-all; }}

    .channels-grid {{ display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 14px; }}
    @media (max-width: 860px) {{ .channels-grid {{ grid-template-columns: 1fr; }} }}

    .channel-card {{
      border-radius: 18px; padding: 14px; background: var(--surface-strong);
      border: 1px solid var(--border); display: flex; flex-direction: column;
      justify-content: space-between; gap: 12px; transition: opacity 0.2s ease, border-color 0.2s ease;
    }}
    .channel-card.is-sent {{ border-color: rgba(22, 163, 74, 0.45); opacity: 0.82; }}
    .channel-head {{ display: flex; align-items: center; justify-content: space-between; gap: 8px; flex-wrap: wrap; }}
    .channel-title {{ font-size: 13px; font-weight: 800; }}
    .msg-pre {{
      white-space: pre-wrap; word-break: break-word; font-family: inherit; font-size: 13px;
      line-height: 1.48; background: var(--code-bg); border: 1px solid var(--border);
      border-radius: 12px; padding: 12px; color: var(--text);
    }}
    .card-actions {{ display: flex; gap: 8px; flex-wrap: wrap; }}
    .card-actions .btn {{ flex: 1; min-width: 130px; }}

    .inter-block {{
      border-radius: 24px; padding: 20px; background: var(--inter-bg);
      border: 1.5px dashed var(--inter-border); box-shadow: var(--shadow);
      display: flex; flex-direction: column; gap: 14px;
    }}
    .inter-label {{ font-size: 11px; font-weight: 900; letter-spacing: 0.04em; text-transform: uppercase; color: #047857; }}
    html.dark .inter-label {{ color: #34d399; }}

    .status-screens {{ display: flex; flex-direction: column; gap: 12px; }}
    .screen-box {{ display: flex; flex-direction: column; gap: 8px; padding-top: 8px; border-top: 1px dashed var(--border); }}
    .screen-box:first-child {{ padding-top: 0; border-top: none; }}
    .screen-tag {{ font-size: 11px; font-weight: 800; color: var(--muted); text-transform: uppercase; }}

    .hidden {{ display: none !important; }}
    .toast {{
      position: fixed; bottom: 20px; right: 20px; z-index: 60;
      background: #0f172a; color: #f8fafc; padding: 10px 16px; border-radius: 12px;
      font-size: 13px; font-weight: 700; box-shadow: 0 10px 26px rgba(0, 0, 0, 0.35);
      opacity: 0; transform: translateY(10px); pointer-events: none; transition: all 0.2s ease;
    }}
    .toast.show {{ opacity: 1; transform: translateY(0); }}
  </style>
</head>
<body>
  <header class="topbar">
    <div class="container topbar-inner">
      <div class="topbar-row">
        <div class="brand">
          <div class="brand-logo">A</div>
          <div>
            <h1>Painel de Disparos • Alle Store</h1>
            <p>Edição {data_br} • Promoções &amp; Cupons Verificados • Agendador com Alertas Sutis</p>
          </div>
        </div>
        <div class="stats-bar">
          <span class="stat-pill" id="statOfertas">0 ofertas</span>
          <span class="stat-pill" id="statInter">0 intermediárias</span>
          <span class="stat-pill progress" id="statProgresso">0/0 enviados</span>
          <button type="button" class="icon-btn" id="btnResetChecklist">↺ Resetar</button>
          <button type="button" class="icon-btn" id="btnTheme">🌙 Escuro</button>
        </div>
      </div>

      <!-- AGENDADOR EM TEMPO REAL -->
      <div class="scheduler-bar">
        <div class="scheduler-info">
          <span class="clock-badge" id="clockNow">--:--:--</span>
          <span id="nextDispatchText">Calculando próximo disparo...</span>
        </div>
        <div class="scheduler-controls">
          <button type="button" class="icon-btn" id="btnJumpNext" style="display:none;">⬇️ Ir para oferta</button>
          <button type="button" class="icon-btn" id="btnSoundToggle">🔔 Som: Ligado</button>
          <button type="button" class="icon-btn" id="btnTestSound">🔊 Testar alerta</button>
          <button type="button" class="icon-btn" id="btnNotifyPerm">🖥️ Notificações</button>
        </div>
      </div>

      <!-- BANNER VISUAL SUTIL QUANDO CHEGA A HORA DE UM DISPARO -->
      <div id="dueBanner" class="due-banner hidden">
        <span id="dueBannerText">🔔 Hora de postar!</span>
        <div style="display:flex;gap:8px;flex-wrap:wrap;">
          <button type="button" class="btn btn-sm btn-copy" id="btnDueGo">Ir para a oferta</button>
          <button type="button" class="btn btn-sm" id="btnDueDismiss">Dispensar</button>
        </div>
      </div>

      <nav class="filters" aria-label="Filtros por canal">
        <button type="button" class="filter-btn active" data-filter="todos">Todos (Roteiro Intercalado)</button>
        <button type="button" class="filter-btn" data-filter="bairro">🏘️ Grupos do Bairro</button>
        <button type="button" class="filter-btn" data-filter="amigos">💬 Amigos / Resenha</button>
        <button type="button" class="filter-btn" data-filter="vip">🔥 Grupo VIP</button>
        <button type="button" class="filter-btn" data-filter="status">📱 Status (2 Telas)</button>
        <button type="button" class="filter-btn" data-filter="intermediaria">🌿 Mensagens Intermediárias</button>
      </nav>
    </div>
  </header>

  <main class="container" id="roteiroContainer"></main>

  <div class="toast" id="toast"></div>
  <canvas id="copyCanvas" class="hidden"></canvas>

  <script>
    const DATA_EDICAO = "{data_iso}";
    const STORAGE_CHECK_KEY = `alle_disparos_checks_${{DATA_EDICAO}}`;
    const STORAGE_ALERTED_KEY = `alle_disparos_alerted_${{DATA_EDICAO}}`;
    const STORAGE_SOUND_KEY = "alle_disparos_sound";
    const STORAGE_THEME_KEY = "alle_disparo_theme";
    const PORTAL_URL = "{PORTAL_URL}";

    const ROTEIRO = {roteiro_json};

    let filtroAtivo = "todos";
    let checks = loadJson(STORAGE_CHECK_KEY, {{}});
    let alerted = loadJson(STORAGE_ALERTED_KEY, {{}});
    let somAtivo = localStorage.getItem(STORAGE_SOUND_KEY) !== "off";
    let proximoAlvoId = null;
    let dueAlvoId = null;
    let audioCtx = null;

    function loadJson(key, fallback) {{
      try {{ return JSON.parse(localStorage.getItem(key) || "null") || fallback; }}
      catch {{ return fallback; }}
    }}

    function saveChecks() {{
      localStorage.setItem(STORAGE_CHECK_KEY, JSON.stringify(checks));
      atualizarProgresso();
    }}

    function saveAlerted() {{
      localStorage.setItem(STORAGE_ALERTED_KEY, JSON.stringify(alerted));
    }}

    function showToast(msg) {{
      const t = document.getElementById("toast");
      t.textContent = msg;
      t.classList.add("show");
      clearTimeout(showToast._timer);
      showToast._timer = setTimeout(() => t.classList.remove("show"), 2600);
    }}

    // Sino digital suave de 2 notas via Web Audio API (sem arquivo externo, volume discreto)
    function tocarAlertaSutil() {{
      if (!somAtivo) return;
      try {{
        const AudioContextClass = window.AudioContext || window.webkitAudioContext;
        if (!AudioContextClass) return;
        if (!audioCtx) audioCtx = new AudioContextClass();
        if (audioCtx.state === "suspended") audioCtx.resume();

        const now = audioCtx.currentTime;
        const notas = [587.33, 880.0]; // Ré5 -> Lá5 (acorde suave)
        notas.forEach((freq, i) => {{
          const osc = audioCtx.createOscillator();
          const gain = audioCtx.createGain();
          osc.type = "sine";
          osc.frequency.setValueAtTime(freq, now + i * 0.16);
          gain.gain.setValueAtTime(0.0001, now + i * 0.16);
          gain.gain.exponentialRampToValueAtTime(0.08, now + i * 0.16 + 0.04);
          gain.gain.exponentialRampToValueAtTime(0.0001, now + i * 0.16 + 0.55);
          osc.connect(gain);
          gain.connect(audioCtx.destination);
          osc.start(now + i * 0.16);
          osc.stop(now + i * 0.16 + 0.6);
        }});
      }} catch (e) {{
        // Silencioso caso o navegador bloqueie autoplay antes da primeira interação
      }}
    }}

    function notificarNavegador(titulo, corpo) {{
      if (!("Notification" in window) || Notification.permission !== "granted") return;
      try {{
        new Notification(titulo, {{ body: corpo, silent: true }});
      }} catch {{}}
    }}

    function esc(str) {{
      return String(str || "")
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;");
    }}

    function waUrl(texto) {{
      return `https://api.whatsapp.com/send?text=${{encodeURIComponent(texto)}}`;
    }}

    async function copiarTexto(texto, btn) {{
      try {{ await navigator.clipboard.writeText(texto); }}
      catch {{
        const ta = document.createElement("textarea");
        ta.value = texto;
        document.body.appendChild(ta);
        ta.select();
        document.execCommand("copy");
        ta.remove();
      }}
      if (btn) {{
        const orig = btn.dataset.orig || btn.innerHTML;
        btn.dataset.orig = orig;
        btn.innerHTML = "Copiado! ✅";
        setTimeout(() => {{ btn.innerHTML = orig; }}, 1800);
      }}
      showToast("Mensagem copiada! ✅");
    }}

    async function copiarImagem(url, nomeArquivo, btn) {{
      const orig = btn.dataset.orig || btn.innerHTML;
      btn.dataset.orig = orig;
      btn.innerHTML = "⏳ Copiando...";
      try {{
        const img = new Image();
        img.crossOrigin = "anonymous";
        await new Promise((resolve, reject) => {{
          img.onload = resolve;
          img.onerror = reject;
          img.src = url + (url.includes("?") ? "&" : "?") + "t=" + Date.now();
        }});
        const canvas = document.getElementById("copyCanvas");
        canvas.width = img.naturalWidth || 800;
        canvas.height = img.naturalHeight || 800;
        const ctx = canvas.getContext("2d");
        ctx.fillStyle = "#ffffff";
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.drawImage(img, 0, 0);
        const blob = await new Promise(resolve => canvas.toBlob(resolve, "image/png"));
        if (!blob || !navigator.clipboard || typeof ClipboardItem === "undefined") throw new Error("unsupported");
        await navigator.clipboard.write([new ClipboardItem({{ "image/png": blob }})]);
        btn.innerHTML = "Imagem copiada! ✅";
        showToast("Imagem copiada — cole com Ctrl+V no WhatsApp! ✅");
      }} catch {{
        btn.innerHTML = "⬇️ Baixando...";
        baixarImagem(url, nomeArquivo);
        showToast("Iniciando download da imagem.");
      }}
      setTimeout(() => {{ btn.innerHTML = orig; }}, 2200);
    }}

    async function baixarImagem(url, nomeArquivo) {{
      try {{
        const resp = await fetch(url);
        if (!resp.ok) throw new Error("fetch failed");
        const blob = await resp.blob();
        const blobUrl = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = blobUrl;
        a.download = nomeArquivo || "oferta-alle-store.webp";
        document.body.appendChild(a);
        a.click();
        a.remove();
        setTimeout(() => URL.revokeObjectURL(blobUrl), 1500);
      }} catch {{
        window.open(url, "_blank", "noopener,noreferrer");
      }}
    }}

    function ofertaConcluida(item) {{
      return ["bairro", "amigos", "vip", "status"].every(c => !!checks[`${{item.id}}__${{c}}`]);
    }}

    function toggleCheck(key) {{
      checks[key] = !checks[key];
      saveChecks();
      renderizar();
    }}

    function atualizarProgresso() {{
      let total = 0, feitos = 0;
      ROTEIRO.forEach(item => {{
        const keys = item.tipo === "oferta" ? ["bairro", "amigos", "vip", "status"] : ["grupos", "status"];
        keys.forEach(c => {{
          total++;
          if (checks[`${{item.id}}__${{c}}`]) feitos++;
        }});
      }});
      document.getElementById("statProgresso").textContent = `${{feitos}}/${{total}} enviados`;
    }}

    function minutosDeHorario(hhmm) {{
      if (!hhmm || !/^\\d{{2}}:\\d{{2}}$/.test(hhmm)) return null;
      const [h, m] = hhmm.split(":").map(Number);
      return h * 60 + m;
    }}

    function atualizarAgendador() {{
      const agora = new Date();
      const hh = String(agora.getHours()).padStart(2, "0");
      const mm = String(agora.getMinutes()).padStart(2, "0");
      const ss = String(agora.getSeconds()).padStart(2, "0");
      document.getElementById("clockNow").textContent = `${{hh}}:${{mm}}:${{ss}}`;

      const segAgora = agora.getHours() * 3600 + agora.getMinutes() * 60 + agora.getSeconds();
      const ofertas = ROTEIRO.filter(i => i.tipo === "oferta" && i.horario);

      let proxima = null;
      let menorDiff = Infinity;
      let vencidaAgora = null;

      ofertas.forEach(of => {{
        const mins = minutosDeHorario(of.horario);
        if (mins === null) return;
        const secAlvo = mins * 60;
        const diff = secAlvo - segAgora;
        const cardEl = document.getElementById(`card-${{of.id}}`);
        const concluida = ofertaConcluida(of);

        // Janela de disparo ativo: do minuto exato até +15 min (se ainda não concluída)
        const naHora = !concluida && diff <= 0 && diff >= -900;
        if (cardEl) cardEl.classList.toggle("is-due", naHora);

        if (naHora && !vencidaAgora) vencidaAgora = of;

        if (!concluida && diff <= 0 && diff >= -120 && !alerted[of.id]) {{
          alerted[of.id] = true;
          saveAlerted();
          tocarAlertaSutil();
          notificarNavegador(`🔔 Hora do Disparo (${{of.horario}})`, of.titulo);
          mostrarBannerDue(of);
          showToast(`🔔 Hora de postar (${{of.horario}}): ${{of.titulo.slice(0, 42)}}...`);
        }}

        if (!concluida && diff > 0 && diff < menorDiff) {{
          menorDiff = diff;
          proxima = of;
        }}
      }});

      const txtEl = document.getElementById("nextDispatchText");
      const btnJump = document.getElementById("btnJumpNext");

      if (vencidaAgora) {{
        proximoAlvoId = vencidaAgora.id;
        txtEl.innerHTML = `<strong>🔔 Na hora agora (${{vencidaAgora.horario}}):</strong> ${{esc(vencidaAgora.titulo.slice(0, 52))}}`;
        btnJump.style.display = "inline-flex";
      }} else if (proxima) {{
        proximoAlvoId = proxima.id;
        const fh = String(Math.floor(menorDiff / 3600)).padStart(2, "0");
        const fm = String(Math.floor((menorDiff % 3600) / 60)).padStart(2, "0");
        const fs = String(menorDiff % 60).padStart(2, "0");
        txtEl.innerHTML = `⏳ Próximo disparo às <strong>${{proxima.horario}}</strong> (em <strong>${{fh}}:${{fm}}:${{fs}}</strong>) — ${{esc(proxima.titulo.slice(0, 44))}}`;
        btnJump.style.display = "inline-flex";
      }} else {{
        proximoAlvoId = null;
        txtEl.textContent = "✅ Todos os disparos agendados de hoje concluídos ou já passaram.";
        btnJump.style.display = "none";
      }}
    }}

    function mostrarBannerDue(of) {{
      dueAlvoId = of.id;
      document.getElementById("dueBannerText").textContent = `🔔 Hora do disparo (${{of.horario}}): ${{of.titulo}}`;
      document.getElementById("dueBanner").classList.remove("hidden");
    }}

    function criarSubCardCanal(checkKey, canalId, titulo, texto) {{
      const enviado = !!checks[checkKey];
      const visivel = filtroAtivo === "todos" || filtroAtivo === canalId;
      return `
        <div class="channel-card ${{enviado ? "is-sent" : ""}} ${{visivel ? "" : "hidden"}}" data-channel="${{canalId}}">
          <div class="channel-head">
            <span class="channel-title">${{titulo}}</span>
            <button type="button" class="btn btn-sm btn-check ${{enviado ? "sent" : ""}}" data-check="${{checkKey}}">
              ${{enviado ? "✅ Enviado" : "☐ Marcar como Enviado"}}
            </button>
          </div>
          <pre class="msg-pre">${{esc(texto)}}</pre>
          <div class="card-actions">
            <button type="button" class="btn btn-copy" data-copy="${{encodeURIComponent(texto)}}">📋 Copiar Mensagem</button>
            <a class="btn btn-wa" href="${{waUrl(texto)}}" target="_blank" rel="noopener noreferrer">📲 Enviar no WhatsApp</a>
          </div>
        </div>
      `;
    }}

    function criarSubCardStatus(checkKey, tela1, tela2) {{
      const enviado = !!checks[checkKey];
      const visivel = filtroAtivo === "todos" || filtroAtivo === "status";
      return `
        <div class="channel-card ${{enviado ? "is-sent" : ""}} ${{visivel ? "" : "hidden"}}" data-channel="status">
          <div class="channel-head">
            <span class="channel-title">📱 Status do WhatsApp (2 Telas)</span>
            <button type="button" class="btn btn-sm btn-check ${{enviado ? "sent" : ""}}" data-check="${{checkKey}}">
              ${{enviado ? "✅ Enviado" : "☐ Marcar como Enviado"}}
            </button>
          </div>
          <div class="status-screens">
            <div class="screen-box">
              <span class="screen-tag">Tela 1 — Legenda com Imagem do Produto</span>
              <pre class="msg-pre">${{esc(tela1)}}</pre>
              <div class="card-actions">
                <button type="button" class="btn btn-sm btn-copy" data-copy="${{encodeURIComponent(tela1)}}">📋 Copiar Tela 1</button>
                <a class="btn btn-sm btn-wa" href="${{waUrl(tela1)}}" target="_blank" rel="noopener noreferrer">📲 WhatsApp (Tela 1)</a>
              </div>
            </div>
            <div class="screen-box">
              <span class="screen-tag">Tela 2 — Texto Puro com Link Direto</span>
              <pre class="msg-pre">${{esc(tela2)}}</pre>
              <div class="card-actions">
                <button type="button" class="btn btn-sm btn-copy" data-copy="${{encodeURIComponent(tela2)}}">📋 Copiar Tela 2</button>
                <a class="btn btn-sm btn-wa" href="${{waUrl(tela2)}}" target="_blank" rel="noopener noreferrer">📲 WhatsApp (Tela 2)</a>
              </div>
            </div>
          </div>
        </div>
      `;
    }}

    function renderizar() {{
      const container = document.getElementById("roteiroContainer");
      document.getElementById("statOfertas").textContent = `${{ROTEIRO.filter(i => i.tipo === "oferta").length}} ofertas`;
      document.getElementById("statInter").textContent = `${{ROTEIRO.filter(i => i.tipo === "intermediaria").length}} intermediárias`;

      container.innerHTML = ROTEIRO.map(item => {{
        if (item.tipo === "intermediaria") {{
          const visivel = filtroAtivo === "todos" || filtroAtivo === "intermediaria";
          return `
            <section class="inter-block ${{visivel ? "" : "hidden"}}">
              <div>
                <span class="inter-label">🌿 MENSAGEM INTERMEDIÁRIA • ${{esc(item.ordem)}}</span>
                <h2 class="offer-title" style="margin-top:4px;">${{esc(item.tema)}}</h2>
              </div>
              <div class="channels-grid">
                ${{criarSubCardCanal(`${{item.id}}__grupos`, filtroAtivo === "intermediaria" ? "intermediaria" : "todos", "💬 Versão para Grupos", item.versaoGrupos)}}
                ${{criarSubCardCanal(`${{item.id}}__status`, filtroAtivo === "intermediaria" ? "intermediaria" : "todos", "📱 Versão Curta (Status 1 Tela)", item.versaoStatus)}}
              </div>
            </section>
          `;
        }}

        const visivelOferta = filtroAtivo !== "intermediaria";
        return `
          <section id="card-${{esc(item.id)}}" class="offer-block glass ${{visivelOferta ? "" : "hidden"}}">
            <div class="offer-header">
              <div class="img-box">
                <img src="${{esc(item.imagem)}}" alt="${{esc(item.titulo)}}" loading="lazy" />
                <div class="img-actions">
                  <button type="button" class="btn btn-sm btn-copy" data-copy-img="${{esc(item.imagem)}}" data-img-name="${{esc(item.id)}}.png">🖼️ Copiar Imagem</button>
                  <button type="button" class="btn btn-sm" data-download-img="${{esc(item.imagem)}}" data-img-name="${{esc(item.id)}}.webp">⬇️ Baixar Imagem</button>
                  <a class="btn btn-sm" href="${{esc(item.imagem)}}" target="_blank" rel="noopener noreferrer">↗️ Abrir Imagem</a>
                </div>
              </div>

              <div class="offer-meta">
                <div class="badges">
                  <span class="badge step">🕒 ${{esc(item.ordem)}}</span>
                  <span class="badge">${{esc(item.categoria)}}</span>
                  <span class="badge">${{esc(item.selo)}}</span>
                </div>
                <h2 class="offer-title">${{esc(item.titulo)}}</h2>
                <div class="offer-price">
                  ${{item.precoDe ? `<span class="price-old">De ${{esc(item.precoDe)}}</span>` : ""}}
                  <span class="price-now">${{esc(item.precoPor)}}</span>
                  ${{item.desconto ? `<span class="badge">${{esc(item.desconto)}}</span>` : ""}}
                </div>
                <a class="offer-link" href="${{esc(item.link)}}" target="_blank" rel="noopener noreferrer">🔗 ${{esc(item.link)}}</a>
              </div>
            </div>

            <div class="channels-grid">
              ${{criarSubCardCanal(`${{item.id}}__bairro`, "bairro", "🏘️ Canal 1 — Grupos do Bairro", item.canais.bairro)}}
              ${{criarSubCardCanal(`${{item.id}}__amigos`, "amigos", "💬 Canal 2 — Amigos / Resenha", item.canais.amigos)}}
              ${{criarSubCardCanal(`${{item.id}}__vip`, "vip", "🔥 Canal 3 — Grupo VIP Alle Store", item.canais.vip)}}
              ${{criarSubCardStatus(`${{item.id}}__status`, item.canais.statusTela1, item.canais.statusTela2)}}
            </div>
          </section>
        `;
      }}).join("");

      container.querySelectorAll("[data-copy]").forEach(b => b.addEventListener("click", () => copiarTexto(decodeURIComponent(b.dataset.copy), b)));
      container.querySelectorAll("[data-check]").forEach(b => b.addEventListener("click", () => toggleCheck(b.dataset.check)));
      container.querySelectorAll("[data-copy-img]").forEach(b => b.addEventListener("click", () => copiarImagem(b.dataset.copyImg, b.dataset.imgName, b)));
      container.querySelectorAll("[data-download-img]").forEach(b => b.addEventListener("click", () => baixarImagem(b.dataset.downloadImg, b.dataset.imgName)));
      atualizarProgresso();
      atualizarAgendador();
    }}

    document.querySelectorAll(".filter-btn").forEach(btn => {{
      btn.addEventListener("click", () => {{
        filtroAtivo = btn.dataset.filter;
        document.querySelectorAll(".filter-btn").forEach(b => b.classList.toggle("active", b === btn));
        renderizar();
      }});
    }});

    document.getElementById("btnResetChecklist").addEventListener("click", () => {{
      checks = {{}};
      alerted = {{}};
      saveChecks();
      saveAlerted();
      renderizar();
      showToast("Checklist e alertas de hoje resetados!");
    }});

    const btnSound = document.getElementById("btnSoundToggle");
    function atualizarBotaoSom() {{
      btnSound.textContent = somAtivo ? "🔔 Som: Ligado" : "🔇 Som: Mudo";
      localStorage.setItem(STORAGE_SOUND_KEY, somAtivo ? "on" : "off");
    }}
    atualizarBotaoSom();
    btnSound.addEventListener("click", () => {{
      somAtivo = !somAtivo;
      atualizarBotaoSom();
      if (somAtivo) tocarAlertaSutil();
    }});

    document.getElementById("btnTestSound").addEventListener("click", () => {{
      somAtivo = true;
      atualizarBotaoSom();
      tocarAlertaSutil();
      showToast("🔔 Alerta sonoro sutil ativado e testado!");
    }});

    document.getElementById("btnNotifyPerm").addEventListener("click", async () => {{
      if (!("Notification" in window)) {{
        showToast("Este navegador não suporta notificações.");
        return;
      }}
      const perm = await Notification.requestPermission();
      showToast(perm === "granted" ? "🖥️ Notificações ativadas!" : "Permissão de notificação não concedida.");
    }});

    document.getElementById("btnJumpNext").addEventListener("click", () => {{
      if (proximoAlvoId) document.getElementById(`card-${{proximoAlvoId}}`)?.scrollIntoView({{ behavior: "smooth" }});
    }});
    document.getElementById("btnDueGo").addEventListener("click", () => {{
      if (dueAlvoId) document.getElementById(`card-${{dueAlvoId}}`)?.scrollIntoView({{ behavior: "smooth" }});
      document.getElementById("dueBanner").classList.add("hidden");
    }});
    document.getElementById("btnDueDismiss").addEventListener("click", () => {{
      document.getElementById("dueBanner").classList.add("hidden");
    }});

    const btnTheme = document.getElementById("btnTheme");
    function aplicarTema(tema) {{
      document.documentElement.classList.toggle("dark", tema === "dark");
      btnTheme.textContent = tema === "dark" ? "☀️ Claro" : "🌙 Escuro";
      localStorage.setItem(STORAGE_THEME_KEY, tema);
    }}
    aplicarTema(localStorage.getItem(STORAGE_THEME_KEY) || "light");
    btnTheme.addEventListener("click", () => aplicarTema(document.documentElement.classList.contains("dark") ? "light" : "dark"));

    renderizar();
    setInterval(atualizarAgendador, 1000);
  </script>
</body>
</html>
"""
    ARQUIVO_DISPAROS.write_text(html, encoding="utf-8")


def main() -> None:
    parser = argparse.ArgumentParser(description="Atualiza produtos.json e gera disparos.html com agendador e alertas.")
    parser.add_argument("--links", type=Path, default=ARQUIVO_LINKS_PADRAO, help="Arquivo .txt com links do Mercado Livre.")
    parser.add_argument("--apenas-painel", action="store_true", help="Apenas regenera disparos.html a partir do produtos.json atual.")
    parser.add_argument("--substituir", action="store_true", help="Substitui o catálogo atual pelos itens extraídos do arquivo de links.")
    args = parser.parse_args()

    existentes: list[dict[str, Any]] = []
    if ARQUIVO_PRODUTOS.exists():
        existentes = json.loads(ARQUIVO_PRODUTOS.read_text(encoding="utf-8"))

    novos_itens: list[dict[str, Any]] = []
    if not args.apenas_painel and args.links.exists():
        if requests is None or BeautifulSoup is None:
            raise SystemExit("Instale requests e beautifulsoup4: pip install requests beautifulsoup4")

        linhas = [
            l.strip() for l in args.links.read_text(encoding="utf-8").splitlines()
            if l.strip() and not l.strip().startswith("#")
        ]
        sessao = requests.Session()
        usados: dict[str, int] = {}

        print(f"Lendo {len(linhas)} linha(s) de '{args.links.name}'...")
        for i, linha in enumerate(linhas, start=1):
            horario, url_extracao, link_afiliado = parse_linha_entrada(linha)
            if not url_extracao:
                continue
            print(f"[{i}/{len(linhas)}] Extraindo: {url_extracao[:70]}...")
            dados = extrair_produto_ml(url_extracao, sessao)
            if dados["status"] != "OK":
                print(f"  -> Ignorado ({dados['status']})")
                continue
            if not horario:
                horario = sugerir_horario(adivinhar_categoria(dados["titulo"]), dados.get("preco"), usados)
            novos_itens.append(montar_produto_json(dados, link_afiliado, horario))
            time.sleep(1.2)

    catalogo_bruto = novos_itens if (args.substituir and novos_itens) else (novos_itens + existentes)
    catalogo_final = deduplicar_e_intercalar(catalogo_bruto)

    # Garante horarioDisparo preenchido nos itens do catálogo
    usados_finais: dict[str, int] = {}
    for p in catalogo_final:
        h = str(p.get("horarioDisparo") or "").strip()
        if re.fullmatch(r"\d{2}:\d{2}", h):
            usados_finais[h] = usados_finais.get(h, 0) + 1
    for p in catalogo_final:
        h = str(p.get("horarioDisparo") or "").strip()
        if not re.fullmatch(r"\d{2}:\d{2}", h):
            p["horarioDisparo"] = sugerir_horario(str(p.get("categoria", "casa")), p.get("preco"), usados_finais)

    ARQUIVO_PRODUTOS.write_text(json.dumps(catalogo_final, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    gerar_disparos_html(catalogo_final)

    print(f"OK! produtos.json ({len(catalogo_final)} itens) e disparos.html atualizados com sucesso.")


if __name__ == "__main__":
    main()
