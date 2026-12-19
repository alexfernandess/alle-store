# Checklist Anti-Erro de Ofertas — AlleStore

Regra de ouro: **nunca divulgue uma oferta nos grupos ou Status sem ela estar cadastrada, validada e visível em `alletechstore.com.br`.**

## Fluxo em 4 Passos

### 1. Cadastrar no portal + organizar imagem
- Salve a imagem do produto em `img/produtos/<id-do-produto>.<ext>` (minúsculas, sem espaços nem acentos).
- Adicione o objeto em `produtos.json` com `"status": "ativo"` (ou `"pendente"` enquanto faltar imagem/link) e preencha `id`, `titulo`, `categoria`, `preco_por`, `link` e `imagem`.

### 2. Rodar o validador automático
No terminal, na raiz do repositório:
```bash
node scripts/validar_ofertas.mjs
```
Para testar também se todos os links respondem sem erro HTTP (404/quebrado):
```bash
node scripts/validar_ofertas.mjs --check-http
```
- Se retornar **erro (`exit code 1`)**, corrija as pendências apontadas antes de subir.
- Divulgue apenas os itens listados em **"LISTA LIBERADA PARA DIVULGAÇÃO"**.

### 3. Publicar na `main` e conferir no ar
```bash
git add img/produtos produtos.json
git commit -m "feat(vitrine): atualiza ofertas validadas"
git push origin main
```
- Abra **`https://alletechstore.com.br`** (com `Ctrl + F5`), confira se a imagem carregou sem quebra, o preço está correto e o botão **"Ver oferta no ML"** abre o produto certo.

### 4. Só então disparar a copy / Status nos grupos
- Com a vitrine conferida no ar, envie a copy/Status nos grupos de WhatsApp direcionando para o link validado e para o portal `https://alletechstore.com.br`.
