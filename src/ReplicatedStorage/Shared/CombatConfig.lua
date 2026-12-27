--!strict
local CombatConfig = {
    BasicAttackDamage = 8,
    BasicAttackRange = 6,
    BasicAttackWidth = 5,
    BasicAttackHeight = 5,
    BasicAttackCooldown = 0.34,
    ComboResetTime = 1.05,
    ComboDamage = {8, 11, 15},
    ComboKnockback = {12, 17, 23},
    HitstunDuration = 0.28,
    BlockDamageMultiplier = 0.15,
    BlockRequestName = "BlockRequest",
    AttackRequestName = "BasicAttackRequest",
}
return CombatConfig
