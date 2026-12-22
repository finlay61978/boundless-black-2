<script>
{
/* If the page is hosted somewhere other than its own server, put the server address here, for example "wss://example.com". */
const SERVER="";
/* The Windows app's download address. The button stays hidden while this is empty. */
const EXE="https://github.com/finlay61978/boundless-black-2/releases/download/app/Boundless-Black-2-Setup.exe";
const VER=2; /* raise this whenever the shuffle rules change, so old saves are never loaded into a different game */
const $=i=>document.getElementById(i),PATCH="https://magickappy.github.io/boundless-black-2/download/boundless-black-2-v1.1.0.xdelta",EJS="https://cdn.emulatorjs.org/4.2.3/data/";
/* settings on the page; everything except the first line is off unless chosen */
const DEF={wild:"0",start:"0",train:"0",lvl:"0",abil:"0",moves:"0",stats:"0",sim:true,fair:true,xl:true,xm:true,xu:true,xp:true,gr:true,gg:true,ge:true,gs:true,g9:true,mega:true,
 hide:false,start3:false,statics:"0",boss:false,evolve:"0",six:false,titems:false,megas:false,leadtype:false,nouseless:false,best:false,stab:"0",tm:false,tmc:"0",hmall:false,field:false,hidden:false,gifts:false,shops:false,shopmix:false,nocap:false,noexp:false};
const IDS=["seed",...Object.keys(DEF),"diff"],PICK=["wild","start","train","lvl","abil","moves","stats"],EXTRA=["start3","statics","evolve","six","titems","megas","leadtype","nouseless","best","stab","tm","tmc","hmall","field","hidden","gifts","shops","shopmix","nocap","noexp"];
const base0={...DEF,wild:"area",start:"three"},PRE={light:base0,classic:{...base0,train:"rand"},hard:{...base0,train:"rand",lvl:"15",six:true,titems:true,megas:true,leadtype:true,nouseless:true,best:true,evolve:"50"},chaos:{...base0,wild:"each",start:"any",statics:"any",train:"rand",abil:"each",moves:"rand",stats:"fam",tm:true,tmc:"rand",field:true,hidden:true,gifts:true,shops:true,sim:false,xl:false,xm:false,xu:false,xp:false}};
const LS={get:k=>{try{return localStorage.getItem(k)}catch{return null}},set:(k,v)=>{try{localStorage.setItem(k,v);return true}catch{return false}},del:k=>{try{localStorage.removeItem(k)}catch{}},json:(k,d)=>{try{return JSON.parse(LS.get(k))||d}catch{return d}}};
const rnd=(n,c="ABCDEFGHJKMNPQRSTUVWXYZ23456789")=>[...crypto.getRandomValues(new Uint8Array(n))].map(x=>c[x%c.length]).join("");
const el=(t,x,c)=>{const e=document.createElement(t);if(x!==undefined)e.textContent=x;if(c)e.className=c;return e},btn=(x,f,c)=>{const b=el("button",x,c);b.type="button";b.onclick=f;return b};
const txt=(i,t)=>{if($(i).textContent!==t)$(i).textContent=t};
const save=(b,n)=>{const a=el("a");a.href=URL.createObjectURL(b);a.download=n;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),6e5)};
const copy=async(t,b)=>{const o=b.dataset.o||(b.dataset.o=b.textContent);try{await navigator.clipboard.writeText(t);b.textContent="Copied"}catch{b.textContent="Couldn't copy"}setTimeout(()=>b.textContent=o,1800)};
const b64=u=>{let s="";for(let i=0;i<u.length;i+=8192)s+=String.fromCharCode(...u.subarray(i,i+8192));return btoa(s)},un64=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0));
let base=null,game=null,places=[],spoiler="",busy=false,then=null,names=[],playing=false,started=false,invite="";

/* ---- status panel ---- */
const say=(t,s,p)=>{txt("stitle",t);if(s!==undefined)txt("stext",s);$("barw").hidden=p===undefined;if(p!==undefined){const n=Math.round(p*100);$("bar").style.width=n+"%";$("barw").setAttribute("aria-valuenow",n)}if(playing&&!started){txt("idle",t+(p!==undefined?" "+Math.round(p*100)+"%":""))}};
const btns=()=>{party();for(const i of["playit","plain"])$(i).disabled=!game||busy||playing;$("run").disabled=!game||busy;$("nogame").hidden=!!game;drawGames()};
const fail=(t,title)=>{busy=false;then=null;if(playing&&!started)leavePlay(true);$("err").textContent=t;$("err").hidden=false;$("barw").hidden=true;txt("stitle",title||(game?"Something went wrong":"That didn't work"));btns();$("err").scrollIntoView({block:"center"})};
const w=new Worker(URL.createObjectURL(new Blob([$("core-src").textContent],{type:"text/javascript"})));
w.onerror=()=>fail("Something went wrong in the browser. Reload the page, or try Chrome or Edge on a computer.");

/* ---- the patched game, kept in this browser ---- */
const store={
 async put(b){try{const q=navigator.storage.estimate&&await navigator.storage.estimate();if(q&&q.quota-q.usage<b.size*1.02)return"space";const d=await navigator.storage.getDirectory(),f=await d.getFileHandle("bb2.nds",{create:true}),s=await f.createWritable();await b.stream().pipeTo(s);if((await f.getFile()).size!==b.size)throw 0;LS.set("bb2ok","1");return""}catch(e){await this.del();return e&&e.name==="QuotaExceededError"?"space":"blocked"}},
 async get(){try{if(!LS.get("bb2ok"))return null;const f=await(await(await navigator.storage.getDirectory()).getFileHandle("bb2.nds")).getFile();return f.size===536870912?f:null}catch{return null}},
 async del(){LS.del("bb2ok");try{await(await navigator.storage.getDirectory()).removeEntry("bb2.nds");return true}catch{return false}}};
async function ready(b,s,keep){busy=false;game=b;say("Your game is ready",s);$("saverow").hidden=false;$("patchrow").hidden=true;$("drop").classList.add("small");txt("dropnote","Use a different file");btns();w.postMessage({cmd:"names",file:b});if(!net.on&&!playing)$("party").scrollIntoView({block:"center"});
 if(keep){txt("stext",s+" Saving it in this browser for next time…");const e=await store.put(b);if(game!==b)return;txt("stext",e?s+(e==="space"?" There isn't enough free space to keep it in this browser, so save the patched game to your computer and add that next time.":" This browser won't keep it (private windows don't), so save the patched game to your computer and add that next time."):s+" It's kept in this browser, so you won't need to add it again.")}}
const patch=p=>{busy=true;$("err").hidden=true;$("patchrow").hidden=true;say("Patching your game","This takes a minute or so. Keep this tab open.",0);w.postMessage({cmd:"patch",file:base,patch:p})};
async function getPatch(){say("Downloading the patch","76 MB, straight from the creator's site.",0);try{const r=await fetch(PATCH);if(!r.ok)throw 0;const n=+r.headers.get("content-length")||76218083,rd=r.body.getReader(),c=[];let g=0;for(;;){const{done,value}=await rd.read();if(done)break;c.push(value);g+=value.length;say("Downloading the patch",undefined,Math.min(1,g/n))}patch(new Blob(c))}catch{busy=false;say("Add the patch file","Your game is the right one, but the patch couldn't be downloaded automatically.");$("patchrow").hidden=false}}
w.onmessage=({data:m})=>{if(m.err)return fail(m.err);if(m.p!==undefined)return say(m.t,undefined,m.p);
 if(m.done==="names"){sayReady();names=m.names;places=m.places||[];draw();drawSoul();return}
 if(m.done==="check"){if(m.kind==="bb2")ready(m.blob,"It's already patched, so go straight to playing.",true);else{base=m.blob;getPatch()}}
 if(m.done==="patch")ready(m.blob,"It's patched to version 1.1.0 and passed the creator's own check.",true);
 if(m.done==="shuffle"){busy=false;say("Your shuffle is ready","Start a new game on it, or carry on from your save.");spoiler=m.log;const l=[];const quiet=now&&now.hide||!now&&$("hide").checked;if(m.starters&&quiet)l.push("Your starters are a surprise");else if(m.starters)["Snivy","Tepig","Oshawott"].forEach((x,i)=>l.push(x+" is now "+m.starters[i]));if(m.wild)l.push(m.wild.toLocaleString()+" wild slots changed");if(m.trainers)l.push(m.trainers.toLocaleString()+" trainer Pokémon changed");$("reslist").replaceChildren(...l.map(t=>el("li",t)));$("res").hidden=false;if(m.starters&&!quiet)line("Your starters: "+m.starters.map((x,i)=>["Snivy","Tepig","Oshawott"][i]+" is "+x).join(", ")+".");btns();const f=then;then=null;f&&f(m.blob)}};
const take=f=>{if(!f||busy)return;if(playing)return fail("Reload the page to use a different game.");busy=true;game=base=null;btns();$("saverow").hidden=$("patchrow").hidden=$("err").hidden=true;txt("dropnote",f.name);say("Checking your game","Your game stays on this device.",0);$("work").scrollIntoView({block:"center"});w.postMessage({cmd:"check",file:f,name:f.name})};
$("rom").onchange=e=>{take(e.target.files[0]);e.target.value=""};$("xd").onchange=e=>e.target.files[0]&&patch(e.target.files[0]);
addEventListener("dragover",e=>{e.preventDefault();$("drop").classList.add("over")});addEventListener("dragleave",()=>$("drop").classList.remove("over"));addEventListener("drop",e=>{e.preventDefault();$("drop").classList.remove("over");const f=e.dataTransfer.files[0];if(f)/\.bb2save$/i.test(f.name)?restore(f):take(f)});
$("save").onclick=()=>save(game,"Boundless Black 2 v1.1.0.nds");$("spoil").onclick=()=>save(new Blob([spoiler],{type:"text/plain"}),"Boundless Black 2 spoilers.txt");
const twice=(b,ask,f)=>{const o=b.textContent;let t=0;b.onclick=()=>{if(t){clearTimeout(t);t=0;b.textContent=o;f()}else{b.textContent=ask;t=setTimeout(()=>{t=0;b.textContent=o},4000)}}};
twice($("forget"),"Remove it? Your saves are kept",async()=>{await store.del();location.reload()});

/* ---- shuffle settings and the list of games being played ---- */
const player=()=>{let p=LS.get("bb2player");if(!p){p=rnd(10);LS.set("bb2player",p)}return p};
const get=()=>Object.fromEntries(IDS.map(i=>[i,$(i).type==="checkbox"?$(i).checked:$(i).value.trim()]));
const set=o=>{o={...o};if(o.noleg!==undefined&&o.xl===undefined)o.xl=o.xm=o.xu=o.xp=o.noleg;IDS.forEach(i=>{if(o[i]===undefined)return;const e=$(i);if(e.type==="checkbox")e.checked=o[i]===true||o[i]==="1";else if(e.tagName!=="SELECT"||[...e.options].some(x=>x.value===String(o[i])))e.value=o[i]});mark()};
const mark=()=>{const o=get();document.querySelectorAll("[data-p]").forEach(b=>b.setAttribute("aria-pressed",Object.entries(PRE[b.dataset.p]).every(([k,v])=>o[k]===v)));document.querySelectorAll(".grp").forEach(g=>{const n=[...g.querySelectorAll("select,input")].filter(e=>o[e.id]!==DEF[e.id]).length;g.querySelector(".cnt").textContent=n?n+" changed":""});for(const[k,on]of[["hide",o.start!=="0"],["start3",true],["gr",o.train!=="0"],["gg",o.train!=="0"],["ge",o.train!=="0"],["gs",o.train!=="0"],["boss",o.lvl!=="0"],["stab",o.moves!=="0"],["shopmix",o.shops],["g9",o.abil!=="0"],["mega",o.abil!=="0"]])$(k).disabled=!on};
IDS.forEach(i=>$(i).addEventListener("input",mark));document.querySelectorAll("[data-p]").forEach(b=>b.onclick=()=>set(PRE[b.dataset.p]));
/* the exact options the engine uses; settings that change nothing are left out so they can't split saves */
const real=()=>{const o=get();if(o.diff)o.seed+=":"+player();const g=[["gr","r"],["gg","g"],["ge","e"],["gs","s"]].filter(x=>o[x[0]]).map(x=>x[1]).join(""),x=[["xl","l"],["xm","m"],["xu","u"],["xp","p"]].filter(x=>o[x[0]]).map(x=>x[1]).join("");
 const r={seed:o.seed,wild:o.wild,start:o.start,train:g?o.train:"0",lvl:o.lvl,abil:o.abil,moves:o.moves,stats:o.stats,sim:o.sim,noleg:x.length===4,fair:o.fair};
 if(x&&x.length<4)r.excl=x;if(r.train!=="0"&&g.length<4)r.tgrp=g;if(r.lvl!=="0"&&o.boss)r.lvlwho="boss";if(r.abil!=="0"){if(!o.g9)r.nog9=true;if(!o.mega)r.nomega=true}
 for(const k of EXTRA)if(o[k]&&o[k]!=="0"&&!(k==="stab"&&r.moves==="0")&&!(k==="shopmix"&&!o.shops))r[k]=o[k];
 if(r.wild==="0"&&r.start==="0"&&r.train==="0"&&!r.statics){r.sim=r.noleg=r.fair=true;delete r.excl}return r};
const nothing=o=>PICK.every(k=>o[k]==="0")&&!EXTRA.some(k=>o[k]);
const hash=s=>{let a=5381,b=52711;for(let i=0;i<s.length;i++){a=Math.imul(a,33)^s.charCodeAt(i);b=Math.imul(b,31)^s.charCodeAt(i)}return(a>>>0).toString(36)+(b>>>0).toString(36)};
const gamesList=()=>LS.json("bb2games",[]).filter(g=>g&&g.id);
const remember=g=>{const l=gamesList().filter(x=>x.id!==g.id);l.unshift({...g,at:Date.now()});LS.set("bb2games",JSON.stringify(l.slice(0,30)))};
const shuffleThen=(o,f)=>{if(busy||!game)return false;if(o&&nothing(o)){txt("hint","Pick at least one thing to shuffle.");return false}busy=true;then=f;$("err").hidden=true;txt("hint","");btns();w.postMessage({cmd:"shuffle",file:game,opts:o});return true};
const seedy=()=>{if(!$("seed").value.trim())$("seed").value=rnd(8)};
const newGame=()=>{seedy();const o=real();return{id:"bb2v"+VER+"-"+hash(JSON.stringify(o)),label:"Shuffle "+$("seed").value.trim().slice(0,24),opts:o,ver:VER,core:$("core").value,hide:$("hide").checked&&$("start").value!=="0"}};
$("run").onclick=()=>{seedy();LS.set("bb2opts",JSON.stringify(get()));shuffleThen(real(),b=>save(b,"Boundless Black 2 "+$("seed").value.replace(/[^\w-]/g,"")+".nds"))};
$("playit").onclick=()=>{const g=newGame();if(nothing(g.opts))return txt("hint","Pick at least one thing to shuffle.");LS.set("bb2opts",JSON.stringify(get()));begin(g)};
$("plain").onclick=()=>begin({id:"bb2-plain",label:"No shuffle",opts:null,ver:0,core:$("core").value});
$("dice").onclick=()=>{$("seed").value=rnd(8)};
const link=x=>{const o=get(),q=new URLSearchParams(IDS.map(i=>[i,o[i]===true?"1":o[i]===false?"0":o[i]]));if(x)q.set("room",x);return location.href.split("#")[0]+"#"+q};
$("share").onclick=e=>{seedy();copy(link(),e.currentTarget)};
function drawGames(){const l=gamesList().slice(0,5);$("mine").hidden=!l.length||playing;$("minelist").replaceChildren(...l.map(g=>{const old=g.opts&&g.ver!==VER,b=btn("Continue",()=>begin(g));b.disabled=!game||busy||old;b.setAttribute("aria-label","Continue "+g.label);const li=el("li"),t=el("span",g.label);t.append(el("small",old?"Made with an older version of this site":"Last played "+new Date(g.at).toLocaleDateString(undefined,{day:"numeric",month:"short"})));li.append(t,b);return li}))}

/* ---- playing ---- */
/* nat is the fast player inside the Windows app (src/native.js). It is null in a browser, where nothing changes. */
const nat=window.BB2Fast?window.BB2Fast({$,el,txt,line:(...a)=>line(...a),LS,b64,un64,running:()=>started,inRoom:()=>net.on,over:()=>{started=false},remember}):null;
const emu=()=>window.EJS_emulator,gm=()=>emu()&&emu().gameManager,heap=()=>nat?nat.ram:emu()&&emu().Module&&emu().Module.HEAPU8,run=on=>{if(nat)return nat.run(on);try{gm().toggleMainLoop(on?1:0)}catch{}};
let now=null,lastFps=null;
/* after about 30 seconds of silence browsers switch to a rough stand-in audio clock, and the game follows it at 65% speed. An inaudible tone prevents that, including when the game is muted. */
const steady=()=>{try{const M=emu().Module,x=M.AL&&M.AL.currentCtx&&M.AL.currentCtx.audioCtx;if(!x)return setTimeout(steady,2000);const o=x.createOscillator(),g=x.createGain();g.gain.value=2e-5;o.frequency.value=30;o.connect(g).connect(x.destination);o.start()}catch{}};
const refit=()=>setTimeout(()=>dispatchEvent(new Event("resize")),60);
const enterPlay=()=>{document.body.classList.add("playing");$("resume").hidden=true;scrollTo(0,0);refit();drive.pad(true)},leavePlay=dead=>{document.body.classList.remove("playing","keys");drive.pad(false);$("resume").hidden=!!dead||!playing;if(dead)playing=false;refit();$("play").scrollIntoView()};
async function begin(g){if(playing||busy||!game)return;
 if(navigator.locks){const got=await new Promise(y=>navigator.locks.request("bb2-"+g.id,{ifAvailable:true},l=>{y(!!l);return l?new Promise(()=>{}):null}).catch(()=>y(true)));if(!got)return fail("This game is already open in another tab. Close that one first, so your save isn't overwritten.","Already open")}
 try{if(navigator.storage.persist&&!(await navigator.storage.persisted()))await navigator.storage.persist()}catch{}
 playing=true;now=g;btns();sayReady();enterPlay();txt("idle",g.opts?"Shuffling":"Starting");
 if(!g.opts)return play(game,g);if(nat&&await nat.has(g.id))return play(null,g);if(!shuffleThen(g.opts,b=>play(b,g)))leavePlay(true)}
function play(blob,g){playing=true;now=g;remember(g);txt("idle","Starting. This can take a few seconds.");const box=el("div");box.id="game";$("screen").append(box);
 const begun=()=>{started=true;$("idle").hidden=true;for(const i of["full","fast","getsave"])$(i).disabled=false;net.video();if(!nat)steady();setInterval(flush,20000);setInterval(watch,2500);if(!nat)setInterval(speed,5000);focusGame();refit()};
 if(nat)return nat.play(blob,g,box).then(begun,e=>{box.remove();fail(nat.why(e),"The game didn't start")});
 let E;Object.defineProperty(window,"EJS_emulator",{configurable:true,get:()=>E,set:v=>{E=v;try{v.on("saveDatabaseLoaded",fs=>placeSave(fs,g))}catch{}}});
 Object.assign(window,{EJS_player:"#game",EJS_core:g.core||"melonds",EJS_gameName:g.id,EJS_gameID:1,EJS_gameUrl:new File([blob],g.id+".nds"),EJS_pathtodata:EJS,EJS_startOnLoaded:true,EJS_threads:!!self.crossOriginIsolated&&!/nothreads/.test(location.search),EJS_color:"#c8371b",EJS_backgroundColor:"#0b1417",EJS_disableDatabases:true,EJS_Buttons:{cacheManager:false,exitEmulation:false,saveSavFiles:false,loadSavFiles:false},
  EJS_defaultOptions:{melonds_touch_mode:"Touch",desmume_pointer_type:"touch",melonds_threaded_renderer:"enabled",lockMouse:"disabled","save-save-interval":"0"},
  EJS_onGameStart:begun});
 const s=el("script");s.src=EJS+"loader.js";s.onerror=()=>{box.remove();s.remove();fail("The game player couldn't be downloaded. Check your connection and try again.")};document.body.append(s)}
const focusGame=()=>{if(nat)return nat.focus();const c=document.querySelector("#game canvas")||$("game");if(c){c.tabIndex=-1;c.focus({preventScroll:true});emu()&&emu().elements&&emu().elements.parent&&emu().elements.parent.focus({preventScroll:true})}};
/* keep arrows and space for the game instead of scrolling the page */
document.addEventListener("keydown",e=>{if(started&&document.body.classList.contains("playing")&&document.activeElement===document.body&&/^(Arrow|Space| )/.test(e.key===" "?"Space":e.key)){e.preventDefault();focusGame()}});
let fA=0,fT=0,slow=0;function speed(){const f=gm().getFrameNum(),t=performance.now();if(fT&&!document.hidden&&!fast&&!trading){const p=Math.round((f-fA)/(t-fT)*1000/59.83*100);lastFps=p;slow=p<85?slow+1:0;txt("rate",p>=95?"Full speed":"Speed "+p+"%");if(slow===4)line("The game is running slowly. Close other tabs, or start this game again with the other player under Settings.")}fA=f;fT=t}
let fast=false;
/* the native player replaces these two */
const drive={fast:v=>gm().toggleFastForward(v?1:0),press:(b,v)=>gm().simulateInput(0,b,v?1:0)};if(nat)Object.assign(drive,{fast:nat.fast,press:nat.press});
const setFast=v=>{if(!started||v===fast)return;fast=v;try{drive.fast(v)}catch{}$("fast").setAttribute("aria-pressed",v);document.querySelector('[data-b="ff"]').classList.toggle("on",v);fT=0};
$("fast").onclick=()=>{setFast(!fast);focusGame()};
const typing=()=>/^(INPUT|SELECT|TEXTAREA|BUTTON)$/.test((document.activeElement||{}).tagName||"")&&document.activeElement.type!=="checkbox";
for(const[k,v]of[["keydown",true],["keyup",false]])addEventListener(k,e=>{if(e.code!=="Space"||!started||typing()||!document.body.classList.contains("playing"))return;e.preventDefault();e.stopPropagation();if(!e.repeat)setFast(v)},true);
/* on-screen controller */
{const P=$("pad"),down=new Map(),dirs=["4","5","6","7"];const set=(b,v)=>{const e=P.querySelector('[data-b="'+b+'"]');e.classList.toggle("on",v);if(b!=="ff"&&started)try{drive.press(+b,v)}catch{}};
 const let_=id=>{const b=down.get(id);if(b!==undefined){down.delete(id);if(b!==null&&![...down.values()].includes(b))set(b,false)}};
 P.addEventListener("pointerdown",e=>{const b=e.target.closest("[data-b]");if(!b)return;e.preventDefault();const k=b.dataset.b;if(k==="ff")return setFast(!fast);try{b.releasePointerCapture(e.pointerId)}catch{}down.set(e.pointerId,k);set(k,true)});
 /* slide between directions without lifting */
 addEventListener("pointermove",e=>{const k=down.get(e.pointerId);if(k===undefined||k!==null&&!dirs.includes(k))return;const t=document.elementFromPoint(e.clientX,e.clientY),n=t&&t.closest&&t.closest("#pad [data-b]"),q=n&&dirs.includes(n.dataset.b)?n.dataset.b:null;if(q===k)return;if(k!==null)set(k,false);down.set(e.pointerId,q);if(q!==null)set(q,true)});
 for(const t of["pointerup","pointercancel"])addEventListener(t,e=>let_(e.pointerId));addEventListener("blur",()=>[...down.keys()].forEach(let_));
 const open=v=>{P.hidden=!v;$("padb").setAttribute("aria-pressed",v);LS.set("bb2pad",v?"1":"")};$("padb").onclick=()=>open(P.hidden);$("padx").onclick=()=>open(false);
 const H=P.querySelector("header");H.addEventListener("pointerdown",e=>{if(e.target.closest("button")||innerWidth<=820)return;const r=P.getBoundingClientRect(),x=e.clientX-r.left,y=e.clientY-r.top;const mv=m=>{P.style.right=P.style.bottom="auto";P.style.left=Math.max(0,Math.min(innerWidth-r.width,m.clientX-x))+"px";P.style.top=Math.max(0,Math.min(innerHeight-r.height,m.clientY-y))+"px"},up=()=>{removeEventListener("pointermove",mv);removeEventListener("pointerup",up)};addEventListener("pointermove",mv);addEventListener("pointerup",up)});
 drive.pad=on=>{if(on&&(LS.get("bb2pad")||matchMedia("(pointer:coarse)").matches))open(true);if(!on)P.hidden=true}}
$("full").onclick=()=>{const c=$("screen");(c.requestFullscreen||c.webkitRequestFullscreen).call(c)};
$("keysb").onclick=()=>$("keysb").setAttribute("aria-expanded",document.body.classList.toggle("keys"));$("exit").onclick=()=>leavePlay(false);$("resume").onclick=enterPlay;

/* ---- saves ---- */
let syncing=false,savedAt=0;
const flush=()=>{if(!started||nat)return;try{gm().saveSaveFiles();if(!syncing&&gm().FS&&gm().FS.syncfs){syncing=true;gm().FS.syncfs(false,e=>{syncing=false;if(!e&&gm().getSaveFile(false)){savedAt=Date.now();txt("saved","Save kept in this browser at "+new Date().toLocaleTimeString([],{hour:"2-digit",minute:"2-digit"}))}})}}catch{syncing=false}};
document.addEventListener("visibilitychange",()=>{if(document.hidden)flush();net.on&&net.tell({t:"away",v:document.hidden});fT=0});addEventListener("pagehide",flush);
/* the emulator shuts itself down on this event even if the player chooses to stay, so it must not see it */
addEventListener("beforeunload",e=>{if(!started)return;flush();e.preventDefault();e.returnValue="";e.stopImmediatePropagation()},true);
$("getsave").onclick=async()=>{flush();const d=nat?await nat.save():gm().getSaveFile();if(!d||!d.length)return line("There's nothing to back up yet. Save inside the game first.");const f={app:"bb2save",v:1,game:nat?{...now,core:"melonds"}:now,path:nat?nat.path(now.id):gm().getSaveFilePath(),date:new Date().toISOString(),save:b64(d)};save(new Blob([JSON.stringify(f)],{type:"application/json"}),"BB2 "+now.label.replace(/[^\w -]/g,"")+" "+f.date.slice(0,10)+".bb2save");line("Backup downloaded. On another computer, add your game and then this file.")};
function placeSave(fs,g){const k="bb2pend:"+g.id,p=LS.json(k,null);if(!p)return;try{const a=p.path.split("/");for(let i=2;i<a.length;i++)try{fs.mkdir(a.slice(0,i).join("/"))}catch{}if(fs.analyzePath(p.path).exists)fs.writeFile(p.path+".old",fs.readFile(p.path));fs.writeFile(p.path,un64(p.save));LS.del(k);line("Your backup was loaded.")}catch{line("Your backup couldn't be loaded. Add the file again.")}}
async function restore(f){const bad=t=>fail(t,"Backup not loaded");if(started)return bad("Reload the page first, then add your backup before you press Continue.");try{if(f.size>3e6)throw 0;const j=JSON.parse(await f.text()),g=j.game;if(j.app!=="bb2save"||!g||!/^bb2[\w-]{1,40}$/.test(g.id)||!/^\/data\/saves\/[\w ./-]{1,90}$/.test(j.path)||j.path.includes("..")||!j.path.includes(g.id)||un64(j.save).length<1000)throw 0;const o=g.opts&&Object.fromEntries(ORDER.filter(k=>g.opts[k]!==undefined).map(k=>[k,typeof g.opts[k]==="boolean"?g.opts[k]:String(g.opts[k]).slice(0,60)]));if(o&&"bb2v"+g.ver+"-"+hash(JSON.stringify(o))!==g.id)throw 0;
  const core=g.core==="desmume2015"?"desmume2015":"melonds";if(!LS.set("bb2pend:"+g.id,JSON.stringify({path:j.path,save:j.save})))return bad("This browser won't store the backup. Private windows can't.");remember({id:g.id,label:String(g.label).slice(0,40),opts:o,ver:g.ver|0,core});$("err").hidden=true;drawGames();$("mine").scrollIntoView({block:"center"});txt("minenote","Backup from "+String(j.date).slice(0,10)+" is ready. Press Continue to play it. It replaces this browser's save for that game.")}catch{bad("That isn't a backup made by this site, or it's damaged.")}}
const ORDER=["seed","wild","start","train","lvl","abil","moves","stats","sim","noleg","fair","excl","tgrp","lvlwho","nog9","nomega",...EXTRA];
$("restore").onchange=e=>{e.target.files[0]&&restore(e.target.files[0]);e.target.value=""};

/* ---- the player's team, read from the running game ---- */
let spots=[],home=0,team=null,looking=null,nextLook=0,misses=0;
const look=()=>looking||(looking=(async()=>{if(nat)await nat.pull();if(!heap())return;try{spots=await RAM.find(heap,()=>new Promise(r=>setTimeout(r,4)))}catch{spots=[]}misses=spots.length?0:misses+1;nextLook=Date.now()+(spots.length?45000:Math.min(60000,12000*misses))})().finally(()=>looking=null));
function current(){const H=heap();if(!H)return null;const g={};for(const o of spots)if(RAM.team(H,o)){const k=RAM.key(H,o);(g[k]=g[k]||[]).push(o)}const k=Object.keys(g);if(!k.length)return null;const sure=k.length===1;let best=k.find(x=>g[x].includes(home));if(!best)best=k.sort((a,b)=>g[b].length-g[a].length)[0];if(sure)home=g[best][0];return{at:g[best],sure,team:RAM.team(H,g[best][0])}}
const brief=t=>t.map(({sp,lv,hp,mx,nick,pid,ck,egg,loc})=>({sp,lv,hp,mx,nick,pid,ck,egg,loc}));
async function watch(){if(!trading&&Date.now()>nextLook)await look();else if(nat&&!trading)await nat.pull();const c=current(),t=c?brief(c.team):null;if(t&&JSON.stringify(t)!==JSON.stringify(team)){team=t;net.tell({t:"team",team});draw();drawSoul()}reap(c)}

/* ---- rooms, through our own server; only the live pictures go straight between players ---- */
const wsURL=()=>SERVER?SERVER.replace(/\/$/,"")+"/ws":/^https?:$/.test(location.protocol)?location.origin.replace(/^http/,"ws")+"/ws":"";
const net={on:false,ws:null,me:"",code:"",key:"",people:new Map(),pcs:new Map(),stream:null,ice:null,tries:0,want:null,
 seat(){try{return JSON.parse(sessionStorage.getItem("bb2seat"))}catch{return null}},
 connect(first){const u=wsURL();if(!u)return this.lobby("Rooms only work on the online version of this page.");this.want=first;clearTimeout(this.timer);let s;try{s=new WebSocket(u)}catch{return this.lobby("Rooms aren't available here.")}this.ws=s;
  s.onopen=()=>{this.tries=0;s.send(JSON.stringify(this.want))};s.onmessage=e=>{let m;try{m=JSON.parse(e.data)}catch{return}this.last=Date.now();try{this.got(m)}catch(x){console.error(x)}};
  s.onclose=()=>{if(this.ws!==s)return;this.ws=null;if(!this.on)return this.lobby("The room server isn't answering. It may be waking up, so try again in a minute.");txt("link","Reconnecting…");this.timer=setTimeout(()=>this.connect({t:"join",room:this.code,id:this.me,key:this.key,name:myName()}),Math.min(10000,500*2**this.tries++)*(0.7+Math.random()*.6))}},
 tell(m){if(this.on&&this.ws&&this.ws.readyState===1)this.ws.send(JSON.stringify(m))},
 lobby(why){$("make").disabled=$("join").disabled=false;$("lobby").hidden=false;$("inroom").hidden=true;txt("roomnote",why);party();if(why)txt("bannernote",why)},
 leave(why){const s=this.ws;this.tell({t:"leave"});this.on=false;this.ws=null;s&&s.close();clearTimeout(this.timer);this.pcs.forEach(p=>p.pc.close());this.pcs.clear();this.people.clear();soul=null;roomGame=null;pending=null;picked="";party();drawSoul();try{sessionStorage.removeItem("bb2seat")}catch{}endDeal();draw();this.lobby(why||"You left the room.")},
 got(m){
  if(m.t==="no"){if(this.on&&!m.gone)return line(m.x);return this.leave(m.x)}if(m.t==="bye")return this.leave(m.x);
  if(m.t==="in"){const again=this.on&&this.me===m.id;Object.assign(this,{on:true,me:m.id,code:m.room,key:m.key,ice:m.ice});try{sessionStorage.setItem("bb2seat",JSON.stringify({room:m.room,id:m.id,key:m.key}))}catch{}$("make").disabled=$("join").disabled=false;$("lobby").hidden=true;$("inroom").hidden=false;sayReady();txt("code",m.room);txt("link","");if(!again)$("log").replaceChildren();{const o=LS.json("bb2soul:"+this.code,null);if(o)this.tell({t:"soul",k:"restore",s:o})}if(team)this.tell({t:"team",team});if(deal)sayDeal({k:"status",id:deal.id});return}
  if(m.t==="roll"){const r=Object.entries(m.r).slice(0,6),keep=new Set;for(const[k,p]of r){keep.add(k);const o=this.people.get(k)||{};if(o.n!==undefined&&o.n!==p.n)this.hang(k);this.people.set(k,{...o,name:String(p.name).slice(0,20),team:okTeam(p.team),here:!!p.here,away:!!p.away,ready:!!p.ready,playing:!!p.playing,lead:!!p.lead,n:p.n})}for(const k of this.people.keys())if(!keep.has(k)){this.people.delete(k);this.hang(k)}this.meet();party();return draw()}
  if(m.t==="chat")return line(String(m.x).slice(0,300),m.from===this.me?"You":String(m.who).slice(0,20));if(m.t==="note")return line(String(m.x).slice(0,160));if(m.t==="soul")return gotSoul(m.s);if(m.t==="pick"){picked=String(m.x);return party()}if(m.t==="go")return gotGame(m.g,m.late);if(m.t==="sig")return this.sig(String(m.from),m.d);if(m.t==="deal")return onDeal(m)},
 media(){if(!this.stream){const c=el("canvas");c.width=128;c.height=192;const x=c.getContext("2d"),d=()=>{x.fillStyle="#173540";x.fillRect(0,0,128,192)};d();this.idle=setInterval(d,1000);this.stream=c.captureStream(2)}return this.stream},
 video(){const c=document.querySelector("#game canvas");if(!c||!c.captureStream)return;clearInterval(this.idle);this.stream=c.captureStream(15);const t=this.stream.getVideoTracks()[0];this.pcs.forEach(p=>{const s=p.pc.getSenders()[0];s&&s.replaceTrack(t).catch(()=>{});this.cap(p.pc)})},
 cap(pc){const s=pc.getSenders()[0];if(!s||!s.getParameters)return;const p=s.getParameters();if(!p.encodings||!p.encodings.length)return;Object.assign(p.encodings[0],{maxBitrate:400000,maxFramerate:15,scaleResolutionDownBy:this.pcs.size>2?1.5:1});s.setParameters(p).catch(()=>{})},
 hang(k){const p=this.pcs.get(k);if(p){this.pcs.delete(k);p.pc.close();const q=this.people.get(k);if(q)q.stream=null}},
 meet(){for(const[k,p]of this.people)if(k!==this.me&&p.here&&!this.pcs.has(k)&&this.me>k)this.dial(k)},
 line(k){const pc=new RTCPeerConnection({iceServers:this.ice||[{urls:["stun:stun.l.google.com:19302","stun:stun.cloudflare.com:3478"]}]}),p={pc,wait:[]};this.pcs.set(k,p);const st=this.media();pc.addTrack(st.getVideoTracks()[0],st);
  pc.onicecandidate=e=>e.candidate&&this.tell({t:"sig",to:k,d:{ice:e.candidate.toJSON()}});pc.ontrack=e=>{const q=this.people.get(k);if(q){q.stream=e.streams[0];draw()}};
  pc.onconnectionstatechange=()=>{if(this.pcs.get(k)!==p)return;if(pc.connectionState==="connected"){p.ok=true;this.cap(pc);draw()}if(pc.connectionState==="failed"){this.hang(k);draw();const n=this.people.get(k);if(n){n.fails=(n.fails||0)+1;if(this.me>k&&n.fails<4)setTimeout(()=>this.meet(),3000*n.fails)}}};return p},
 async dial(k){const p=this.line(k);try{await p.pc.setLocalDescription(await p.pc.createOffer());this.tell({t:"sig",to:k,d:{sdp:p.pc.localDescription.toJSON()}})}catch{this.hang(k)}},
 async sig(k,d){if(!this.people.has(k)||!d)return;let p=this.pcs.get(k);try{if(d.sdp&&d.sdp.type==="offer"){if(this.me>k)return;this.hang(k);p=this.line(k);await p.pc.setRemoteDescription(d.sdp);await p.pc.setLocalDescription(await p.pc.createAnswer());this.tell({t:"sig",to:k,d:{sdp:p.pc.localDescription.toJSON()}})}else if(!p)return;else if(d.sdp&&d.sdp.type==="answer")await p.pc.setRemoteDescription(d.sdp);else if(d.ice){if(p.pc.remoteDescription)await p.pc.addIceCandidate(d.ice);else p.wait.push(d.ice);return}for(const i of p.wait.splice(0))await p.pc.addIceCandidate(i)}catch(e){console.warn("video link",e)}}};
setInterval(()=>{if(net.on&&net.ws){if(Date.now()-net.last>40000)net.ws.close();else net.tell({t:"ping"})}},12000);
const okTeam=t=>Array.isArray(t)?t.slice(0,6).filter(m=>m&&typeof m==="object").map(m=>({sp:m.sp|0,lv:m.lv|0,hp:m.hp|0,mx:m.mx|0,nick:String(m.nick||"").slice(0,11),pid:m.pid>>>0,ck:m.ck|0,egg:!!m.egg,loc:m.loc|0})):null;
const myName=()=>$("me").value.trim().slice(0,16);
const line=(t,who)=>{const l=$("log"),low=l.scrollHeight-l.scrollTop-l.clientHeight<40,p=el("p");if(who)p.append(el("b",who+": "));p.append(t);l.append(p);while(l.children.length>200)l.firstChild.remove();if(low)l.scrollTop=l.scrollHeight};
const label=m=>m.egg?"Egg":"Lv "+m.lv+" "+(names[m.sp]||"No. "+m.sp)+(m.nick&&m.nick.toLowerCase()!==(names[m.sp]||"").toLowerCase()?" ("+m.nick+")":"");
function draw(){const box=$("mates"),keep={};box.querySelectorAll(".mate").forEach(e=>keep[e.dataset.k]=e);let n=0;for(const[k,p]of net.people){if(k===net.me)continue;n++;let e=keep[k];delete keep[k];if(!e){e=el("div",undefined,"mate");e.dataset.k=k;const v=el("video");v.muted=v.autoplay=v.playsInline=true;e.append(v,el("b"),el("ul"),btn("Trade",()=>openTrade(k)));box.append(e)}const v=e.querySelector("video"),b=e.querySelector("button");if(p.stream&&v.srcObject!==p.stream){v.srcObject=p.stream;v.play().catch(()=>{})}v.setAttribute("aria-label",p.name+"'s screen");txtE(e.querySelector("b"),p.name+(p.here?p.away?" (away)":"":" (reconnecting)"));b.setAttribute("aria-label","Trade with "+p.name);b.disabled=!p.here||!p.team||!team;e.querySelector("ul").replaceChildren(...(p.team?p.team.map(m=>{const x=lostPid(p.name.toLowerCase()).has(m.pid);return el("li",label(m)+(x?", lost":m.hp||m.egg?"":", fainted"),x?"must":"")}):[el("li","No team yet")]))}Object.values(keep).forEach(e=>e.remove());$("alone").hidden=n>0;if(tradeWith&&!net.people.has(tradeWith)){$("trade").hidden=true;tradeWith=null}}
const txtE=(e,t)=>{if(e.textContent!==t)e.textContent=t};

/* ---- the lobby: the leader picks a game and starts it for everyone ---- */
let roomGame=null,pending=null,picked="",mode="Adventure";
const MODES=[["Adventure","Random wild Pokémon, starters and trainers.","classic"],["Race","Same start for all. First to become Champion wins.","classic"],["Hard","Tougher trainers and full boss teams.","hard"],["Chaos","Everything random, legendaries included.","chaos"],["Original","Boundless Black 2 with no shuffle.","",{plain:true}],["Custom","Uses the settings further down this page.","custom"]];
$("modes").append(...MODES.map(([n,d])=>{const b=btn(n,()=>{mode=n;if(n==="Race")$("same").checked=true;net.tell({t:"pick",x:n});if(n==="Custom")$("shuffle").scrollIntoView();party()});b.append(el("small",d));b.dataset.m=n;return b}));
const boss=()=>{const p=net.people.get(net.me);return!!p&&p.lead};
const sayReady=()=>net.tell({t:"ready",v:!!game,playing});
function party(){const on=net.on;$("party").classList.toggle("room",on);$("pout").hidden=on;$("pin").hidden=!on;$("lead").hidden=on;
 if(!on){const i=!!invite,g=!!game;txt("ptitle",g?(i?"You're invited to play":"Play with friends"):"First, add your Pokémon Black 2 file");txt("pstep",g?"":(i?"Then you'll join your friend's room. ":"")+"Your file stays on your computer. We patch it for you, and you only do this once.");$("pstep").hidden=g;$("pjoin").hidden=!g;$("joinb").hidden=!i;$("hostb").hidden=$("orcode").hidden=i;$("drop").hidden=g;return}
 const all=[...net.people.values()],lead=all.find(p=>p.lead),mine=boss(),gone=!!roomGame;txt("pname",mine?"Your room, "+net.code:(lead?lead.name+"'s room, ":"Room ")+net.code);
 $("plist").replaceChildren(...all.map(p=>{const li=el("li"),me=net.people.get(net.me)===p;li.append(el("b",p.name+(me?" (you)":"")+(p.lead?", host":"")),el("span",!p.here?"Reconnecting":p.playing?"Playing":p.ready?"Ready":"Adding their game",p.ready?"ok":""));return li}));
 $("pneed").hidden=!!game||busy;$("drop").hidden=!!game;$("plead").hidden=!mine||gone&&playing;$("modes").querySelectorAll("button").forEach(b=>b.setAttribute("aria-pressed",b.dataset.m===mode));$("same").parentElement.hidden=mode==="Original";
 const here=all.filter(p=>p.here),n=here.filter(p=>p.ready).length;$("startall").disabled=!game||playing;txt("startall",gone?"Start a new game for everyone":"Start for everyone");txt("startnote",!game?"Add your own game file first.":n<here.length?n+" of "+here.length+" ready. Anyone still adding their file joins when it's done.":here.length>1?"Everyone's ready.":"Send the invite link to your friends.");
 const w=$("pwait"),who=lead?lead.name:"The host";w.hidden=mine&&!pending||playing;txt("pwait",pending?(game?who+" started "+pending.mode+(pending.soul?" with a soul link":"")+". Your version is ready.":pending.mode+" has started. It opens as soon as you add your file."):picked?who+" is setting up "+picked+". You'll get a Start button here.":who+" is choosing the changes. You'll get a Start button here.");$("pback").hidden=!playing;$("startme").hidden=!pending||!game||playing;document.title=pending&&game&&!playing?"Your game is ready!":"Boundless Black 2 setup"}
$("startall").onclick=()=>{const M=MODES.find(x=>x[0]===mode),x=M[3]||{};if(M[2]!=="custom"){if(M[2])set({...PRE[M[2]]});$("seed").value=rnd(8)}else{seedy();if(nothing(real()))return txt("startnote","Choose at least one thing to shuffle in the settings below.")}$("diff").checked=!$("same").checked;const o=get();net.tell({t:"go",g:{mode,plain:!!x.plain,soul:$("soulck").checked,set:o}})};
/* the room's game: every player's page builds it from the same settings */
function gotGame(g,late){if(!g||typeof g.set!=="object")return;if(roomGame&&roomGame.id===g.id)return;roomGame=g;if(playing){if(!late)line("The host started a new game: "+String(g.mode).slice(0,24)+". Save, then reload this page to join it.");return}pending=g;party();if(!late&&boss())launch()}
function launch(){if(!pending||playing||busy||!game)return;const g=pending;pending=null;let r;if(g.plain)r={id:"bb2-plain",label:"No shuffle",opts:null,ver:0,core:$("core").value};else{set({...DEF,...g.set});r=newGame()}
 const old=gamesList().find(x=>x.id===r.id);begin(old||{...r,label:String(g.mode).slice(0,24)+(g.plain?"":", "+String(g.set.seed).slice(0,12))})}
$("startme").onclick=()=>launch();$("invite2").onclick=e=>copy(location.href.split("#")[0].split("?")[0]+"#room="+net.code,e.currentTarget);twice($("leave2"),"Leave the room?",()=>net.leave());$("pback").onclick=()=>enterPlay();

/* ---- soul link ---- */
let soul=null,tab="chat";const meKey=()=>{const p=net.people.get(net.me);return p?p.name.toLowerCase():""};
const place=k=>places[k]&&places[k]!=="Mystery Zone"?places[k]:"Place "+k;
const sname=m=>m.nick&&m.nick.toLowerCase()!==(names[m.sp]||"").toLowerCase()?m.nick+" ("+(names[m.sp]||"No. "+m.sp)+")":names[m.sp]||"No. "+m.sp;
const lostPid=n=>{const s=new Set();if(soul)for(const k in soul.links){const L=soul.links[k];if(L.dead&&Object.hasOwn(L.mons,n))s.add(L.mons[n].pid)}return s};
function gotSoul(s){const first=!soul&&s;soul=s&&typeof s==="object"&&s.links&&s.names?s:null;if(soul){LS.set("bb2soul:"+net.code,JSON.stringify(soul));LS.set("bb2soul:last",JSON.stringify(soul))}else LS.del("bb2soul:"+net.code);if(first)show("soul");draw();drawSoul()}
/* a linked Pokémon that is lost faints here too, unless that would leave no one able to battle; never during a battle or a trade */
let reaped=0;async function reap(c){if(!soul||!soul.force||!c||!c.sure||trading)return;const lost=lostPid(meKey());if(!lost.size)return;for(let i=0;i<c.team.length;i++){const m=c.team[i];if(!lost.has(m.pid)||!m.hp||m.egg)continue;if(!c.team.some((x,j)=>j!==i&&!x.egg&&x.hp>0)){if(Date.now()-reaped>6e4){reaped=Date.now();line(sname(m)+" is lost to the soul link, but it's your last Pokémon standing. Swap it out when you can.")}continue}const o=c.at[0]+8+220*i,old=heap().slice(o,o+220);if(await write(c,i,old,RAM.faint(old))){line(sname(m)+" fainted, because its soul link is broken. Put it in a box for good.");setTimeout(watch,300)}return}}
function show(t){tab=t;$("tchat").setAttribute("aria-pressed",t==="chat");$("tsoul").setAttribute("aria-pressed",t==="soul");$("log").hidden=$("chat").hidden=t!=="chat";$("soul").hidden=t!=="soul"}
$("tchat").onclick=()=>show("chat");$("tsoul").onclick=()=>{show("soul");drawSoul()};
const askSoul=o=>net.tell({t:"soul",...o});
function drawSoul(){const B=$("soul");if(!net.on||!soul){const old=LS.json("bb2soul:last",null),r=el("div",undefined,"row");r.append(btn("Start a soul link",()=>askSoul({k:"start"}),"go"));if(old&&old.links&&Object.keys(old.links).length)r.append(btn("Carry on our last one",()=>askSoul({k:"restore",s:old})));B.replaceChildren(el("p","The first Pokémon each of you catches in a place are linked. If one faints, its partners faint too, and all of them go in a box for good."),el("p","Get everyone into the room first. Start it before your first catches."),r);return}
 const me=meKey(),ns=Object.keys(soul.names),out=[];if(!soul.names[me])out.push(btn("Join this soul link",()=>askSoul({k:"join"}),"go"));
 const ks=Object.keys(soul.links),live=ks.filter(k=>!soul.links[k].dead).length;out.push(el("p",ks.length?live+" linked, "+(ks.length-live)+" lost.":"No catches yet. Links appear by themselves when a Pokémon joins your team."));
 if(ks.length){const t=el("table"),h=el("tr");h.append(el("th","Place"),...ns.map(n=>el("th",soul.names[n])),el("th",""));const th=el("thead");th.append(h);const tb=el("tbody");for(const k of ks.sort((a,b)=>!!soul.links[a].dead-!!soul.links[b].dead)){const L=soul.links[k],r=el("tr",undefined,L.dead?"dead":"");r.append(el("th",place(k)));for(const n of ns){const c=el("td",L.mons[n]?sname(L.mons[n]):"Not yet");r.append(c)}const a=el("td");if(L.dead){const f=btn("Mend",()=>{});twice(f,"Sure?",()=>askSoul({k:"mend",loc:+k}));a.append(f)}else if(soul.names[me]&&!L.mons[me]){const f=btn("I missed it",()=>{});twice(f,"Sure?",()=>askSoul({k:"miss",loc:+k}));a.append(f)}r.append(a);tb.append(r)}t.append(th,tb);out.push(t)}
 const f=el("label",undefined,"ck"),i=el("input");i.type="checkbox";i.checked=soul.force;i.onchange=()=>askSoul({k:"force",v:i.checked});f.append(i,el("span","Faint linked partners automatically"));const e=btn("End soul link",()=>{});twice(e,"End it for everyone?",()=>askSoul({k:"end"}));const r=el("div",undefined,"row");r.style.marginTop="12px";r.append(f,e);out.push(r);B.replaceChildren(...out)}

/* ---- trading: the server collects both Pokémon, then both games are written, or neither ---- */
let stuck=0,deal=null,trading=false,tradeWith=null;const same=(m,q)=>!!m&&!!q&&Number.isInteger(m.pid)&&m.pid===q.pid&&Number.isInteger(m.ck)&&m.ck===q.ck;
const sayDeal=o=>net.tell({t:"deal",...o});
function endDeal(){$("offer").hidden=$("trade").hidden=true;tradeWith=null;clearTimeout(stuck);deal=null;document.title="Boundless Black 2 setup";if(trading){trading=false;run(true);fT=0}}
function usable(slot,got){return team&&team.some((m,i)=>i===slot?(!got.egg&&got.hp>0):(!m.egg&&m.hp>0))}
async function openTrade(k){const p=net.people.get(k),T=$("trade");if(!p||!p.team||!team||deal)return line(deal?"Finish the trade you're in first.":"You both need a game running with at least one Pokémon.");tradeWith=k;
 const mine=team.slice(),theirs=p.team.slice(),pick=(id,t,l)=>{const s=el("select");s.id=id;t.forEach((m,i)=>{const o=el("option",label(m));o.value=i;s.append(o)});const w=el("label",l);w.append(s);return w},r=el("div",undefined,"row");
 const close=()=>{T.hidden=true;tradeWith=null;const c=[...document.querySelectorAll(".mate")].find(e=>e.dataset.k===k);c&&c.querySelector("button").focus()};
 r.append(btn("Offer trade",()=>{const a=+$("ta").value,b=+$("tb").value;if(!usable(a,theirs[b]))return line("That would leave you with no Pokémon able to battle.");sayDeal({k:"offer",to:k,give:{slot:a,pid:mine[a].pid,ck:mine[a].ck},get:{slot:b,pid:theirs[b].pid,ck:theirs[b].ck}});T.hidden=true;tradeWith=null},"go"),btn("Cancel",close));
 T.replaceChildren(el("h3","Trade with "+p.name),el("p","Save first, and don't trade during a battle."),pick("ta",mine,"You give"),pick("tb",theirs,"You get"),r);T.setAttribute("aria-label","Trade with "+p.name);T.hidden=false;T.onkeydown=e=>{e.stopPropagation();if(e.key==="Escape")close()};$("ta").focus()}
async function onDeal(m){const O=$("offer");
 if(m.k==="ask"){deal={id:m.id,state:"asked"};const g=okTeam([m.get])[0],v=okTeam([m.give])[0];O.replaceChildren(el("h3",String(m.with).slice(0,20)+" wants to trade"),el("p","You give "+label(v)+"."),el("p","You get "+label(g)+"."),el("p","The offer lasts 60 seconds. Save first, and don't accept during a battle.","dim"));const r=el("div",undefined,"row");r.append(btn("Accept",()=>{if(!deal||deal.id!==m.id)return;const s=team?team.findIndex(x=>same(x,v)):-1;if(s<0||!usable(s,g)){sayDeal({k:"cancel",id:m.id,why:"their team changed or they'd have no Pokémon able to battle"});return}deal.state="accepted";O.hidden=true;sayDeal({k:"accept",id:m.id})},"go"),btn("Decline",()=>sayDeal({k:"cancel",id:m.id})));O.append(r);O.hidden=false;document.title="Trade offer!";return}
 if(m.k==="wait"){deal={id:m.id,state:"offered"};const r=el("div",undefined,"row");r.append(btn("Cancel offer",()=>sayDeal({k:"cancel",id:m.id})));O.replaceChildren(el("h3","Waiting for "+String(m.with).slice(0,20)),el("p","You offered "+label(okTeam([m.give])[0])+" for "+label(okTeam([m.get])[0])+"."),r);O.hidden=false;return}
 if(m.k==="no"){if(m.id===null||(deal&&deal.id===m.id)){line("No trade. "+String(m.why).slice(0,200));if(m.id!==null)endDeal()}return}
 if(!deal||deal.id!==m.id)return m.k==="commit"&&sayDeal({k:"broken",id:m.id});
 if(m.k==="ready"){if(deal.state!=="offered"&&deal.state!=="accepted")return;const D=deal;D.state="ready";O.hidden=true;trading=true;run(false);clearTimeout(stuck);stuck=setTimeout(()=>{if(deal===D){line(D.state==="wrote"?"The connection dropped before the trade was confirmed. Your new Pokémon is in place, but check with your friend before you save.":"The trade was cancelled because the connection dropped.");endDeal()}},90000);line("Trading. Your game is paused for a moment.");await look();if(nat)await nat.pull();if(deal!==D)return;const c=current(),s=m.slot,no=why=>sayDeal({k:"cancel",id:m.id,why});
  if(!heap())return no("the game didn't answer");  if(!c||!c.sure)return no("the game is in a battle");if(!Number.isInteger(s)||s<0||s>=c.team.length||!same(c.team[s],m.mon))return no("the Pokémon changed");const H=heap(),o=c.at[0]+8+220*s;D.slot=s;D.old=H.slice(o,o+220);D.want=okTeam([m.get])[0];return sayDeal({k:"bytes",id:m.id,data:b64(D.old)})}
 if(m.k==="commit"){if(deal.state==="writing")return;if(deal.state==="wrote")return sayDeal({k:"applied",id:m.id});if(deal.state!=="ready"||!deal.old)return sayDeal({k:"broken",id:m.id});let d,g;try{d=un64(m.data);g=d.length===220&&RAM.read(d,0)}catch{}
  if(nat){const D=deal;D.state="writing";const ok=await(D.job=(async()=>{await nat.pull();const c=current();if(!g||!same(g,D.want)||!c||!c.sure||!await write(c,D.slot,D.old,d))return false;D.state="wrote";D.fresh=d;D.got=g;return true})());if(deal!==D)return;if(!ok){D.state="ready";D.old=null}return sayDeal({k:ok?"applied":"broken",id:m.id})}
  const c=current();if(!g||!same(g,deal.want)||!c||!c.sure||!write(c,deal.slot,deal.old,d))return sayDeal({k:"broken",id:m.id});deal.state="wrote";deal.fresh=d;deal.got=g;return sayDeal({k:"applied",id:m.id})}
 if(m.k==="undo"){const D=deal;if(nat){await D.job;await nat.pull()}const c=current();if(D.state==="wrote"&&c)await write(c,D.slot,D.fresh,D.old);line(String(m.why).slice(0,200));endDeal();watch();return}
 if(m.k==="done"){line("Trade complete. You got "+label(deal.got)+". Save your game now.");endDeal();watch()}}
/* swap one record, only where the expected one still is */
function write(c,slot,from,to){if(nat)return nat.write(c.at,slot,from,to);const H=heap(),n=H.length;const at=c.at.map(a=>a+8+220*slot).filter(o=>Number.isInteger(o)&&o>0&&o+220<=n&&from.every((x,i)=>H[o+i]===x));if(!at.length||at.length!==c.at.length)return false;for(const o of at)H.set(to,o);return true}

/* ---- room controls ---- */
const named=()=>{const n=myName();if(!n){txt("roomnote","Type your name first.");txt("bannernote","Type your name first.");(document.body.classList.contains("playing")?$("me"):$("me2")).focus();return""}LS.set("bb2name",n);return n};
const go=m=>{if(net.on)return;const name=named();if(!name)return;$("make").disabled=$("join").disabled=true;txt("roomnote","Connecting…");txt("bannernote","Connecting. The server can take up to a minute to wake up.");net.connect({...m,name})};
$("make").onclick=()=>go({t:"make"});$("join").onclick=()=>{const c=$("room").value.trim().toUpperCase();if(c.length!==8)return txt("roomnote","Type the 8-character code your friend sent.");go({t:"join",room:c})};
twice($("leave"),"Leave the room?",()=>net.leave());$("invite").onclick=e=>copy(location.href.split("#")[0].split("?")[0]+"#room="+net.code,e.currentTarget);
$("chat").onsubmit=e=>{e.preventDefault();const x=$("msg").value.trim();if(x)net.tell({t:"chat",x});$("msg").value=""};
for(const i of["msg","me","me2","room","seed","code2"])for(const k of["keydown","keyup","keypress"])$(i).addEventListener(k,e=>e.stopPropagation());
$("me2").oninput=()=>$("me").value=$("me2").value;$("me").oninput=()=>$("me2").value=$("me").value;$("joinb").onclick=()=>go({t:"join",room:invite});$("hostb").onclick=()=>go({t:"make"});$("joinc").onclick=()=>{const c=$("code2").value.trim().toUpperCase();if(c.length!==8)return txt("bannernote","Type the 8-character code your friend sent.");go({t:"join",room:c})};$("me2").addEventListener("keydown",e=>{if(e.key==="Enter")(invite?$("joinb"):$("hostb")).click()});

/* ---- start up ---- */
function loadLink(){const q=new URLSearchParams(location.hash.slice(1));if(!q.has("seed")&&!q.has("room")||playing)return false;if(q.has("seed"))set(Object.fromEntries(q));const c=(q.get("room")||"").toUpperCase().replace(/[^A-Z0-9]/g,"").slice(0,8);if(c&&!net.on){invite=c;$("room").value=c;party()}if(q.has("seed"))txt("hint","Your friend's shuffle is loaded.");return q.has("seed")}
$("seed").value=rnd(8);set(PRE.classic);$("me").value=$("me2").value=LS.get("bb2name")||"";$("core").value=LS.get("bb2core2")||"desmume2015";$("core").onchange=()=>LS.set("bb2core2",$("core").value);
if(!loadLink()){const o=LS.json("bb2opts",null);o&&set(o)}addEventListener("hashchange",loadLink);
if(matchMedia("(pointer:coarse) and (max-width:820px)").matches)$("phone").hidden=false;$("phonelink").onclick=e=>copy(location.href,e.currentTarget);
party();btns();store.get().then(f=>{if(f&&!game&&!busy){ready(f,"It was still in this browser from last time.",false);txt("hello",myName()?"Welcome back, "+myName():"Welcome back")}});
{const s=net.seat();if(s&&s.room&&s.key&&wsURL()){Object.assign(net,{on:true,code:s.room,me:s.id,key:s.key});net.connect({t:"join",room:s.room,id:s.id,key:s.key,name:myName()||"Player"})}}
/* app install */
let ask=null;if(nat)nat.ready();const standalone=matchMedia("(display-mode: standalone)").matches||/ BoundlessApp\//.test(navigator.userAgent);$("app").hidden=standalone;if(EXE){$("exe").href=EXE;$("exebox").hidden=false}addEventListener("beforeinstallprompt",e=>{e.preventDefault();ask=e;$("install").hidden=false;$("howto").hidden=true});$("install").onclick=async()=>{if(!ask)return;ask.prompt();await ask.userChoice;ask=null;$("install").hidden=true};addEventListener("appinstalled",()=>{$("app").hidden=true});
if("serviceWorker"in navigator&&isSecureContext&&/^https?:$/.test(location.protocol))navigator.serviceWorker.register("sw.js").catch(()=>{});
window.BB2={drive,setFast,reap:()=>reap(current()),soul:()=>soul,real,idNow:()=>newGame().id,net,watch,current,look,ready,play,begin,state:()=>({team,deal:deal&&deal.state,trading,playing,started,rate:lastFps,nat:!!nat})};
}
</script>
