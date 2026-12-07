# publicar.ps1
git status -s
git add produtos.json anuncios.json disparo.html
git commit -m "chore(catalog): atualiza ofertas, anuncios e painel disparo.html"
git push