(() => {
  const $ = id => document.getElementById(id);
  const input = $("character-file"), button = $("import-character"), status = $("import-status"), roster = $("fighter-picks");
  const KEY = "ikemen-imported-roster-v1";
  const say = (message, error=false) => { status.textContent = message; status.style.color = error ? "#ff9aaa" : "#a9e8d9"; };
  const readRoster = () => { try { return JSON.parse(localStorage.getItem(KEY) || "[]"); } catch { return []; } };
  const normalize = path => String(path || "").replace(/\\/g, "/").replace(/^\.\//, "").toLowerCase();

  function addCard(character) {
    if (roster.querySelector('[data-fighter="' + CSS.escape(character.id) + '"]')) return;
    const card = document.createElement("button");
    card.type = "button"; card.className = "pick imported-pick";
    card.dataset.fighter = character.id; card.dataset.name = character.name;
    const portrait = document.createElement("span"); portrait.className = "portrait";
    portrait.textContent = character.name.trim().charAt(0).toUpperCase() || "M";
    const name = document.createElement("b"); name.textContent = character.name;
    const details = document.createElement("small"); details.textContent = character.animations + " animações detectadas";
    card.append(portrait, name, details); roster.append(card);
  }

  readRoster().forEach(addCard);
  button.addEventListener("click", () => input.click());

  input.addEventListener("change", async () => {
    const file = input.files && input.files[0];
    if (!file) return;
    say("Lendo arquivo ZIP com o leitor compatível...");
    let reader;
    try {
      if (!window.JSZip) throw new Error("O leitor ZIP não carregou. Abra o link no Safari com internet e tente novamente.");
      const buffer = await file.arrayBuffer();
      const zip = await window.JSZip.loadAsync(buffer, { checkCRC32: false });
      const entries = Object.keys(zip.files).filter(path => !zip.files[path].dir);
      const find = ext => entries.find(path => normalize(path).endsWith(ext));
      const defPath = find(".def");
      if (!defPath) throw new Error("O ZIP abriu, mas não encontrei o arquivo .DEF do personagem.");

      const readText = async path => zip.file(path).async("string");
      const defText = (await readText(defPath)).replace(/^\uFEFF/, "");
      const section = name => {
        const match = defText.match(new RegExp("\\[" + name + "\\]([\\s\\S]*?)(?=\\r?\\n\\s*\\[|$)", "i"));
        return match ? match[1] : "";
      };
      const readValue = (text, key) => {
        const match = text.match(new RegExp("^\\s*" + key + "\\s*=\\s*(.+)$", "im"));
        return match ? match[1].trim().replace(/^["']|["']$/g, "") : "";
      };
      const info = section("Info"), files = section("Files");
      const name = readValue(info, "displayname") || readValue(info, "name") || file.name.replace(/\.zip$/i, "");
      const resolve = ref => {
        if (!ref) return null;
        const wanted = normalize(ref);
        return entries.find(entry => {
          const candidate = normalize(entry.filename);
          return candidate === wanted || candidate.endsWith("/" + wanted);
        }) || null;
      };
      const sffPath = resolve(readValue(files, "sprite")) || find(".sff");
      const airPath = resolve(readValue(files, "anim")) || find(".air");
      if (!sffPath) throw new Error("Não encontrei o arquivo de sprites .SFF.");
      if (!airPath) throw new Error("Não encontrei o arquivo de animações .AIR.");

      const airText = (await readText(airPath)).replace(/^\uFEFF/, "");
      const actions = new Set();
      const actionHeader = /^\s*\[\s*Begin\s+Action\s+(\d+)\s*\]\s*(?:;.*)?$/gim;
      for (const match of airText.matchAll(actionHeader)) actions.add(match[1]);

      const character = {
        id: "mugen-" + Date.now().toString(36), name, animations: actions.size,
        files: entries.length, def: defPath, sff: sffPath,
        air: airPath, importedAt: Date.now()
      };
      const current = readRoster(); current.push(character);
      localStorage.setItem(KEY, JSON.stringify(current));
      addCard(character);
      say("Personagem reconhecido: " + name + " — " + actions.size + " animações detectadas. A exibição dos sprites originais ainda será integrada.");
    } catch (error) {
      const message = error && error.message ? error.message : "Falha ao ler o ZIP.";
      say(message, true);
    } finally {
      
      input.value = "";
    }
  });
})();