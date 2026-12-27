--!strict
-- Sends an attack request. Damage and hit detection remain server-side.
local ContextActionService = game:GetService("ContextActionService")
local ReplicatedStorage = game:GetService("ReplicatedStorage")

local CombatConfig = require(ReplicatedStorage:WaitForChild("Shared"):WaitForChild("CombatConfig"))
local attackRemote = ReplicatedStorage:WaitForChild(CombatConfig.AttackRequestName) :: RemoteEvent

local ACTION_NAME = "FighterBasicAttack"

local function onAttack(_, inputState: Enum.UserInputState)
    if inputState == Enum.UserInputState.Begin then
        attackRemote:FireServer()
    end
    return Enum.ContextActionResult.Sink
end

ContextActionService:BindAction(ACTION_NAME, onAttack, true, Enum.KeyCode.J, Enum.KeyCode.ButtonX)
ContextActionService:SetTitle(ACTION_NAME, "ATACAR")
