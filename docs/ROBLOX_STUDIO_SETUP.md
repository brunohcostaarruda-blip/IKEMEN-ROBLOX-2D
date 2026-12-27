# Roblox Studio setup

The repository stores source files. It does not automatically create Roblox Instances from folders.

## First movement prototype

1. Open Roblox Studio and create a new Baseplate experience.
2. In Explorer, create a Folder named `Shared` under `ReplicatedStorage`.
3. Create a `ModuleScript` named `Config` inside `ReplicatedStorage/Shared`; paste the contents of `src/ReplicatedStorage/Shared/Config.lua`.
4. In `StarterPlayer > StarterPlayerScripts`, create a `LocalScript` named `Fighter2D`; paste the contents of `src/StarterPlayer/StarterPlayerScripts/Fighter2D.client.lua`.
5. Press Play. Use A/D or the arrow keys to move, Space to jump. Touch devices receive on-screen movement and jump action buttons.
6. For a useful test arena, add a wide anchored floor and keep the spawn point near the center.

## Prototype limitations

- This is an early local movement/camera prototype, not a finished fighting game.
- The current script is client-side and is not suitable for authoritative competitive movement.
- The depth lane is fixed at `Config.LaneZ`; arena geometry should be arranged around that lane.
- Character animations, attacks, blocking, hit reactions, health, round flow, and multiplayer synchronization are not implemented yet.

## Next milestone

Move combat state and hit validation to server scripts, then add a basic attack with a server-validated hitbox and a visible health display.
