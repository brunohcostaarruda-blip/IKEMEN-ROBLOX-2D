(() => {
  const $ = id => document.getElementById(id);
  const parse = source => {
    const sections = {}; let current = "";
    for (const raw of source.replace(/^\\uFEFF/, "").split(/\\r?\\n/)) {
      const line = raw.replace(/;.*/, "").trim();
      const head = line.match(/^\\[([^\\]]+)\\]$/);
      if (head) { current = head[1].trim().toLowerCase(); sections[current] = {}; continue; }
      const pair = line.match(/^([^=]+?)\\s*=\\s*(.*?)\\s*$/);
      if (pair && current) sections[current][pair[1].trim().toLowerCase()] = pair[2].replace(/^[\"']|[\"']$/g, "");
    }
    return sections;
  };
  async function load() {
    const status = $("import-status");
    try {
      if (!window.JSZip || !window.MUGENRenderer) throw new Error("Leitores ainda não carregados.");
      const response = await fetch("./characters/data.zip", { cache: "no-store" });
      if (!response.ok) throw new Error("ZIP do screenpack indisponível (" + response.status + ").");
      const zip = await JSZip.loadAsync(await response.arrayBuffer());
      const paths = Object.keys(zip.files).filter(p => !zip.files[p].dir);
      const find = wanted => paths.find(p => p.toLowerCase() === wanted.toLowerCase() || p.toLowerCase().endsWith("/" + wanted.toLowerCase()));
      const defPath = find("data/ikemen1/system.def") || find("system.def");
      if (!defPath) throw new Error("Não encontrei system.def.");
      const sections = parse(await zip.file(defPath).async("string"));
      const base = defPath.slice(0, defPath.lastIndexOf("/") + 1);
      const files = sections.files || {};
      const sffRef = files.spr || files.sprite || "system.sff";
      const sffPath = find(base + sffRef) || find(sffRef) || find("data/ikemen1/system.sff");
      if (!sffPath) throw new Error("Não encontrei system.sff.");
      const info = sections["select info"] || {};
      const readPair = value => {
        const m = String(value || "").match(/(-?\\d+)\\s*,\\s*(-?\\d+)/);
        return m ? [+m[1], +m[2]] : null;
      };
      const face = readPair(info["p1.face.spr"]) || readPair(info["p2.face.spr"]) || [9000, 0];
      const bytes = await zip.file(sffPath).async("uint8array");
      const canvases = await window.MUGENRenderer.decodeSprites(bytes, [face]);
      if (!canvases[0]) throw new Error("O sprite de interface indicado no system.def não foi encontrado.");
      const banner = document.createElement("div");
      banner.className = "screenpack-banner";
      banner.setAttribute("aria-label", "Arte original do screenpack IKEMEN GO");
      const image = document.createElement("img");
      image.alt = "Arte do screenpack IKEMEN GO";
      image.src = canvases[0].toDataURL("image/png");
      banner.append(image);
      const menu = $("menu"), picks = $("fighter-picks");
      if (menu && picks && !$("screenpack-banner")) { banner.id = "screenpack-banner"; menu.insertBefore(banner, picks); }
      document.documentElement.classList.add("screenpack-loaded");
      if (status) status.textContent = "Screenpack IKEMEN GO carregado. Selecione um personagem para jogar.";
    } catch (error) {
      console.warn("Screenpack:", error);
      if (status && !status.textContent.includes("carregado")) status.textContent = "Seletor personalizado ativo; recursos do screenpack: " + (error.message || error);
    }
  }
  window.addEventListener("load", () => load(), { once: true });
})();