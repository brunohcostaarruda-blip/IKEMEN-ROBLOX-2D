--!strict
-- Server-authoritative prototype for basic attacks and short hitstun.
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
    if now - (lastAttackAt[player] or 0) < CombatConfig.BasicAttackCooldown then return end
    local character, _, root = getLivingCharacter(player)
    if not character or not root then return end
    lastAttackAt[player] = now

    -- The game lane runs along X. Character facing is therefore the root's X direction.
    local facingSign = if root.CFrame.LookVector.X >= 0 then 1 else -1
    local center = root.Position + Vector3.new(facingSign * CombatConfig.BasicAttackRange * 0.5, 0, 0)
    local box = CFrame.new(center)
    local size = Vector3.new(CombatConfig.BasicAttackRange, CombatConfig.BasicAttackHeight, CombatConfig.BasicAttackWidth)

    local overlap = OverlapParams.new()
    overlap.FilterType = Enum.RaycastFilterType.Exclude
    overlap.FilterDescendantsInstances = { character }

    local hitModels: {[Model]: boolean} = {}
    for _, part in workspace:GetPartBoundsInBox(box, size, overlap) do
        local target = part:FindFirstAncestorOfClass("Model")
        if target and not hitModels[target] then
            local targetHumanoid = target:FindFirstChildOfClass("Humanoid")
            local targetRoot = target:FindFirstChild("HumanoidRootPart")
            local targetPlayer = Players:GetPlayerFromCharacter(target)
            if targetHumanoid and targetRoot and targetRoot:IsA("BasePart")
                and targetHumanoid.Health > 0 and targetPlayer ~= player then
                hitModels[target] = true
                targetHumanoid:TakeDamage(CombatConfig.BasicAttackDamage)
                targetHumanoid:SetAttribute("Hitstunned", true)
                targetHumanoid.WalkSpeed = 0

                local highlight = Instance.new("Highlight")
                highlight.Name = "HitFlash"
                highlight.FillColor = Color3.fromRGB(255, 225, 120)
                highlight.OutlineTransparency = 1
                highlight.Parent = target
                task.delay(0.12, function()
                    if highlight.Parent then highlight:Destroy() end
                end)

                local knockback = Vector3.new(facingSign * 18, 5, 0)
                targetRoot:ApplyImpulse(knockback * targetRoot.AssemblyMass)
                task.delay(0.28, function()
                    if targetHumanoid.Parent and targetHumanoid.Health > 0 then
                        targetHumanoid:SetAttribute("Hitstunned", false)
                        targetHumanoid.WalkSpeed = 16
                    end
                end)
            end
        end
    end
end)

Players.PlayerRemoving:Connect(function(player)
    lastAttackAt[player] = nil
end)
