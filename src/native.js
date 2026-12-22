/* The fast player: melonDS, run by our Windows app (desktop/native). This file only does something inside that app, where window.BB2Native exists.
   main.js calls BB2Fast(hooks) once and gets back the few things it would otherwise ask EmulatorJS for. */
if(window.BB2Native&&localStorage.getItem("bb2fast")==="1"&&sessionStorage.getItem("bb2browser")!=="1")window.BB2Fast=({$,el,txt,line,LS,b64,un64,running,inRoom,over,remember})=>{
const A=window.BB2Native,ROM=536870912,STEP=8<<20,DIR="/data/saves/";
let job=Promise.resolve(),box=null,pic=null,cap=null,film=null,last="",simple=false,wantFast=false;
const N={ram:null,
 /* copies made before the crash fix are built again; the save is kept */
 has:async id=>!!LS.get("bb2rom2:"+id)&&A.hasRom(id).catch(()=>false),
 /* the shuffled game goes to a file on this computer in pieces; the last few games are kept so Continue is quick */
 async put(id,blob){if(!blob||blob.size!==ROM)throw new Error("size");await A.romBegin(id,ROM);for(let o=0;o<ROM;o+=STEP){await A.romChunk(id,o,new Uint8Array(await blob.slice(o,o+STEP).arrayBuffer()));txt("idle","Getting the game ready "+Math.round((o+STEP)/ROM*100)+"%")}await A.romEnd(id);LS.set("bb2rom2:"+id,"1")},
 async play(blob,g,b){box=b;pic=el("canvas");pic.width=256;pic.height=384;pic.style.cssText="width:100%;height:100%;object-fit:contain;display:block";box.append(pic);paint();
  if(blob)await N.put(g.id,blob);await saves(g);txt("idle","Starting the game");fit();await A.start(g.id,4);setInterval(fit,200);setInterval(share,1000)},
 run(on){job=job.catch(()=>{}).then(()=>A.pause(!on));job.catch(()=>{});return job},
 /* a fresh copy of the console's memory, taken after any pause has really happened */
 async pull(){try{await job;N.ram=new Uint8Array(await A.ram())}catch{N.ram=null}},
 write:(at,slot,from,to)=>A.swap(at.map(a=>a+8+220*slot),from,to).catch(()=>false),
 fast(on){wantFast=on;A.turbo(on).catch(()=>{})},press(i,down){A.button(i,!!down).catch(()=>{})},focus(){A.focus().catch(()=>{})},
async peek(){const s=await A.getSave(now()).catch(()=>null);return s&&s.bytes},
 path:id=>DIR+id+".sav",
 async save(){line("Getting your save…");const s=await A.getSave(now()).catch(()=>null);return s&&s.bytes},
 why(e){const c=/(\w+)$/.exec(String(e&&e.message)),t={space:"There isn't enough free space on this computer. The game needs about 1 GB.",blocked:"Windows or your antivirus stopped the game player from starting. Allow melonDS in Boundless Black 2, then try again.",damaged:"Part of the app is missing or damaged. Install the app again."}[c&&c[1]]||"The game player didn't start. Try once more.";box=null;slowWay();return t},
 ready(){const c=$("core");if(c){const l=c.closest("label");if(l)l.hidden=true}
  const k=document.querySelector(".keysbox p");if(k)k.textContent="Arrows move. Z is A, X is B, A is X, S is Y. Q and E are L and R. Enter is Start, V is Select. Hold Space for turbo. Click the bottom screen to touch it. Game controllers work too.";
  const k2=document.querySelectorAll(".keysbox p")[1];if(k2)k2.textContent="Click the game to give it the keyboard back after chatting. Press Esc to leave full screen. Save inside the game as normal.";
  const s=el("style",".playing.keys .keysbox{left:auto;right:auto;width:min(520px,90vw);bottom:62px}");document.head.append(s);
  const n=sessionStorage.getItem("bb2note");if(n){sessionStorage.removeItem("bb2note");line(n)}}};
let id="";const now=()=>id;
/* if the fast player can't run on this computer, the browser player is still there. The newest save goes with the game. */
function slowWay(){if($("slowway"))return;const b=el("button","Use the browser player instead");b.type="button";b.id="slowway";b.style.marginTop="14px";b.onclick=async()=>{b.disabled=true;try{const s=await A.getSave(id);if(s){LS.set("bb2pend:"+id,JSON.stringify({path:N.path(id),save:b64(s.bytes)}));if(game)remember({...game,core:"melonds"})}}catch{}sessionStorage.setItem("bb2browser","1");over();location.reload()};$("err").after(b)}
let game=null;
/* brings over a save made in the browser player, or a backup the player just added. Whatever it replaces is kept. */
async function saves(g){id=g.id;game=g;const pend=LS.json("bb2pend:"+id,null);
 if(pend){try{await A.putSave(id,un64(pend.save));LS.del("bb2pend:"+id);line("Your backup was loaded.");return}catch{line("Your backup couldn't be loaded. Add the file again.")}}
 try{const o=await old(id);if(o&&o.at>await A.saveTime(id)){await A.putSave(id,o.bytes);line("Your save from the browser player was brought over.")}}catch{line("Your save from the browser player couldn't be brought over. It's still there.")}}
/* EmulatorJS keeps its save folder in a database named after the folder */
const old=id=>new Promise(async done=>{try{if(indexedDB.databases&&!(await indexedDB.databases()).some(d=>d.name==="/data/saves"))return done(null);const q=indexedDB.open("/data/saves");q.onerror=()=>done(null);q.onsuccess=()=>{const d=q.result;if(!d.objectStoreNames.contains("FILE_DATA")){d.close();return done(null)}let best=null;const c=d.transaction("FILE_DATA").objectStore("FILE_DATA").openCursor();c.onerror=()=>{d.close();done(null)};c.onsuccess=()=>{const x=c.result;if(!x){d.close();return done(best)}const f=String(x.key).split("/").pop(),v=x.value;if((f===id+".sav"||f===id+".dsv"||f===id+".srm")&&v&&v.contents&&v.contents.length>=1000){const at=+new Date(v.timestamp);if(!best||at>best.at)best={at,bytes:new Uint8Array(v.contents)}}x.continue()}}}catch{done(null)}});
/* where the game window sits: exactly over the game area, but never over a trade box or the key list */
function fit(){if(!box)return;let r=null;if(running()||!$("idle").hidden){if(document.body.classList.contains("playing")||document.fullscreenElement){const b=$("screen").getBoundingClientRect();let{left:x,top:y,right:X,bottom:Y}=b;for(const q of[$("trade"),$("offer"),document.querySelector(".keysbox"),$("pad")]){if(!q||q.hidden||document.fullscreenElement)continue;const o=q.getBoundingClientRect();if(!o.width||!o.height||o.left>=X||o.right<=x||o.top>=Y||o.bottom<=y)continue;if(o.top-y>120)Y=o.top;else y=Math.min(Y,o.bottom)}const k=devicePixelRatio;if(X-x>40&&Y-y>60)r={x:Math.round(x*k),y:Math.round(y*k),w:Math.round((X-x)*k),h:Math.round((Y-y)*k)}}}
 const s=JSON.stringify(r);if(s!==last){last=s;A.place(r).catch(()=>{last=""})}}
addEventListener("resize",()=>requestAnimationFrame(fit));document.addEventListener("scroll",fit,true);document.addEventListener("fullscreenchange",()=>setTimeout(()=>{fit();N.focus()},80));
/* friends see a small copy of the game window, drawn here so it costs the same as before */
function paint(){const x=pic.getContext("2d");x.imageSmoothingQuality="high";if(film&&film.videoWidth){const w=film.videoWidth,h=film.videoHeight,c=Math.min(w,h*2/3),d=Math.min(h,w*1.5);x.drawImage(film,(w-c)/2,(h-d)/2,c,d,0,0,256,384)}else{x.fillStyle="#0b1417";x.fillRect(0,0,256,384)}}
function share(){if(!running())return;const live=cap&&cap.getVideoTracks()[0].readyState==="live";if(inRoom()&&!live)A.share(missed>0).catch(()=>{});else if(!inRoom()&&live){cap.getTracks().forEach(t=>t.stop());cap=null}}
let asking=false,beat=0,missed=0;window.BB2share=async()=>{if(asking||!inRoom())return;asking=true;try{cap=await navigator.mediaDevices.getDisplayMedia({video:{frameRate:{max:20},width:{max:768},height:{max:1152}},audio:false});film=el("video");film.muted=true;film.srcObject=cap;await film.play();clearInterval(beat);beat=setInterval(paint,66)}catch(e){missed++;console.warn("live picture",e)}finally{setTimeout(()=>{asking=false},4000)}};
A.on(m=>{if(m.t==="escape"&&document.fullscreenElement)document.exitFullscreen().catch(()=>{});
 if(m.t==="speed"&&running()){N.fps=m.fps;const t=m.paused?"Paused":m.fps>66?"Turbo, "+(m.fps/60).toFixed(1)+" times speed":m.fps>=57?"Full speed":"Speed "+Math.round(m.fps/.6)+"%";txt("rate",t);N.kind=m.renderer;if(m.turbo!==wantFast&&!m.paused)A.turbo(wantFast).catch(()=>{})}
 if(m.t==="simple"&&!simple){simple=true;line("This computer's graphics are slow with the sharper picture. Next time the game starts, it will use the simpler one.")}
 if(m.t==="exit"&&running()&&!m.asked){sessionStorage.setItem("bb2note","The game closed. Your save was kept. Press Continue to carry on.");over();location.reload()}});
return N};
