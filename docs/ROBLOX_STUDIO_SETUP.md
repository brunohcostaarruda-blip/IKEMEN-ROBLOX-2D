# Roblox Studio setup

The repository stores source files. It does not automatically create Roblox Instances from folders.

## 1. Movement prototype

1. Create a new Baseplate experience in Roblox Studio.
2. Under `ReplicatedStorage`, create a Folder named `Shared`.
3. Inside `Shared`, create ModuleScripts named `Config` and `CombatConfig`. Paste the matching files from `src/ReplicatedStorage/Shared/`.
4. Under `StarterPlayer > StarterPlayerScripts`, create LocalScripts named `Fighter2D`, `BasicAttack`, and `HealthHUD`. Paste the matching files from `src/StarterPlayer/StarterPlayerScripts/`.
5. Under `ServerScriptService`, create a Folder named `Combat`. Inside it, create a Script named `CombatServer` and paste `src/ServerScriptService/Combat/CombatServer.server.lua`.
6. Press Play. Move with A/D or arrow keys, jump with Space, attack with J, and hold K to block. Touch devices receive on-screen action buttons.
7. Add a wide anchored floor and place the spawn point near its center.

## 2. Basic attack prototype

The client sends attack and block requests. The server enforces the attack cooldown, advances a three-step combo, checks a hit area in front of the fighter, and applies damage. A successful block reduces damage; an unblocked hit briefly stuns and knocks the target back. `HealthHUD` displays the local fighter's health.

## Current limitations

- This is an early prototype, not a finished fighting game.
- Character-specific attack animations, blocking, combo chains, opponent health bars, rounds, and polished arena boundaries are not implemented. The current hit reaction and block are only basic prototypes. Blocking currently works in any direction; directional guard and proper recovery animations are future work.
- The initial movement script is a prototype and still needs playtesting and refinement in Roblox Studio.
- Do not treat client-owned character physics as fully cheat-proof; competitive movement will need additional server-side validation.
- The GitHub repository stores source code. Roblox Studio is required to assemble, run, test, and publish the experience.

## Next milestone

Add real character animation assets, directional blocking, and a proper side-view arena.
