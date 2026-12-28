(() => {
  const WASM_URL = "./vendor/sff.wasm";
  let decoderPromise;
  async function decoder() {
    if (decoderPromise) return decoderPromise;
    decoderPromise = (async () => {
      if (typeof Go !== "function") throw new Error("O leitor de sprites não carregou.");
      const go = new Go();
      let bytes = null, lastError = "";
      const sources = [{ url: WASM_URL, headers: {} }];
      for (const source of sources) {
        try {
          const response = await fetch(source.url, { headers: source.headers, cache: "no-store" });
          if (!response.ok) throw new Error("HTTP " + response.status);
          const candidate = await response.arrayBuffer();
          const magic = new Uint8Array(candidate, 0, Math.min(4, candidate.byteLength));
          if (magic.length !== 4 || magic[0] !== 0 || magic[1] !== 97 || magic[2] !== 115 || magic[3] !== 109) {
            throw new Error("O servidor devolveu um arquivo que não é WASM (" + response.headers.get("content-type") + ").");
          }
          bytes = candidate;
          break;
        } catch (error) { lastError = error.message || String(error); }
      }
      if (!bytes) throw new Error("Não foi possível obter o leitor de sprites. " + lastError);
      const loaded = await WebAssembly.instantiate(bytes, go.importObject);
      go.run(loaded.instance).catch(() => {});
      for (let i = 0; i < 100; i++) {
        if (window.OpenKakutouSff) return window.OpenKakutouSff;
        await new Promise(resolve => setTimeout(resolve, 30));
      }
      throw new Error("O leitor de sprites não iniciou.");
    })();
    return decoderPromise;
  }

  function parseAIR(text) {
    const actions = new Map();
    let action = null, boxes = null, boxName = "";
    for (const raw of text.replace(/^\uFEFF/, "").split(/\r?\n/)) {
      const line = raw.replace(/;.*/, "").trim();
      if (!line) continue;
      let m = line.match(/^\[\s*Begin\s+Action\s+(\d+)\s*\]$/i);
      if (m) {
        action = { id: +m[1], frames: [], loopStart: -1, clsn1Default: [], clsn2Default: [] };
        actions.set(action.id, action); boxes = null; boxName = ""; continue;
      }
      if (!action) continue;
      if (/^LoopStart$/i.test(line)) { action.loopStart = action.frames.length; continue; }
      m = line.match(/^Clsn([12])Default\s*:/i);
      if (m) { boxName = "clsn" + m[1] + "Default"; boxes = action[boxName]; continue; }
      m = line.match(/^Clsn([12])\s*:/i);
      if (m) { boxName = "clsn" + m[1]; boxes = []; action._boxes = action._boxes || {}; action._boxes[boxName] = boxes; continue; }
      m = line.match(/^Clsn[12]\[\s*\d+\s*\]\s*=\s*(-?\d+)\s*,\s*(-?\d+)\s*,\s*(-?\d+)\s*,\s*(-?\d+)/i);
      if (m && boxes) { boxes.push([+m[1],+m[2],+m[3],+m[4]]); continue; }
      const f = line.split(",").map(v => v.trim());
      if (f.length >= 5 && f.slice(0,5).every(v => /^-?\d+$/.test(v))) {
        action.frames.push({
          group:+f[0], image:+f[1], x:+f[2], y:+f[3], time:+f[4], flip:(f[5]||"").toUpperCase(),
          clsn1: action._boxes && action._boxes.clsn1 ? action._boxes.clsn1.slice() : action.clsn1Default.slice(),
          clsn2: action._boxes && action._boxes.clsn2 ? action._boxes.clsn2.slice() : action.clsn2Default.slice()
        });
        action._boxes = {}; boxes = null; boxName = "";
      }
    }
    for (const [id,a] of actions) { delete a._boxes; if (!a.frames.length) actions.delete(id); }
    return actions;
  }

  function canvasFor(result) {
    if (!result || result.error || !result.pixels) return null;
    const c = document.createElement("canvas");
    c.width = result.width; c.height = result.height;
    const ctx = c.getContext("2d");
    ctx.putImageData(new ImageData(new Uint8ClampedArray(result.pixels), result.width, result.height),0,0);
    return c;
  }

  class Fighter {
    constructor(actions,sprites,x,face) {
      this.actions=actions; this.sprites=sprites; this.x=x; this.face=face;
      this.action=0; this.index=0; this.tick=0; this.once=false; this.hit=0; this.guard=0; this.attackDone=false;
    }
    set(id,once=false) {
      if (!this.actions.has(id)) id=this.actions.has(0)?0:this.actions.keys().next().value;
      if (this.action===id && !once) return;
      this.action=id; this.index=0; this.tick=0; this.once=once; this.attackDone=false;
    }
    get anim(){return this.actions.get(this.action)||this.actions.get(0);}
    get frame(){const a=this.anim;return a&&a.frames[Math.min(this.index,a.frames.length-1)];}
    advance(){
      const a=this.anim,f=this.frame;if(!a||!f||f.time<0)return;
      if(++this.tick<Math.max(1,f.time))return;
      this.tick=0;this.index++;
      if(this.index>=a.frames.length){
        if(a.loopStart>=0)this.index=a.loopStart;
        else if(this.once)this.set(0);
        else this.index=0;
      }
    }
  }

  class Match {
    constructor(canvas,name,actions,sprites) {
      this.canvas=canvas;this.ctx=canvas.getContext("2d");this.actions=actions;this.sprites=sprites;this.name=name;
      this.p=new Fighter(actions,sprites,82,1);this.e=new Fighter(actions,sprites,238,-1);
      this.pHp=100;this.eHp=100;this.cpuClock=0;this.blocking=false;this.running=true;this.frameId=0;this.last=0;
      this.pBar=document.getElementById("player-health");this.eBar=document.getElementById("enemy-health");this.status=document.getElementById("status");this.message=document.getElementById("fight-message");
      this.bars();this.say("FIGHT!");this.loop=this.loop.bind(this);this.frameId=requestAnimationFrame(this.loop);
    }
    say(t){this.message.textContent=t;this.message.classList.remove("show");void this.message.offsetWidth;this.message.classList.add("show");}
    bars(){this.pBar.style.width=this.pHp+"%";this.eBar.style.width=this.eHp+"%";}
    hit(attacker,defender,playerSide){
      if(attacker.action===200)return;
      attacker.set(200,true);
      this.checkAttack(attacker,defender,playerSide);
    }
    checkAttack(attacker,defender,playerSide){
      if(attacker.action!==200||attacker.attackDone)return;
      const f=attacker.frame,dx=Math.abs(attacker.x-defender.x);
      let reach=dx<54;
      if(f&&f.clsn1&&f.clsn1.length)reach=f.clsn1.some(b=>{
        const center=(b[0]+b[2])/2+f.x,range=Math.max(20,Math.abs(b[2]-b[0])/2);
        return Math.abs(attacker.x+center*attacker.face-defender.x)<range+22;
      });
      if(reach){
        attacker.attackDone=true;
        attacker.attackDone=true;
        if(!playerSide&&this.blocking){
          defender.set(130,true);this.status.textContent="Defesa!";return;
        }
        defender.hit=9;defender.set(5000,true);defender.x=Math.max(24,Math.min(296,defender.x+attacker.face*9));
        if(playerSide)this.eHp=Math.max(0,this.eHp-9);
        else this.pHp=Math.max(0,this.pHp-7);
        this.bars();this.status.textContent=playerSide?"Golpe conectado!":"A CPU acertou!";
        if(this.pHp<=0||this.eHp<=0){this.running=false;this.say(this.eHp<=0?"VITÓRIA!":"DERROTA");}
      }
    }
    press(action,down){
      if(!this.running)return;
      if(action==="left"||action==="right"){
        if(!down){if(this.p.action===20||this.p.action===21)this.p.set(0);return;}
        this.p.x=Math.max(24,Math.min(296,this.p.x+(action==="left"?-10:10)));
        this.p.set(action==="right"?20:21);
      } else if(!down)return;
      else if(action==="jump")this.p.set(40,true);
      else if(action==="block"){this.blocking=true;this.p.guard=25;this.p.set(130,true);}
      else if(action==="attack")this.hit(this.p,this.e,true);
    }
    update(){
      const p=this.p,e=this.e;p.face=p.x<=e.x?1:-1;e.face=-p.face;
      if(p.guard>0&&--p.guard===0)this.blocking=false;
      if(p.hit>0)p.hit--;if(e.hit>0)e.hit--;
      p.advance();e.advance();this.checkAttack(p,e,true);this.checkAttack(e,p,false);this.cpuClock++;
      if(e.action!==200&&e.action!==5000){
        if(Math.abs(e.x-p.x)>62){e.x+=e.face*1.1;e.set(20);}
        else if(this.cpuClock>72){this.cpuClock=0;this.hit(e,p,false);}
        else if(e.action!==20)e.set(0);
      }
    }
    drawFighter(f){
      const fr=f.frame;if(!fr)return;
      const s=this.sprites.get(fr.group+":"+fr.image);if(!s)return;
      const c=this.ctx;c.save();c.translate(f.x,204);c.scale(f.face*(fr.flip.includes("H")?-1:1),fr.flip.includes("V")?-1:1);
      if(f.hit)c.filter="brightness(2)";
      c.drawImage(s,fr.x-s.axisX,fr.y-s.axisY);c.restore();
    }
    draw(){
      this.ctx.clearRect(0,0,320,240);this.drawFighter(this.p);this.drawFighter(this.e);
    }
    loop(now){
      if(!this.running)return;
      if(!this.last||now-this.last>=1000/60){this.last=now;this.update();this.draw();}
      this.frameId=requestAnimationFrame(this.loop);
    }
    stop(){this.running=false;if(this.frameId)cancelAnimationFrame(this.frameId);}
  }

  async function create(data,canvas){
    const api=await decoder(),actions=parseAIR(data.airText);
    if(!actions.size||!actions.has(0))throw new Error("Não encontrei a animação parada (Action 0) no AIR.");
    const meta=api.load(data.sffBytes);
    if(!meta||meta.error)throw new Error(meta?.error||"O leitor não conseguiu analisar o arquivo SFF.");
    let groups;
    try { groups=JSON.parse(meta.spriteGroups||"[]"); }
    catch (_) { throw new Error("O leitor retornou metadados SFF inválidos."); }
    const spriteMeta=new Map();
    for(const group of groups)for(const sprite of (group.sprites||[])){
      spriteMeta.set(sprite.group+":"+sprite.image,sprite);
    }
    const requests=[],seen=new Set();
    // Prioriza primeiro os sprites das animações essenciais para evitar picos
    // de memória no Safari do iPhone ao decodificar personagens grandes.
    const priority=[0,5,20,21,40,130,200,5000];
    const ordered=[...priority.map(id=>actions.get(id)).filter(Boolean),...([...actions.values()].filter(a=>!priority.includes(a.id)))];
    for(const a of ordered)for(const frame of a.frames){
      const k=frame.group+":"+frame.image;
      if(!seen.has(k)&&spriteMeta.has(k)){seen.add(k);requests.push([frame.group,frame.image]);}
    }
    if(!requests.length)throw new Error("Nenhuma imagem usada pelo AIR foi encontrada no SFF.");
    const MAX_SPRITES=180, BATCH_SIZE=10;
    const selectedRequests=requests.slice(0,MAX_SPRITES);
    const sprites=new Map();let count=0,firstError="";
    for(let start=0;start<selectedRequests.length;start+=BATCH_SIZE){
      const batch=selectedRequests.slice(start,start+BATCH_SIZE);
      let decoded;
      try { decoded=api.resolveSprites(data.sffBytes,batch,data.paletteBytes||null); }
      catch(error){throw new Error("Falha ao decodificar sprites ("+(start+1)+" de "+selectedRequests.length+"): "+(error?.message||error));}
      if(!decoded||decoded.length!==batch.length)throw new Error("O leitor SFF falhou ao devolver um lote de sprites.");
      for(let i=0;i<batch.length;i++){
        const result=decoded[i],c=canvasFor(result);
        if(c){
          const metaSprite=spriteMeta.get(batch[i][0]+":"+batch[i][1]);
          c.axisX=metaSprite?.axisX??0;c.axisY=metaSprite?.axisY??0;
          sprites.set(batch[i][0]+":"+batch[i][1],c);count++;
        } else if(result?.error&&!firstError) firstError=result.error;
      }
      decoded=null;
      await new Promise(resolve=>setTimeout(resolve,0));
    }
    if(!count)throw new Error("Não consegui decodificar os sprites do SFF. "+firstError);
    if(requests.length>MAX_SPRITES) console.warn("Personagem grande: sprites limitados para proteger a memória do iPhone.");
    return new Match(canvas,data.name,actions,sprites);
  }
  window.MUGENRenderer={create,parseAIR,async decodeSprites(sffBytes,requests){const api=await decoder();const meta=api.load(sffBytes);if(!meta||meta.error)throw new Error(meta?.error||'Falha ao ler SFF.');const decoded=api.resolveSprites(sffBytes,requests,null);return decoded.map(canvasFor);}};
})();