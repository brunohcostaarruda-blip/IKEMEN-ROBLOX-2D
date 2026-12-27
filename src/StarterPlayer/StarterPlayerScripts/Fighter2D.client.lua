--!strict
-- Local prototype: 2D lane movement, side camera, keyboard and touch controls.
local Players = game:GetService("Players")
local RunService = game:GetService("RunService")
local UserInputService = game:GetService("UserInputService")
local ContextActionService = game:GetService("ContextActionService")
local ReplicatedStorage = game:GetService("ReplicatedStorage")

local player = Players.LocalPlayer
local Config = require(ReplicatedStorage:WaitForChild("Shared"):WaitForChild("Config"))
local held = { Left = false, Right = false }
local humanoid: Humanoid? = nil
local root: BasePart? = nil
local renderConnection: RBXScriptConnection? = nil

local function setDirection(_, state: Enum.UserInputState, direction: string)
    if state == Enum.UserInputState.Begin then held[direction] = true
    elseif state == Enum.UserInputState.End or state == Enum.UserInputState.Cancel then held[direction] = false end
    return Enum.ContextActionResult.Sink
end
local function onLeft(_, state) return setDirection(nil, state, "Left") end
local function onRight(_, state) return setDirection(nil, state, "Right") end
local function onJump(_, state)
    if state == Enum.UserInputState.Begin and humanoid and not humanoid:GetAttribute("Hitstunned") then
        humanoid.Jump = true
    end
    return Enum.ContextActionResult.Sink
end

ContextActionService:BindAction(Config.MobileActionNames.Left, onLeft, true, Enum.KeyCode.A, Enum.KeyCode.Left)
ContextActionService:BindAction(Config.MobileActionNames.Right, onRight, true, Enum.KeyCode.D, Enum.KeyCode.Right)
ContextActionService:BindAction(Config.MobileActionNames.Jump, onJump, true, Enum.KeyCode.Space, Enum.KeyCode.W, Enum.KeyCode.Up)
ContextActionService:SetTitle(Config.MobileActionNames.Left, "◀")
ContextActionService:SetTitle(Config.MobileActionNames.Right, "▶")
ContextActionService:SetTitle(Config.MobileActionNames.Jump, "PULAR")

local function bindCharacter(character: Model)
    if renderConnection then renderConnection:Disconnect() end
    humanoid = character:WaitForChild("Humanoid") :: Humanoid
    root = character:WaitForChild("HumanoidRootPart") :: BasePart
    humanoid.WalkSpeed = Config.MoveSpeed
    humanoid.JumpPower = Config.JumpPower
    humanoid.AutoRotate = false

    renderConnection = RunService.RenderStepped:Connect(function()
        if not root or not root.Parent or not humanoid then return end
        local direction = 0
        if not humanoid:GetAttribute("Hitstunned") then
            if held.Left then direction -= 1 end
            if held.Right then direction += 1 end
        end
        local position = root.Position
        root.AssemblyLinearVelocity = Vector3.new(direction * Config.MoveSpeed, root.AssemblyLinearVelocity.Y, 0)
        root.AssemblyAngularVelocity = Vector3.zero
        local facing = if direction ~= 0 then direction else (if root.CFrame.LookVector.X >= 0 then 1 else -1)
        root.CFrame = CFrame.lookAt(Vector3.new(position.X, position.Y, Config.LaneZ),
            Vector3.new(position.X + facing, position.Y, Config.LaneZ))

        local camera = workspace.CurrentCamera
        if camera then
            local focus = root.Position + Config.CameraLookOffset
            camera.CameraType = Enum.CameraType.Scriptable
            camera.FieldOfView = Config.CameraFieldOfView
            camera.CFrame = CFrame.lookAt(focus + Config.CameraOffset, focus)
        end
    end)
end

UserInputService.InputBegan:Connect(function(input, processed)
    if processed then return end
    if input.KeyCode == Enum.KeyCode.A or input.KeyCode == Enum.KeyCode.Left then held.Left = true
    elseif input.KeyCode == Enum.KeyCode.D or input.KeyCode == Enum.KeyCode.Right then held.Right = true
    elseif input.KeyCode == Enum.KeyCode.Space or input.KeyCode == Enum.KeyCode.W or input.KeyCode == Enum.KeyCode.Up then
        if humanoid and not humanoid:GetAttribute("Hitstunned") then humanoid.Jump = true end
    end
end)
UserInputService.InputEnded:Connect(function(input)
    if input.KeyCode == Enum.KeyCode.A or input.KeyCode == Enum.KeyCode.Left then held.Left = false
    elseif input.KeyCode == Enum.KeyCode.D or input.KeyCode == Enum.KeyCode.Right then held.Right = false end
end)
player.CharacterAdded:Connect(bindCharacter)
if player.Character then bindCharacter(player.Character) end
