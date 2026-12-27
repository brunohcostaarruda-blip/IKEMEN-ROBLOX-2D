# Roblox Studio setup

The repository stores source files. It does not automatically create Roblox Instances from folders.

## 1. Movement prototype

1. Create a new Baseplate experience in Roblox Studio.
2. Under `ReplicatedStorage`, create a Folder named `Shared`.
3. Inside `Shared`, create ModuleScripts named `Config`, `CombatConfig`, and `CharacterCatalog`. Paste the matching files from `src/ReplicatedStorage/Shared/`.
4. Under `StarterPlayer > StarterPlayerScripts`, create LocalScripts named `Fighter2D`, `BasicAttack`, `HealthHUD`, and `CharacterSelect`. Paste the matching files from `src/StarterPlayer/StarterPlayerScripts/`.
5. Under `ServerScriptService`, create a Folder named `Combat`. Inside it, create Scripts named `CombatServer` and `CharacterSelectServer`. Paste the matching server files from `src/ServerScriptService/Combat/`.
6. Press Play. The character selection screen should appear. Choose the temporary training fighter and confirm. Move with A/D or arrow keys, jump with Space, attack with J, and hold K to block. Touch devices receive on-screen action buttons.
7. Add a wide anchored floor and place the spawn point near its center.

## 2. Character catalog and selection

`CharacterCatalog.lua` is the central registry for the roster. Each entry has an ID, display name, description, source format, portrait/sprite asset fields, and animation asset fields. The selection screen reads this catalog automatically. The server checks the requested ID against the same catalog before saving it as the player's `SelectedFighterId` attribute.

To add an imported fighter later, its assets and converted animation data must first be uploaded/created as Roblox assets. Then add its catalog entry and ID to `Order`. Empty asset fields are intentional placeholders; they are not working animations or portraits yet.

## 3. Basic attack prototype

The client sends attack and block requests. The server enforces the attack cooldown, advances a three-step combo, checks a hit area in front of the fighter, and applies damage. A successful block reduces damage; an unblocked hit briefly stuns and knocks the target back. `HealthHUD` displays the local fighter's health.

## Current limitations

- This is an early prototype, not a finished fighting game.
- The current training entry is only a roster/selection placeholder. No MUGEN/IKEMEN character has been imported yet.
- Character-specific sprites, attack animations, blocking, combo chains, opponent health bars, rounds, and polished arena boundaries are not implemented. The current hit reaction and block are only basic prototypes. Blocking currently works in any direction; directional guard and proper recovery animations are future work.
- The initial movement script is a prototype and still needs playtesting and refinement in Roblox Studio.
- Do not treat client-owned character physics as fully cheat-proof; competitive movement will need additional server-side validation.
- The GitHub repository stores source code. Roblox Studio is required to assemble, run, test, and publish the experience. GitHub commits do not automatically create Roblox assets or Instances.

## Next milestone

Build the character asset conversion pipeline and connect selected fighter definitions to the in-game sprite/animation renderer.
