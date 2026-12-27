--!strict
-- Local prototype: side-to-side movement, jump, and a fixed side camera.
-- This is presentation/input code only. Combat and authoritative hit validation
-- will be implemented on the server in a later milestone.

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

local function setDirection(actionName: string, inputState: Enum.UserInputState, direction: string)
    if inputState == Enum.UserInputState.Begin then
        held[direction] = true
    elseif inputState == Enum.UserInputState.End or inputState == Enum.UserInputState.Cancel then
        held[direction] = false
    end
    return Enum.ContextActionResult.Sink
end

local function onLeft(_, state)
    return setDirection(Config.MobileActionNames.Left, state, "Left")
end

local function onRight(_, state)
    return setDirection(Config.MobileActionNames.Right, state, "Right")
end

local function onJump(_, state)
    if state == Enum.UserInputState.Begin and humanoid then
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
    if renderConnection then
        renderConnection:Disconnect()
        renderConnection = nil
    end

    humanoid = character:WaitForChild("Humanoid") :: Humanoid
    root = character:WaitForChild("HumanoidRootPart") :: BasePart
    humanoid.WalkSpeed = Config.MoveSpeed
    humanoid.JumpPower = Config.JumpPower
    humanoid.AutoRotate = false

    local camera = workspace.CurrentCamera
    if camera then
        camera.CameraType = Enum.CameraType.Scriptable
        camera.FieldOfView = Config.CameraFieldOfView
    end

    renderConnection = RunService.RenderStepped:Connect(function()
        if not root or not root.Parent or not humanoid then
            return
        end

        local direction = 0
        if held.Left then direction -= 1 end
        if held.Right then direction += 1 end

        -- Keep the fighter on one depth lane. The camera looks along that lane.
        local position = root.Position
        root.AssemblyLinearVelocity = Vector3.new(direction * Config.MoveSpeed, root.AssemblyLinearVelocity.Y, 0)
        root.AssemblyAngularVelocity = Vector3.zero
        root.CFrame = CFrame.new(position.X, position.Y, Config.LaneZ)

        if direction ~= 0 then
            root.CFrame = CFrame.lookAt(root.Position, root.Position + Vector3.new(direction, 0, 0))
        end

        local currentCamera = workspace.CurrentCamera
        if currentCamera then
            local focus = root.Position + Config.CameraLookOffset
            currentCamera.CFrame = CFrame.lookAt(focus + Config.CameraOffset, focus)
        end
    end)
end

UserInputService.InputBegan:Connect(function(input, processed)
    if processed then return end
    if input.KeyCode == Enum.KeyCode.A or input.KeyCode == Enum.KeyCode.Left then
        held.Left = true
    elseif input.KeyCode == Enum.KeyCode.D or input.KeyCode == Enum.KeyCode.Right then
        held.Right = true
    elseif input.KeyCode == Enum.KeyCode.Space or input.KeyCode == Enum.KeyCode.W or input.KeyCode == Enum.KeyCode.Up then
        if humanoid then humanoid.Jump = true end
    end
end)

UserInputService.InputEnded:Connect(function(input)
    if input.KeyCode == Enum.KeyCode.A or input.KeyCode == Enum.KeyCode.Left then
        held.Left = false
    elseif input.KeyCode == Enum.KeyCode.D or input.KeyCode == Enum.KeyCode.Right then
        held.Right = false
    end
end)

player.CharacterAdded:Connect(bindCharacter)
if player.Character then
    bindCharacter(player.Character)
end
