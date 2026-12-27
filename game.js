(() => {
  const $ = (id) => document.getElementById(id);
  const menu = $("menu"), battle = $("battle");
  const player = $("player"), enemy = $("enemy");
  const playerBar = $("player-health"), enemyBar = $("enemy-health");
  const status = $("status"), message = $("fight-message");
  let selected = "sora", running = false, p = 24, e = 68;
  let hp = 100, ehp = 100, jumping = false, blocking = false, attacking = false;
  let held = {left:false,right:false};
  let combo = 0, lastHit = 0, enemyTimer = 0, lastFrame = 0;
  const clamp = (v,min,max) => Math.max(min,Math.min(max,v));
  $("fighter-picks").addEventListener("click", ev => {
    const btn = ev.target.closest(".pick");
    if (!btn) return;
    selected = btn.dataset.fighter;
    document.querySelectorAll(".pick").forEach(x => x.classList.toggle("selected", x === btn));
    $("player-name").textContent = (btn.dataset.name || selected).toUpperCase().slice(0,18);
  });
  $("start").addEventListener("click", () => {
    menu.classList.add("hidden"); battle.classList.remove("hidden");
    const selectedButton = document.querySelector(`.pick[data-fighter="${selected}"]`);
    $("player-name").textContent = (selectedButton?.dataset.name || selected).toUpperCase().slice(0,18);
    reset(); running = true; showMessage("FIGHT!"); requestAnimationFrame(loop);
  });
  $("back-menu").addEventListener("click", () => { running = false; battle.classList.add("hidden"); menu.classList.remove("hidden"); });
  function reset(){p=24;e=68;hp=100;ehp=100;combo=0;player.style.left=p+"%";enemy.style.left=e+"%";updateBars();status.textContent="Aproxime-se e use GOLPE";player.classList.remove("hit","attacking","blocking","jumping");enemy.classList.remove("hit","attacking");}
  function updateBars(){playerBar.style.width=hp+"%";enemyBar.style.width=ehp+"%";}
  function showMessage(text){message.textContent=text;message.classList.remove("show");void message.offsetWidth;message.classList.add("show");}
  function press(action,down){
    if(!running)return;
    if(action==="left"||action==="right"){held[action]=down;return;}
    if(!down)return;
    if(action==="jump"&&!jumping){jumping=true;player.classList.add("jumping");setTimeout(()=>{jumping=false;player.classList.remove("jumping");},620);}
    if(action==="block"){blocking=true;player.classList.add("blocking");setTimeout(()=>{blocking=false;player.classList.remove("blocking");},650);}
    if(action==="attack")attack();
  }
  document.querySelectorAll("[data-control]").forEach(btn=>{
    const action=btn.dataset.control;
    btn.addEventListener("pointerdown",ev=>{ev.preventDefault();btn.setPointerCapture?.(ev.pointerId);press(action,true);});
    btn.addEventListener("pointerup",ev=>{ev.preventDefault();if(action==="left"||action==="right")press(action,false);});
    btn.addEventListener("pointercancel",()=>{if(action==="left"||action==="right")press(action,false);});
    btn.addEventListener("lostpointercapture",()=>{if(action==="left"||action==="right")press(action,false);});
  });
  window.addEventListener("keydown",ev=>{
    const k=ev.key.toLowerCase();
    if(["arrowleft","a"].includes(k)){ev.preventDefault();press("left",true)}
    if(["arrowright","d"].includes(k)){ev.preventDefault();press("right",true)}
    if(k===" "||k==="w")press("jump",true);
    if(k==="k")press("block",true);
    if(k==="j"&&!ev.repeat)press("attack",true);
  });
  window.addEventListener("keyup",ev=>{
    const k=ev.key.toLowerCase();
    if(["arrowleft","a"].includes(k))press("left",false);
    if(["arrowright","d"].includes(k))press("right",false);
  });
  function attack(){
    if(attacking)return;
    attacking=true;player.classList.add("attacking");
    setTimeout(()=>{attacking=false;player.classList.remove("attacking")},230);
    const distance=Math.abs((p+4)-(e+4));
    if(distance<20){
      const now=performance.now();combo=now-lastHit<1000?combo+1:1;lastHit=now;
      const damage=[8,11,15][(combo-1)%3];ehp=clamp(ehp-damage,0,100);
      e=clamp(e+8,48,82);enemy.style.left=e+"%";enemy.classList.add("hit");
      setTimeout(()=>enemy.classList.remove("hit"),180);
      status.textContent=combo+" HIT COMBO  •  -"+damage+" HP";updateBars();
      if(ehp<=0){running=false;showMessage("VITÓRIA!");status.textContent="Você venceu! Volte ao menu para jogar novamente."}
    }else{status.textContent="Errou! Chegue mais perto."}
  }
  function loop(t){
    if(!running)return;
    const dt=Math.min((t-lastFrame)/16.67||1,2);lastFrame=t;
    if(held.left)p=clamp(p-0.48*dt,3,82);
    if(held.right)p=clamp(p+0.48*dt,3,82);
    player.style.left=p+"%";
    enemyTimer+=dt;
    if(enemyTimer>95&&ehp>0&&hp>0){
      enemyTimer=0;
      if(e>p+13)e=Math.max(p+12,e-2.2);
      else if(e<p+8)e=Math.min(82,e+2);
      enemy.style.left=e+"%";
      if(Math.abs(e-p)<16){
        enemy.classList.add("attacking");
        setTimeout(()=>enemy.classList.remove("attacking"),220);
        if(!blocking){hp=clamp(hp-6,0,100);player.classList.add("hit");setTimeout(()=>player.classList.remove("hit"),170);status.textContent="A CPU acertou! -6 HP";}
        else status.textContent="Defesa! Dano reduzido.";
        updateBars();
        if(hp<=0){running=false;showMessage("DERROTA");status.textContent="A CPU venceu. Volte ao menu para tentar novamente."}
      }
    }
    requestAnimationFrame(loop);
  }
  if("serviceWorker" in navigator && location.protocol.startsWith("http"))window.addEventListener("load",()=>navigator.serviceWorker.register("./sw.js").catch(()=>{}));
})();