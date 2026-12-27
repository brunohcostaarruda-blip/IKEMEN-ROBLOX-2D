# IKEMEN-ROBLOX-2D

Projeto de um jogo de luta 2D tradicional inspirado na estrutura de jogos MUGEN/IKEMEN, reconstruído para funcionar dentro do Roblox.

## Objetivo

Criar uma experiência de luta 2D com:
- movimentação lateral, pulo, agachamento e defesa;
- ataques normais, especiais, combos e hitstun;
- barras de vida e energia;
- seleção de personagens e cenários;
- suporte futuro a partidas multiplayer.

## Decisão técnica importante

O Roblox não executa diretamente o binário Go do IKEMEN GO nem seus arquivos de engine. Este projeto recria os sistemas de jogo em Luau, usando o IKEMEN como referência de comportamento e formato de conteúdo quando viável. Os personagens e recursos precisarão ser adaptados para formatos compatíveis com Roblox.

## Arquitetura planejada

- `ReplicatedStorage/Shared`: configurações, definições de golpes e módulos compartilhados.
- `ServerScriptService/Combat`: validação de combate e estado autoritativo da partida.
- `StarterPlayer/StarterPlayerScripts`: controles, câmera e apresentação 2D.
- `Workspace/Arena`: cenário e pontos de spawn.

## Etapas

1. Base 2D: câmera lateral, plano de movimentação e controles.
2. Combate: estados, ataques, colisões, dano, defesa e hitstun.
3. Interface: vida, energia, cronômetro e HUD.
4. Conteúdo: personagens, animações, efeitos sonoros e cenários.
5. Seleção de personagens, partidas e multiplayer.
6. Otimização para dispositivos móveis.

## Desenvolvimento

O projeto está sendo organizado para desenvolvimento e testes pelo Roblox Studio. O GitHub guarda os scripts e a documentação; a execução e publicação do jogo acontecem no Roblox Studio.

## Status

Em fase inicial de arquitetura.