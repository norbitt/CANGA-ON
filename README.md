# CANGAÇON

Jogo de ação 2D em pixel art 8-bit ambientado no **Sertão Nordestino de 1938**, combinando física caótica e arenas verticais ao estilo *Superfighters* com combos aéreos, *hitstop*, *screen shake* e ritmo de *Hack and Slash*.

## Elenco Jogável
- **Lampião** — Equilibrado, combo de peixeira veloz com forte lançamento aéreo (*juggle*).
- **Maria Bonita** — Alta velocidade e mobilidade aérea, garrucha dupla.
- **Corisco** — Dano pesado, alto knockback e rifle com projéteis perfurantes.
- **Dadá** — Bacamarte com recuo físico real para reposicionamento e impulso aéreo.

## Fases e Chefes
1. **Fase I — Vila de Piranhas** (entardecer, andaimes e taipa) · **Tenente Zé Rufino**
2. **Fase II — Raso da Catarina** (noite, ponte de corda e abismo letal) · **Capitão João Bezerra**
3. **Fase III — Grota do Angico** (amanhecer, confronto final) · **Coronel Mandante**

## Controles
| Tecla | Ação |
| --- | --- |
| `A` / `D` ou Setas | Mover |
| `Espaço` / `W` | Pular (pulo duplo + *coyote time*) |
| `S` / `↓` | Descer plataforma *one-way* (ou atirar p/ baixo com bacamarte no ar) |
| `J` / `Z` | Combo de 3 golpes de peixeira (3º golpe ou `W`+golpe lança ao ar) |
| `K` / `X` | Atirar (com munição zerada, arremessa a arma!) |
| `E` / `C` | Arremessar arma para atordoar e estender combos |
| `Q` / `Tab` | Trocar arma |
| `Shift` / `L` | Dash com janela de invencibilidade |
| `1` – `4` | Troca rápida de personagem |
| `M` | Ligar/desligar som |
| `P` / `Esc` | Pausar |

## Como rodar localmente
Requer **Node.js 18+**:

```bash
npm install
npm run dev
```

Build de produção:

```bash
npm run build
npm run preview
```

## Versão Godot 4 (GDScript)
O repositório também inclui uma implementação completa para **Godot 4.3+** na pasta [`godot/`](./godot):
1. Abra o Godot 4.3+ e clique em **Importar**.
2. Selecione `godot/project.godot`.
3. Pressione **F5** para jogar (tudo procedural, sem dependências externas de assets).

## Estrutura do projeto
```
src/
  engine/        # loop fixo, hitstop, câmera, screen shake, input, física, sprites procedurais e partículas
  entities/      # jogador, inimigos, chefes, projéteis, armas arremessáveis, props e pickups
  stages/        # as 3 arenas verticais, plataformas one-way, abismos, ondas e spawns
  audio/         # sintetizador chiptune 8-bit via Web Audio API (SFX + pulso de baião)
  ui/            # HUD de xilogravura/cordel, medidor de rank/estilo e telas de fluxo
  data/          # configurações, elenco, armas, ranks e tipos
  main.ts        # orquestração e inicialização
public/assets/   # spritesheets opcionais (fallback procedural automático)
```
