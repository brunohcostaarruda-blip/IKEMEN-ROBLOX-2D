# IKEMEN GO Web — port para navegador

Este projeto prepara uma versão WebAssembly do IKEMEN GO para rodar no navegador, baseada no port WebAssembly de `mathmati/fiiight`, branch `upstream-wasm-port`.

## Recursos previstos
- Engine IKEMEN GO compilada para WebAssembly e executada no navegador.
- Renderização WebGL2, áudio WebAudio e controles de toque.
- Importação de ZIPs com personagens, stages ou um pacote MUGEN/IKEMEN completo.
- Armazenamento local do pacote importado no navegador (IndexedDB).
- Inclusão automática de personagens e stages no `data/select.def` quando o pacote não traz seu próprio arquivo.

## Importar conteúdo
No site, abra **Load your own game / Import ZIP** e selecione um ZIP de conteúdo MUGEN/IKEMEN. O carregador do port aceita pacote completo ou personagem individual compactado. A importação fica armazenada no navegador/dispositivo em que foi feita.

## Limitações conhecidas do port Web
- Netplay ainda não está disponível.
- Música em formatos tracker como XM/MOD/IT/S3M não está disponível na versão Web.
- Sombras de modelos 3D têm limitações no WebGL2.
- A compatibilidade de cada personagem depende dos arquivos e recursos que ele utiliza.

## Créditos e licenças
- IKEMEN GO: https://github.com/ikemen-engine/Ikemen-GO — licença MIT.
- Port WebAssembly: https://github.com/mathmati/fiiight — consultar licença e avisos do projeto original.
- Assets do screenpack e personagens de terceiros mantêm suas próprias licenças e créditos.

O workflow deste repositório baixa o código-fonte do port WebAssembly e compila o site. Não é uma reimplementação da engine em JavaScript.
