# CANGAÇON — Versão Godot 4 (GDScript)

Projeto **Godot 4.3+** (compatível com GL Compatibility) com renderização pixel art procedural (`480×270`, filtro *Nearest*), sem dependências externas de assets.

## Como abrir e rodar
1. Baixe e abra o **Godot 4.3 ou superior** (versão padrão, não precisa .NET).
2. Clique em **Importar** e selecione o arquivo `godot/project.godot`.
3. Pressione **F5** para jogar!

## Controles
| Tecla | Ação |
| --- | --- |
| `A` / `D` ou Setas | Mover |
| `Espaço` / `W` / `↑` | Pular (pulo duplo + *coyote time*) |
| `S` / `↓` | Descer plataforma *one-way* (ou bacamarte p/ baixo no ar) |
| `J` / `Z` | Combo de 3 golpes de peixeira (3º golpe ou `W`+golpe lança ao ar) |
| `K` / `X` | Atirar (munição zerada arremessa a arma!) |
| `E` / `C` | Arremessar arma para atordoar |
| `Q` / `Tab` | Trocar arma |
| `Shift` / `L` | Dash com invencibilidade |
| `1` – `4` | Troca rápida de personagem |
| `M` | Ligar/desligar som |
| `P` / `Esc` | Pausar |

## Estrutura
- `scenes/main_menu.tscn` — Menu principal com seleção de elenco e fases
- `scenes/arena.tscn` — Cena principal de combate e câmera
- `scripts/autoload/game_state.gd` — Elenco, armas, ranks, estado e mapeamento de teclas
- `scripts/autoload/sfx.gd` — Sintetizador chiptune 8-bit via `AudioStreamGenerator`
- `scripts/stages/stage_data.gd` — As 3 arenas (*Vila de Piranhas*, *Raso da Catarina*, *Grota do Angico*)
- `scripts/stages/arena.gd` — Loop de ondas, chefes, explosões em cadeia, hitstop, shake e partículas
- `scripts/entities/` — `player.gd`, `enemy.gd`, `boss.gd`, `projectile.gd`, `thrown_weapon.gd`, `stage_prop.gd`, `pickup.gd`
- `scripts/ui/` — `main_menu.gd` e `hud.gd`
