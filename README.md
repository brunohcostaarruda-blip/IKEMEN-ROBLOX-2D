# IKEMEN 2D

Projeto de jogo de luta 2D inspirado em MUGEN/IKEMEN, agora direcionado a **PWA (Progressive Web App)** para funcionar no iPhone sem exigir computador para o desenvolvimento cotidiano.

## Versão atual

O protótipo web fica na raiz do repositório:

- `index.html`: menu, seleção provisória de lutador e arena.
- `style.css`: interface adaptável a telas de celular e orientação horizontal.
- `game.js`: controles touch/teclado, movimento, pulo, ataque, defesa, combo simples e CPU básica.
- `manifest.json`: configuração instalável como PWA.
- `sw.js`: cache básico para abrir recursos já visitados mesmo offline.
- `icon.svg`: ícone do app.

Os lutadores atuais são bonecos provisórios desenhados em CSS. **Nenhum personagem MUGEN foi importado ainda.**

## Como testar no iPhone

1. Ative GitHub Pages nas configurações do repositório: **Settings → Pages → Build and deployment → Source: GitHub Actions**.
2. Aguarde a execução do workflow de publicação.
3. Abra o endereço publicado no Safari.
4. Use Compartilhar → Adicionar à Tela de Início.
5. Para melhor experiência, gire o iPhone na horizontal.

## Desenvolvimento pelo celular

Os arquivos podem ser editados diretamente pelo GitHub no Safari ou no app GitHub. Cada commit atualiza o site após a publicação automática.

## Próximas etapas

1. Melhorar o motor de luta e o comportamento da CPU.
2. Trocar os bonecos provisórios por spritesheets reais.
3. Criar o pipeline de conversão de personagens MUGEN (DEF, SFF, AIR, CMD e CNS).
4. Adicionar cenários, efeitos, áudio, especiais e supers.
5. Otimizar desempenho, memória e modo offline no iOS.

## Sobre a pasta antiga `src/`

A pasta `src/` contém o protótipo anterior em Luau para Roblox. Ela foi mantida como referência histórica, mas **não faz parte da versão PWA**.

## Limitações

- O PWA é um app web instalável pela Tela de Início, não um IPA nativo da App Store.
- A primeira versão é um protótipo e ainda não contém personagens MUGEN reais.
- O funcionamento offline depende de o site ter sido aberto online ao menos uma vez e de os recursos terem sido armazenados no cache.
