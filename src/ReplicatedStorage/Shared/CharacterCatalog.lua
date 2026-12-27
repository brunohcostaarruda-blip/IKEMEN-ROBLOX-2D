--!strict
-- Character catalog. Imported fighters will be registered here after their assets are adapted.
-- Image and animation asset IDs remain empty until real Roblox assets are uploaded.
local Catalog = {
    Order = { "training" },
    Characters = {
        training = {
            Id = "training",
            DisplayName = "Lutador de Treino",
            Description = "Personagem provisório para testar a seleção e o combate.",
            SourceFormat = "Prototype",
            PortraitImage = "",
            SpriteSheetImage = "",
            Animations = {
                Idle = "",
                Walk = "",
                Jump = "",
                LightAttack = "",
                HeavyAttack = "",
                Special = "",
                Ultimate = "",
                Hit = "",
                Knockdown = "",
                Block = "",
            },
        },
    },
}

return Catalog
