--!strict
-- Simple local health HUD for the current fighter.
local Players = game:GetService("Players")
local player = Players.LocalPlayer
local playerGui = player:WaitForChild("PlayerGui")

local gui = Instance.new("ScreenGui")
gui.Name = "FighterHUD"
gui.ResetOnSpawn = false
gui.IgnoreGuiInset = true
gui.Parent = playerGui

local back = Instance.new("Frame")
back.Name = "HealthBack"
back.AnchorPoint = Vector2.new(0.5, 0)
back.Position = UDim2.fromScale(0.5, 0.06)
back.Size = UDim2.fromOffset(280, 24)
back.BackgroundColor3 = Color3.fromRGB(35, 35, 42)
back.BorderSizePixel = 2
back.Parent = gui

local fill = Instance.new("Frame")
fill.Name = "HealthFill"
fill.Size = UDim2.fromScale(1, 1)
fill.BackgroundColor3 = Color3.fromRGB(55, 205, 105)
fill.BorderSizePixel = 0
fill.Parent = back

local label = Instance.new("TextLabel")
label.BackgroundTransparency = 1
label.Size = UDim2.fromScale(1, 1)
label.Font = Enum.Font.GothamBold
label.TextColor3 = Color3.new(1, 1, 1)
label.TextScaled = true
label.Text = "VIDA"
label.Parent = back

local function bindCharacter(character: Model)
    local humanoid = character:WaitForChild("Humanoid") :: Humanoid
    local function update()
        local ratio = if humanoid.MaxHealth > 0 then math.clamp(humanoid.Health / humanoid.MaxHealth, 0, 1) else 0
        fill.Size = UDim2.fromScale(ratio, 1)
        label.Text = string.format("VIDA  %d / %d", math.ceil(humanoid.Health), math.ceil(humanoid.MaxHealth))
        fill.BackgroundColor3 = if ratio > 0.5 then Color3.fromRGB(55, 205, 105)
            else if ratio > 0.25 then Color3.fromRGB(235, 175, 55) else Color3.fromRGB(220, 65, 65)
    end
    humanoid.HealthChanged:Connect(update)
    update()
end

player.CharacterAdded:Connect(bindCharacter)
if player.Character then bindCharacter(player.Character) end
