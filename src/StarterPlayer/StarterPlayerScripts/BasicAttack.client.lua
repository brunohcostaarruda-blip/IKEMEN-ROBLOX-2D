--!strict
-- Basic attack combo and hold-to-block controls (keyboard and touch).
local ContextActionService = game:GetService("ContextActionService")
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local CombatConfig = require(ReplicatedStorage:WaitForChild("Shared"):WaitForChild("CombatConfig"))
local attackRemote = ReplicatedStorage:WaitForChild(CombatConfig.AttackRequestName) :: RemoteEvent
local blockRemote = ReplicatedStorage:WaitForChild(CombatConfig.BlockRequestName) :: RemoteEvent

local ATTACK_ACTION = "FighterBasicAttack"
local BLOCK_ACTION = "FighterBlock"

local function onAttack(_, state: Enum.UserInputState)
    if state == Enum.UserInputState.Begin then attackRemote:FireServer() end
    return Enum.ContextActionResult.Sink
end

local function onBlock(_, state: Enum.UserInputState)
    if state == Enum.UserInputState.Begin then
        blockRemote:FireServer(true)
    elseif state == Enum.UserInputState.End or state == Enum.UserInputState.Cancel then
        blockRemote:FireServer(false)
    end
    return Enum.ContextActionResult.Sink
end

ContextActionService:BindAction(ATTACK_ACTION, onAttack, true, Enum.KeyCode.J, Enum.KeyCode.ButtonX)
ContextActionService:SetTitle(ATTACK_ACTION, "ATACAR")
ContextActionService:BindAction(BLOCK_ACTION, onBlock, true, Enum.KeyCode.K, Enum.KeyCode.ButtonB)
ContextActionService:SetTitle(BLOCK_ACTION, "DEFENDER")
