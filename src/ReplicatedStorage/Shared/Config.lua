--!strict
-- Shared configuration for the 2D fighting prototype.
local Config = {
    LaneZ = 0,
    MoveSpeed = 16,
    JumpPower = 50,
    CameraOffset = Vector3.new(0, 5, 22),
    CameraLookOffset = Vector3.new(0, 2, 0),
    CameraFieldOfView = 40,
    MobileActionNames = {
        Left = "FighterMoveLeft",
        Right = "FighterMoveRight",
        Jump = "FighterJump",
    },
}

return Config
