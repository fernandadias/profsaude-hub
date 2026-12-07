#!/bin/zsh
# Refaz imagens/estante3d-imagens.js: a cruz e as seis thumbs em data URL, para a estante em 3D
# funcionar quando o hub é aberto direto do disco (file://). Rodar de dentro de hub/ sempre que
# a cruz ou alguma thumb mudar:  zsh gerar-imagens-3d.sh
set -e
cd "$(dirname "$0")"
tmp=$(mktemp -d)
{
  echo "/* Gerado por gerar-imagens-3d.sh para a estante em 3D quando o hub é aberto direto do disco (file://):"
  echo "   lá o Chrome não deixa imagem local virar textura de WebGL, e em data URL deixa."
  echo "   No site publicado este arquivo não é carregado. */"
  echo "window.ESTANTE3D_IMAGENS = {"
  echo "  cruz: \"data:image/png;base64,$(base64 -i imagens/cruz.png | tr -d '\n')\","
  for f in imagens/thumbs/*-800.webp; do
    id=$(basename "$f" -800.webp)
    magick "$f" -resize 480x300 -quality 78 "$tmp/$id.jpg"
    echo "  \"$id\": \"data:image/jpeg;base64,$(base64 -i "$tmp/$id.jpg" | tr -d '\n')\","
  done
  echo "};"
} > imagens/estante3d-imagens.js
rm -rf "$tmp"
echo "ok: imagens/estante3d-imagens.js"
