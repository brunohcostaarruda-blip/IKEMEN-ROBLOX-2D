--!strict
-- Simple, data-driven fighter selection screen. The server validates every choice.
local Players = game:GetService("Players")
local ReplicatedStorage = game:GetService("ReplicatedStorage")

local player = Players.LocalPlayer
local shared = ReplicatedStorage:WaitForChild("Shared")
local Catalog = require(shared:WaitForChild("CharacterCatalog"))
local selectRequest = ReplicatedStorage:WaitForChild("Remotes"):WaitForChild("CharacterSelectRequest") :: RemoteEvent

local selectedId = Catalog.Order[1]
local gui = Instance.new("ScreenGui")
gui.Name = "CharacterSelectGui"
gui.ResetOnSpawn = false
gui.IgnoreGuiInset = true
gui.Parent = player:WaitForChild("PlayerGui")

local panel = Instance.new("Frame")
panel.Name = "Panel"
panel.AnchorPoint = Vector2.new(0.5, 0.5)
panel.Position = UDim2.fromScale(0.5, 0.5)
panel.Size = UDim2.fromScale(0.82, 0.72)
panel.BackgroundColor3 = Color3.fromRGB(18, 20, 29)
panel.BorderSizePixel = 0
panel.Parent = gui

local panelCorner = Instance.new("UICorner")
panelCorner.CornerRadius = UDim.new(0, 14)
panelCorner.Parent = panel

local title = Instance.new("TextLabel")
title.BackgroundTransparency = 1
title.Position = UDim2.fromScale(0.05, 0.04)
title.Size = UDim2.fromScale(0.9, 0.13)
title.Font = Enum.Font.GothamBold
title.Text = "SELEÇÃO DE LUTADORES"
title.TextColor3 = Color3.fromRGB(255, 255, 255)
title.TextScaled = true
title.Parent = panel

local list = Instance.new("ScrollingFrame")
list.Name = "FighterList"
list.Position = UDim2.fromScale(0.05, 0.21)
list.Size = UDim2.fromScale(0.42, 0.68)
list.BackgroundColor3 = Color3.fromRGB(30, 34, 47)
list.BorderSizePixel = 0
list.ScrollBarThickness = 5
list.CanvasSize = UDim2.fromOffset(0, 0)
list.Parent = panel

local listCorner = Instance.new("UICorner")
listCorner.CornerRadius = UDim.new(0, 10)
listCorner.Parent = list

local listLayout = Instance.new("UIListLayout")
listLayout.Padding = UDim.new(0, 8)
listLayout.SortOrder = Enum.SortOrder.LayoutOrder
listLayout.Parent = list

local details = Instance.new("Frame")
details.Position = UDim2.fromScale(0.52, 0.21)
details.Size = UDim2.fromScale(0.43, 0.68)
details.BackgroundColor3 = Color3.fromRGB(30, 34, 47)
details.BorderSizePixel = 0
details.Parent = panel

local detailsCorner = Instance.new("UICorner")
detailsCorner.CornerRadius = UDim.new(0, 10)
detailsCorner.Parent = details

local nameLabel = Instance.new("TextLabel")
nameLabel.BackgroundTransparency = 1
nameLabel.Position = UDim2.fromScale(0.06, 0.08)
nameLabel.Size = UDim2.fromScale(0.88, 0.22)
nameLabel.Font = Enum.Font.GothamBold
nameLabel.TextColor3 = Color3.fromRGB(255, 220, 120)
nameLabel.TextScaled = true
nameLabel.Parent = details

local description = Instance.new("TextLabel")
description.BackgroundTransparency = 1
description.Position = UDim2.fromScale(0.08, 0.34)
description.Size = UDim2.fromScale(0.84, 0.32)
description.Font = Enum.Font.Gotham
description.TextColor3 = Color3.fromRGB(225, 228, 235)
description.TextWrapped = true
description.TextScaled = true
description.Parent = details

local status = Instance.new("TextLabel")
status.BackgroundTransparency = 1
status.Position = UDim2.fromScale(0.06, 0.68)
status.Size = UDim2.fromScale(0.88, 0.12)
status.Font = Enum.Font.Gotham
status.TextColor3 = Color3.fromRGB(160, 220, 170)
status.Text = "Selecione um lutador."
status.TextScaled = true
status.Parent = details

local confirm = Instance.new("TextButton")
confirm.Position = UDim2.fromScale(0.08, 0.82)
confirm.Size = UDim2.fromScale(0.84, 0.12)
confirm.BackgroundColor3 = Color3.fromRGB(190, 55, 65)
confirm.BorderSizePixel = 0
confirm.Font = Enum.Font.GothamBold
confirm.Text = "CONFIRMAR"
confirm.TextColor3 = Color3.fromRGB(255, 255, 255)
confirm.TextScaled = true
confirm.Parent = details

local confirmCorner = Instance.new("UICorner")
confirmCorner.CornerRadius = UDim.new(0, 8)
confirmCorner.Parent = confirm

local function showCharacter(characterId: string)
    local data = Catalog.Characters[characterId]
    if not data then return end
    selectedId = characterId
    nameLabel.Text = data.DisplayName
    description.Text = data.Description
    status.Text = "Formato: " .. data.SourceFormat
    for _, child in list:GetChildren() do
        if child:IsA("TextButton") then
            child.BackgroundColor3 = if child.Name == characterId
                then Color3.fromRGB(105, 55, 65)
                else Color3.fromRGB(48, 54, 70)
        end
    end
end

for index, characterId in Catalog.Order do
    local data = Catalog.Characters[characterId]
    if data then
        local item = Instance.new("TextButton")
        item.Name = characterId
        item.LayoutOrder = index
        item.Size = UDim2.new(1, -12, 0, 48)
        item.BackgroundColor3 = Color3.fromRGB(48, 54, 70)
        item.BorderSizePixel = 0
        item.Font = Enum.Font.GothamBold
        item.Text = data.DisplayName
        item.TextColor3 = Color3.fromRGB(255, 255, 255)
        item.TextScaled = true
        item.Parent = list

        local corner = Instance.new("UICorner")
        corner.CornerRadius = UDim.new(0, 8)
        corner.Parent = item

        item.Activated:Connect(function()
            showCharacter(characterId)
        end)
    end
end

listLayout:GetPropertyChangedSignal("AbsoluteContentSize"):Connect(function()
    list.CanvasSize = UDim2.fromOffset(0, listLayout.AbsoluteContentSize.Y + 8)
end)

confirm.Activated:Connect(function()
    if selectedId then
        selectRequest:FireServer(selectedId)
        status.Text = "Escolha enviada ao servidor..."
    end
end)

selectRequest.OnClientEvent:Connect(function(confirmedId: any)
    if typeof(confirmedId) == "string" and Catalog.Characters[confirmedId] then
        status.Text = "Lutador selecionado!"
        task.delay(0.8, function()
            if gui.Parent then gui.Enabled = false end
        end)
    else
        status.Text = "Não foi possível selecionar esse lutador."
    end
end)

if selectedId then
    showCharacter(selectedId)
end
