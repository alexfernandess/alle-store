# publicar.ps1
git status -s
git add produtos.json anuncios.json disparos.html
git commit -m "chore(catalog): atualiza ofertas, anuncios e painel disparos.html"
git push