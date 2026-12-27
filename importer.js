(() => {
  const $ = id => document.getElementById(id);
  const input = $("character-file"), button = $("import-character"), status = $("import-status"), roster = $("fighter-picks");
  const KEY = "ikemen-imported-roster-v1";
  const say = (message, error=false) => { status.textContent = message; status.style.color = error ? "#ff9aaa" : "#a9e8d9"; };
  const readRoster = () => { try { return JSON.parse(localStorage.getItem(KEY) || "[]"); } catch { return []; } };

  function addCard(character) {
    if (roster.querySelector('[data-fighter="' + CSS.escape(character.id) + '"]')) return;
    const card = document.createElement("button");
    card.type = "button";
    card.className = "pick imported-pick";
    card.dataset.fighter = character.id;
    card.dataset.name = character.name;
    const portrait = document.createElement("span");
    portrait.className = "portrait";
    portrait.textContent = character.name.trim().charAt(0).toUpperCase() || "M";
    const name = document.createElement("b");
    name.textContent = character.name;
    const details = document.createElement("small");
    details.textContent = character.animations + " animações detectadas";
    card.append(portrait, name, details);
    roster.append(card);
  }

  readRoster().forEach(addCard);
  button.addEventListener("click", () => input.click());

  input.addEventListener("change", async () => {
    const file = input.files && input.files[0];
    if (!file) return;
    if (!window.JSZip) {
      say("Não consegui carregar o leitor ZIP. Verifique a internet e tente novamente.", true);
      return;
    }

    say("Lendo ZIP e verificando os arquivos...");
    try {
      const zip = await JSZip.loadAsync(file);
      const entries = Object.keys(zip.files).filter(path => !zip.files[path].dir);
      const normalized = path => path.replace(/\\/g, "/").replace(/^\.\//, "").toLowerCase();
      const find = ext => entries.find(path => normalized(path).endsWith(ext));
      const defPath = find(".def");
      if (!defPath) throw new Error("Não encontrei o arquivo .DEF do personagem.");

      const defText = (await zip.file(defPath).async("string")).replace(/^\uFEFF/, "");
      const section = name => {
        const match = defText.match(new RegExp("\\[" + name + "\\]([\\s\\S]*?)(?=\\r?\\n\\s*\\[|$)", "i"));
        return match ? match[1] : "";
      };
      const readValue = (text, key) => {
        const match = text.match(new RegExp("^\\s*" + key + "\\s*=\\s*(.+)$", "im"));
        return match ? match[1].trim().replace(/^["']|["']$/g, "") : "";
      };

      const info = section("Info");
      const files = section("Files");
      const name = readValue(info, "displayname") || readValue(info, "name") || file.name.replace(/\.zip$/i, "");
      const sffName = readValue(files, "sprite");
      const airName = readValue(files, "anim");
      const resolve = ref => {
        if (!ref) return "";
        const wanted = normalized(ref);
        return entries.find(path => {
          const candidate = normalized(path);
          return candidate === wanted || candidate.endsWith("/" + wanted);
        }) || "";
      };

      const sff = resolve(sffName) || find(".sff");
      const air = resolve(airName) || find(".air");
      if (!sff) throw new Error("O ZIP não contém o arquivo de sprites .SFF.");
      if (!air) throw new Error("O ZIP não contém o arquivo de animações .AIR.");

      const airText = (await zip.file(air).async("string")).replace(/^\uFEFF/, "");
      const actions = new Set();
      const actionHeader = /^\s*\[\s*Begin\s+Action\s+(\d+)\s*\]\s*(?:;.*)?$/gim;
      for (const match of airText.matchAll(actionHeader)) actions.add(match[1]);

      const character = {
        id: "mugen-" + Date.now().toString(36),
        name,
        animations: actions.size,
        files: entries.length,
        def: defPath,
        sff: sffName || sff.split("/").pop(),
        air: airName || air.split("/").pop(),
        importedAt: Date.now()
      };

      const current = readRoster();
      current.push(character);
      localStorage.setItem(KEY, JSON.stringify(current));
      addCard(character);
      say("Personagem reconhecido e adicionado à seleção: " + name + ". Sprites originais ainda serão ligados ao motor na próxima etapa.");
    } catch (error) {
      say(error.message || "Falha ao ler o ZIP.", true);
    }
    input.value = "";
  });
})();