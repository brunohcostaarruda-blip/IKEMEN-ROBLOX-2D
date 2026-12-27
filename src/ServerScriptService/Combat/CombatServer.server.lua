--!strict
-- Server-authoritative prototype: 3-hit combo, block, damage and hitstun.
local Players = game:GetService("Players")
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local shared = ReplicatedStorage:WaitForChild("Shared")
local CombatConfig = require(shared:WaitForChild("CombatConfig"))

local function getOrCreateRemote(name: string): RemoteEvent
    local existing = ReplicatedStorage:FindFirstChild(name)
    if existing and existing:IsA("RemoteEvent") then return existing end
    local remote = Instance.new("RemoteEvent")
    remote.Name = name
    remote.Parent = ReplicatedStorage
    return remote
end

local attackRemote = getOrCreateRemote(CombatConfig.AttackRequestName)
local blockRemote = getOrCreateRemote(CombatConfig.BlockRequestName)
local lastAttackAt: {[Player]: number} = {}
local comboState: {[Player]: {step: number, lastAt: number}} = {}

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

blockRemote.OnServerEvent:Connect(function(player: Player, isBlocking: boolean)
    if typeof(isBlocking) ~= "boolean" then return end
    local _, humanoid = getLivingCharacter(player)
    if not humanoid or humanoid:GetAttribute("Hitstunned") then return end
    humanoid:SetAttribute("Blocking", isBlocking)
end)

attackRemote.OnServerEvent:Connect(function(player: Player)
    local now = os.clock()
    if now - (lastAttackAt[player] or 0) < CombatConfig.BasicAttackCooldown then return end
    local character, attackerHumanoid, root = getLivingCharacter(player)
    if not character or not attackerHumanoid then return end
    if attackerHumanoid:GetAttribute("Hitstunned") then return end
    attackerHumanoid:SetAttribute("Blocking", false)
    lastAttackAt[player] = now

    local state = comboState[player] or {step = 0, lastAt = 0}
    if now - state.lastAt > CombatConfig.ComboResetTime then state.step = 0 end
    state.step = (state.step % #CombatConfig.ComboDamage) + 1
    state.lastAt = now
    comboState[player] = state

    local facingSign = if root.CFrame.LookVector.X >= 0 then 1 else -1
    local center = root.Position + Vector3.new(facingSign * CombatConfig.BasicAttackRange * 0.5, 0, 0)
    local size = Vector3.new(CombatConfig.BasicAttackRange, CombatConfig.BasicAttackHeight, CombatConfig.BasicAttackWidth)
    local overlap = OverlapParams.new()
    overlap.FilterType = Enum.RaycastFilterType.Exclude
    overlap.FilterDescendantsInstances = {character}

    local hitModels: {[Model]: boolean} = {}
    for _, part in workspace:GetPartBoundsInBox(CFrame.new(center), size, overlap) do
        local target = part:FindFirstAncestorOfClass("Model")
        if target and not hitModels[target] then
            local targetHumanoid = target:FindFirstChildOfClass("Humanoid")
            local targetRoot = target:FindFirstChild("HumanoidRootPart")
            local targetPlayer = Players:GetPlayerFromCharacter(target)
            if targetHumanoid and targetRoot and targetRoot:IsA("BasePart")
                and targetHumanoid.Health > 0 and targetPlayer ~= player then
                hitModels[target] = true

                local blocked = targetHumanoid:GetAttribute("Blocking") == true
                local damage = CombatConfig.ComboDamage[state.step]
                if blocked then
                    damage = math.max(1, math.floor(damage * CombatConfig.BlockDamageMultiplier))
                end
                targetHumanoid:TakeDamage(damage)

                if not blocked then
                    targetHumanoid:SetAttribute("Hitstunned", true)
                    targetHumanoid:SetAttribute("Blocking", false)
                    targetHumanoid.WalkSpeed = 0
                    local flash = Instance.new("Highlight")
                    flash.Name = "HitFlash"
                    flash.FillColor = Color3.fromRGB(255, 225, 120)
                    flash.OutlineTransparency = 1
                    flash.Parent = target
                    task.delay(0.12, function()
                        if flash.Parent then flash:Destroy() end
                    end)
                    targetRoot:ApplyImpulse(Vector3.new(facingSign * CombatConfig.ComboKnockback[state.step], 4, 0) * targetRoot.AssemblyMass)

                    task.delay(CombatConfig.HitstunDuration, function()
                        if targetHumanoid.Parent and targetHumanoid.Health > 0 then
                            targetHumanoid:SetAttribute("Hitstunned", false)
                            targetHumanoid.WalkSpeed = 16
                        end
                    end)
                end
            end
        end
    end
end)

Players.PlayerRemoving:Connect(function(player)
    lastAttackAt[player] = nil
    comboState[player] = nil
end)
