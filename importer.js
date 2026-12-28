(() => {
  const $ = id => document.getElementById(id);
  const input = $("character-file"), button = $("import-character"), testButton = $("test-kfm"), status = $("import-status"), roster = $("fighter-picks");
  const KEY = "ikemen-imported-roster-v1";
  const DB_NAME = "ikemen-character-files";
  const DISMISSED_KFM = "ikemen-kfm-dismissed-v1";
  const say = (message, error=false) => { status.textContent = message; status.style.color = error ? "#ff9aaa" : "#a9e8d9"; };
  const readRoster = () => { try { return JSON.parse(localStorage.getItem(KEY) || "[]"); } catch { return []; } };
  const normalize = path => String(path || "").replace(/\\/g, "/").replace(/^\.\//, "").toLowerCase();

  function openDatabase() {
    return new Promise((resolve, reject) => {
      if (!("indexedDB" in window)) return reject(new Error("Este navegador não oferece armazenamento local compatível."));
      const request = indexedDB.open(DB_NAME, 1);
      request.onupgradeneeded = () => {
        const db = request.result;
        if (!db.objectStoreNames.contains("archives")) db.createObjectStore("archives", { keyPath: "id" });
      };
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error || new Error("Não foi possível abrir o armazenamento do personagem."));
    });
  }

  async function deleteArchive(id) {
    const db = await openDatabase();
    try {
      await new Promise((resolve, reject) => {
        const tx = db.transaction("archives", "readwrite");
        tx.objectStore("archives").delete(id);
        tx.oncomplete = resolve;
        tx.onerror = () => reject(tx.error || new Error("Não foi possível apagar os arquivos."));
        tx.onabort = () => reject(tx.error || new Error("A exclusão foi cancelada."));
      });
    } finally { db.close(); }
  }

  async function saveArchive(id, name, buffer) {
    const db = await openDatabase();
    try {
      await new Promise((resolve, reject) => {
        const tx = db.transaction("archives", "readwrite");
        tx.objectStore("archives").put({ id, name, buffer, savedAt: Date.now() });
        tx.oncomplete = resolve;
        tx.onerror = () => reject(tx.error || new Error("Falha ao guardar o ZIP no aparelho."));
        tx.onabort = () => reject(tx.error || new Error("O armazenamento do ZIP foi cancelado."));
      });
    } finally { db.close(); }
  }

  window.IKEMENCharacters = {
    getArchive(id) {
      return openDatabase().then(db => new Promise((resolve, reject) => {
        const tx = db.transaction("archives", "readonly");
        const request = tx.objectStore("archives").get(id);
        request.onsuccess = () => resolve(request.result || null);
        request.onerror = () => reject(request.error);
        tx.oncomplete = () => db.close();
        tx.onerror = () => db.close();
      }));
    }
  };

  window.IKEMENCharacters.getCharacterData = async function(id) {
    const saved = await window.IKEMENCharacters.getArchive(id);
    if (!saved || !saved.buffer) throw new Error("O ZIP deste personagem não está salvo neste aparelho. Importe novamente.");
    const zip = await window.JSZip.loadAsync(saved.buffer);
    const entries = Object.keys(zip.files).filter(path => !zip.files[path].dir);
    const norm = path => String(path || "").replace(/\\/g, "/").toLowerCase();
    const find = ref => {
      if (!ref) return null;
      const wanted = norm(ref);
      return entries.find(path => norm(path) === wanted || norm(path).endsWith("/" + wanted)) || null;
    };
    const meta = readRoster().find(item => item.id === id);
    const defPath = find(meta && meta.def) || entries.find(path => norm(path).endsWith(".def"));
    if (!defPath) throw new Error("Não encontrei o DEF dentro do ZIP.");
    const defText = await zip.file(defPath).async("string");
    const sections = {}; let current = "";
    for (const raw of defText.split(/\r?\n/)) {
      const line = raw.replace(/;.*/, "").trim();
      const m = line.match(/^\[([^\]]+)\]$/);
      if (m) { current = m[1].toLowerCase(); sections[current] = {}; continue; }
      const p = line.match(/^([\w.-]+)\s*=\s*(.*?)\s*$/);
      if (p && current) sections[current][p[1].toLowerCase()] = p[2].replace(/^["']|["']$/g, "");
    }
    const files = sections.files || {};
    const airPath = find(files.anim) || entries.find(path => norm(path).endsWith(".air"));
    const sffPath = find(files.sprite) || entries.find(path => norm(path).endsWith(".sff"));
    if (!airPath || !sffPath) throw new Error("O ZIP precisa conter os arquivos AIR e SFF.");
    const airText = await zip.file(airPath).async("string");
    const sffBytes = await zip.file(sffPath).async("uint8array");
    let paletteBytes = null;
    const palPath = find(files.pal1);
    if (palPath) paletteBytes = await zip.file(palPath).async("uint8array");
    return { name: (meta && meta.name) || (sections.info && (sections.info.displayname || sections.info.name)) || "MUGEN", airText, sffBytes, paletteBytes };
  };

  function addCard(character) {
    if (roster.querySelector('[data-fighter="' + CSS.escape(character.id) + '"]')) return;
    const card = document.createElement("div");
    card.setAttribute("role", "button"); card.tabIndex = 0; card.className = "pick imported-pick";
    card.dataset.fighter = character.id; card.dataset.name = character.name;
    const portrait = document.createElement("span"); portrait.className = "portrait";
    portrait.textContent = character.name.trim().charAt(0).toUpperCase() || "M";
    const name = document.createElement("b"); name.textContent = character.name;
    const details = document.createElement("small"); details.textContent = character.animations + " ações • ZIP salvo";
    const remove = document.createElement("button");
    remove.type = "button"; remove.className = "delete-character"; remove.textContent = "APAGAR";
    remove.setAttribute("aria-label", "Excluir " + character.name);
    remove.addEventListener("click", async ev => {
      ev.preventDefault(); ev.stopPropagation();
      if (!window.confirm("Excluir " + character.name + " deste aparelho?")) return;
      remove.disabled = true;
      try {
        await deleteArchive(character.id);
        localStorage.setItem(KEY, JSON.stringify(readRoster().filter(item => item.id !== character.id)));
        if (character.id === "mugen-kfm") localStorage.setItem(DISMISSED_KFM, "1");
        card.remove();
        window.dispatchEvent(new CustomEvent("ikemen:character-deleted", { detail: { id: character.id } }));
        say(character.name + " foi excluído do aparelho.");
      } catch (error) { remove.disabled = false; say(error?.message || "Não foi possível excluir.", true); }
    });
    card.append(portrait, name, details, remove); roster.append(card);
  }

  readRoster().forEach(addCard);
  button.addEventListener("click", () => input.click());

  async function importBuffer(buffer, filename) {
    if (!window.JSZip) throw new Error("O leitor ZIP não carregou. Abra o site no Safari com internet e tente novamente.");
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
    const name = readValue(info, "displayname") || readValue(info, "name") || filename.replace(/\.zip$/i, "");
    const resolve = ref => {
      if (!ref) return null;
      const wanted = normalize(ref);
      return entries.find(entry => {
        const candidate = normalize(entry);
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

    const id = "mugen-" + (filename.toLowerCase().includes("kfm") ? "kfm" : Date.now().toString(36));
    const character = { id, name, animations: actions.size, files: entries.length, def: defPath, sff: sffPath, air: airPath, importedAt: Date.now() };
    await saveArchive(id, name, buffer);
    const current = readRoster().filter(item => item.id !== id);
    current.push(character);
    localStorage.setItem(KEY, JSON.stringify(current));
    addCard(character);
    say(name + " carregado: " + entries.length + " arquivos, " + actions.size + " ações. ZIP guardado. Selecione o personagem e comece a luta para jogar com os sprites originais.");
    window.dispatchEvent(new CustomEvent("ikemen:character-imported", { detail: character }));
    return character;
  }

  input.addEventListener("change", async () => {
    const file = input.files && input.files[0];
    if (!file) return;
    say("Lendo e guardando o personagem...");
    try {
      await importBuffer(await file.arrayBuffer(), file.name);
    } catch (error) {
      say(error && error.message ? error.message : "Falha ao ler o ZIP.", true);
    } finally { input.value = ""; }
  });

  async function ensureBundledKfm() {
    const existing = readRoster().find(item => item.id === "mugen-kfm");
    if (existing) {
      try {
        const saved = await window.IKEMENCharacters.getArchive("mugen-kfm");
        if (saved && saved.buffer) return;
      } catch (_) {}
    }
    say("Preparando Kung Fu Man para seleção...");
    const response = await fetch("./characters/kfm.zip", { cache: "no-store" });
    if (!response.ok) throw new Error("Não consegui baixar o KFM do projeto (" + response.status + ").");
    await importBuffer(await response.arrayBuffer(), "kfm.zip");
    say("Kung Fu Man pronto. Selecione KFM e toque em COMEÇAR LUTA.");
  }

  if (localStorage.getItem(DISMISSED_KFM) !== "1") ensureBundledKfm().catch(error => say("Falha ao preparar KFM: " + (error?.message || error), true));

  if (testButton) testButton.addEventListener("click", async () => {
    localStorage.removeItem(DISMISSED_KFM);
    testButton.disabled = true;
    say("Baixando o Kung Fu Man de teste do próprio projeto...");
    try {
      const response = await fetch("./characters/kfm.zip", { cache: "no-store" });
      if (!response.ok) throw new Error("Não consegui baixar characters/kfm.zip (" + response.status + ").");
      await importBuffer(await response.arrayBuffer(), "kfm.zip");
    } catch (error) {
      say(error && error.message ? error.message : "Falha ao carregar o KFM de teste.", true);
    } finally { testButton.disabled = false; }
  });
})();