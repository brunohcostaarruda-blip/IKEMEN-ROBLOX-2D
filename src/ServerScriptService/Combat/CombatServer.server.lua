--!strict
-- Server-authoritative prototype for basic attack requests.
-- Client requests an attack; the server checks cooldown and nearby targets.

local Players = game:GetService("Players")
local ReplicatedStorage = game:GetService("ReplicatedStorage")

local shared = ReplicatedStorage:WaitForChild("Shared")
local CombatConfig = require(shared:WaitForChild("CombatConfig"))

local remote = ReplicatedStorage:FindFirstChild(CombatConfig.AttackRequestName)
if not remote then
    remote = Instance.new("RemoteEvent")
    remote.Name = CombatConfig.AttackRequestName
    remote.Parent = ReplicatedStorage
end
local attackRemote = remote :: RemoteEvent

local lastAttackAt: {[Player]: number} = {}

local function getLivingCharacter(player: Player): (Model?, Humanoid?, BasePart?)
    local character = player.Character
    if not character then return nil, nil, nil end

    local humanoid = character:FindFirstChildOfClass("Humanoid")
    local root = character:FindFirstChild("HumanoidRootPart")
    if not humanoid or humanoid.Health <= 0 or not root or not root:IsA("BasePart") then
        return nil, nil, nil
    end

    return character, humanoid, root
end

attackRemote.OnServerEvent:Connect(function(player: Player)
    local now = os.clock()
    local previous = lastAttackAt[player] or 0
    if now - previous < CombatConfig.BasicAttackCooldown then
        return
    end

    local character, _, root = getLivingCharacter(player)
    if not character or not root then return end
    lastAttackAt[player] = now

    -- Face direction is derived from the server-observed character orientation.
    local facing = root.CFrame.LookVector
    local center = root.Position + facing * (CombatConfig.BasicAttackRange * 0.5)
    local hitboxCFrame = CFrame.lookAt(center, center + facing)
    local hitboxSize = Vector3.new(
        CombatConfig.BasicAttackWidth,
        CombatConfig.BasicAttackHeight,
        CombatConfig.BasicAttackRange
    )

    local overlap = OverlapParams.new()
    overlap.FilterType = Enum.RaycastFilterType.Exclude
    overlap.FilterDescendantsInstances = { character }

    local hitModels: {[Model]: boolean} = {}
    local parts = workspace:GetPartBoundsInBox(hitboxCFrame, hitboxSize, overlap)

    for _, part in parts do
        local targetModel = part:FindFirstAncestorOfClass("Model")
        if targetModel and not hitModels[targetModel] then
            local targetHumanoid = targetModel:FindFirstChildOfClass("Humanoid")
            local targetRoot = targetModel:FindFirstChild("HumanoidRootPart")
            if targetHumanoid and targetRoot and targetHumanoid.Health > 0 then
                local targetPlayer = Players:GetPlayerFromCharacter(targetModel)
                if targetPlayer ~= player then
                    hitModels[targetModel] = true
                    targetHumanoid:TakeDamage(CombatConfig.BasicAttackDamage)
                end
            end
        end
    end
end)

Players.PlayerRemoving:Connect(function(player)
    lastAttackAt[player] = nil
end)
