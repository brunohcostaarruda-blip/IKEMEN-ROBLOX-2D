--!strict
-- Validates character selection on the server.
local Players = game:GetService("Players")
local ReplicatedStorage = game:GetService("ReplicatedStorage")

local shared = ReplicatedStorage:WaitForChild("Shared")
local Catalog = require(shared:WaitForChild("CharacterCatalog"))

local remotes = ReplicatedStorage:FindFirstChild("Remotes")
if not remotes then
    remotes = Instance.new("Folder")
    remotes.Name = "Remotes"
    remotes.Parent = ReplicatedStorage
end

local selectRequest = remotes:FindFirstChild("CharacterSelectRequest")
if not selectRequest then
    selectRequest = Instance.new("RemoteEvent")
    selectRequest.Name = "CharacterSelectRequest"
    selectRequest.Parent = remotes
end

local function isValidCharacter(characterId: string): boolean
    return Catalog.Characters[characterId] ~= nil
end

selectRequest.OnServerEvent:Connect(function(player: Player, characterId: any)
    if typeof(characterId) ~= "string" then return end
    if not isValidCharacter(characterId) then return end

    player:SetAttribute("SelectedFighterId", characterId)
    selectRequest:FireClient(player, characterId)
end)

Players.PlayerAdded:Connect(function(player)
    if not player:GetAttribute("SelectedFighterId") then
        player:SetAttribute("SelectedFighterId", Catalog.Order[1] or "")
    end
end)

for _, player in Players:GetPlayers() do
    if not player:GetAttribute("SelectedFighterId") then
        player:SetAttribute("SelectedFighterId", Catalog.Order[1] or "")
    end
end
