"use strict";
/* Worker: zip reading, xdelta patching, checks and the randomiser. Works on Blobs so the 512 MB game is never held whole. */
const BASE_CRC=0xD4427FD1, OUT_SHA="de9de7d5d0bb6acd1e6fd7275b88ee84957cb1e9b2f87acb7f5b4c5813864949";
const CH=1<<23,SIZE=536870912,MARK="BB2 SHUFFLED GAME";
/* an error whose text is written for the player; anything else gets a general message */
class Say extends Error{}
const CT=(()=>{const t=[];for(let k=0;k<8;k++)t.push(new Uint32Array(256));for(let i=0;i<256;i++){let c=i;for(let j=0;j<8;j++)c=c&1?c>>>1^0xEDB88320:c>>>1;t[0][i]=c}for(let i=0;i<256;i++)for(let k=1;k<8;k++)t[k][i]=t[k-1][i]>>>8^t[0][t[k-1][i]&255];return t})();
function crcUp(c,b){const[a0,a1,a2,a3,a4,a5,a6,a7]=CT;let i=0,n=b.length-7;for(;i<n;i+=8){c^=b[i]|b[i+1]<<8|b[i+2]<<16|b[i+3]<<24;c=a7[c&255]^a6[c>>>8&255]^a5[c>>>16&255]^a4[c>>>24]^a3[b[i+4]]^a2[b[i+5]]^a1[b[i+6]]^a0[b[i+7]]}for(;i<b.length;i++)c=c>>>8^a0[(c^b[i])&255];return c}
async function crcBlob(f,pr){let c=-1;for(let o=0;o<f.size;o+=CH){c=crcUp(c,new Uint8Array(await f.slice(o,o+CH).arrayBuffer()));pr&&pr(o/f.size)}return~c>>>0}
class Sha{constructor(){const p=[];for(let n=2;p.length<64;n++)if(p.every(q=>n%q))p.push(n);const fr=x=>(x-Math.floor(x))*2**32>>>0;this.K=new Uint32Array(p.map(x=>fr(Math.cbrt(x))));this.H=new Uint32Array(p.slice(0,8).map(x=>fr(Math.sqrt(x))));this.W=new Int32Array(64);this.n=0;this.t=new Uint8Array(0)}
 up(b){if(this.t.length){const j=new Uint8Array(this.t.length+b.length);j.set(this.t);j.set(b,this.t.length);b=j}else b=b;this.n+=b.length-this.t.length;const e=b.length&~63;this.blk(b,e);this.t=b.slice(e)}
 blk(b,e){const W=this.W,K=this.K,H=this.H;for(let o=0;o<e;o+=64){for(let i=0;i<16;i++)W[i]=b[o+i*4]<<24|b[o+i*4+1]<<16|b[o+i*4+2]<<8|b[o+i*4+3];for(let i=16;i<64;i++){const x=W[i-15],y=W[i-2];W[i]=W[i-16]+W[i-7]+((x>>>7|x<<25)^(x>>>18|x<<14)^x>>>3)+((y>>>17|y<<15)^(y>>>19|y<<13)^y>>>10)|0}
  let a=H[0]|0,B=H[1]|0,c=H[2]|0,d=H[3]|0,E=H[4]|0,f=H[5]|0,g=H[6]|0,h=H[7]|0;for(let i=0;i<64;i++){const t=h+((E>>>6|E<<26)^(E>>>11|E<<21)^(E>>>25|E<<7))+(E&f^~E&g)+K[i]+W[i]|0,u=((a>>>2|a<<30)^(a>>>13|a<<19)^(a>>>22|a<<10))+(a&B^a&c^B&c)|0;h=g;g=f;f=E;E=d+t|0;d=c;c=B;B=a;a=t+u|0}
  H[0]+=a;H[1]+=B;H[2]+=c;H[3]+=d;H[4]+=E;H[5]+=f;H[6]+=g;H[7]+=h}}
 hex(){const n=this.n,l=this.t.length,p=new Uint8Array(l<56?64:128);p.set(this.t);p[l]=128;const v=new DataView(p.buffer);v.setUint32(p.length-8,Math.floor(n/2**29));v.setUint32(p.length-4,n*8>>>0);this.blk(p,p.length);return[...this.H].map(x=>x.toString(16).padStart(8,"0")).join("")}}
async function shaBlob(f,pr){const s=new Sha();for(let o=0;o<f.size;o+=CH){s.up(await buf(f,o,o+CH));pr&&pr(o/f.size)}return s.hex()}
function adler(b){let x=1,y=0;for(let i=0;i<b.length;){const e=Math.min(b.length,i+5552);for(;i<e;i++){x+=b[i];y+=x}x%=65521;y%=65521}return(y*65536+x)>>>0}
const buf=async(f,a,b)=>new Uint8Array(await f.slice(a,b).arrayBuffer());

async function unzip(f,pr){
 const t=await buf(f,Math.max(0,f.size-66000),f.size),v=new DataView(t.buffer);let e=t.length-22;while(e>=0&&v.getUint32(e,true)!==0x06054b50)e--;if(e<0)throw new Say("That zip file looks damaged. Try unzipping it yourself and adding the .nds file.");
 const cs=v.getUint32(e+12,true),co=v.getUint32(e+16,true),c=await buf(f,co,co+cs),d=new DataView(c.buffer);let o=0,best=null;
 while(o+46<=c.length&&d.getUint32(o,true)===0x02014b50){const nl=d.getUint16(o+28,true),x={m:d.getUint16(o+10,true),cz:d.getUint32(o+20,true),sz:d.getUint32(o+24,true),at:d.getUint32(o+42,true),fl:d.getUint16(o+8,true),name:new TextDecoder().decode(c.subarray(o+46,o+46+nl))};if(/\.nds$/i.test(x.name)&&(!best||x.sz>best.sz))best=x;o+=46+nl+d.getUint16(o+30,true)+d.getUint16(o+32,true)}
 if(!best)throw new Say("There's no .nds game inside that zip file.");
 if(best.fl&1)throw new Say("That zip file has a password. Unzip it yourself and add the .nds file.");
 const lh=new DataView((await buf(f,best.at,best.at+30)).buffer),s=best.at+30+lh.getUint16(26,true)+lh.getUint16(28,true),raw=f.slice(s,s+best.cz);
 if(best.m===0)return raw;if(best.m!==8)throw new Say("That zip uses an unusual format. Unzip it yourself and add the .nds file.");
 const r=raw.stream().pipeThrough(new DecompressionStream("deflate-raw")).getReader(),out=[];let q=[],n=0,tot=0;
 for(;;){const{done,value}=await r.read();if(done)break;q.push(value);n+=value.length;tot+=value.length;if(n>CH){out.push(new Blob(q));q=[];n=0;pr&&pr(tot/best.sz)}}
 out.push(new Blob(q));return new Blob(out)}

const IT=(()=>{const T=[];T.push([2,0,0,0,0,0]);for(let s=0;s<18;s++)T.push([1,s,0,0,0,0]);for(let m=0;m<9;m++){T.push([3,0,m,0,0,0]);for(let s=4;s<19;s++)T.push([3,s,m,0,0,0])}for(let m=0;m<6;m++)for(let a=1;a<5;a++)for(let s=4;s<7;s++)T.push([1,a,0,3,s,m]);for(let m=6;m<9;m++)for(let a=1;a<5;a++)T.push([1,a,0,3,4,m]);for(let m=0;m<9;m++)T.push([3,4,m,1,1,0]);return T})();
const WRONG="This patch doesn't match Boundless Black 2 v1.1.0. Download the official patch again.";
async function xdelta(src,patch,pr){
 const P=new Uint8Array(await patch.arrayBuffer());let p=4;if(P[0]!==0xd6||P[1]!==0xc3||P[2]!==0xc4)throw new Say("That isn't an xdelta patch file.");
 const vi=()=>{let v=0,b;do{b=P[p++];if(b===undefined)throw new Say("The patch file is incomplete. Download it again.");v=v*128+(b&127)}while(b&128);return v};
 const h=P[p++];if(h&3)throw new Say("This patch uses a format this page can't read.");if(h&4){const n=vi();p+=n}
 const out=[],sha=new Sha();let key="",S=null;
 while(p<P.length){const w=P[p++];let sl=0,so=0;if(w&2)throw new Say("This patch uses a format this page can't read.");if(w&1){sl=vi();so=vi()}
  vi();const tl=vi();if(P[p++])throw new Say("This patch uses a format this page can't read.");const dl=vi(),il=vi(),al=vi();if(tl>1<<26)throw new Say("This patch uses a format this page can't read.");if(so+sl>src.size)throw new Say(WRONG);
  let sum=-1;if(w&4){sum=(P[p]<<24|P[p+1]<<16|P[p+2]<<8|P[p+3])>>>0;p+=4}
  let d=p,i=d+dl,a=i+il;const ie=a,end=a+al;if(end>P.length)throw new Say("The patch file is incomplete. Download it again.");
  if(sl&&key!==so+":"+sl){S=await buf(src,so,so+sl);key=so+":"+sl}
  const t=new Uint8Array(tl),near=[0,0,0,0],same=new Float64Array(768);let n=0,nx=0,q;const rd=()=>{let v=0,b;do{b=P[q++];v=v*128+(b&127)}while(b&128);return v};
  while(i<ie){const T=IT[P[i++]];for(let j=0;j<6;j+=3){const k=T[j];if(!k)continue;let z=T[j+1];if(!z){q=i;z=rd();i=q}if(n+z>tl)throw new Say("The patch file is damaged. Download it again.");
   if(k===1){t.set(P.subarray(d,d+z),n);d+=z;n+=z}else if(k===2){t.fill(P[d++],n,n+z);n+=z}
   else{const m=T[j+2];let A;if(m<6){q=a;A=rd();a=q;if(m===1)A=sl+n-A;else if(m)A+=near[m-2]}else A=same[(m-6)*256+P[a++]];
    near[nx]=A;nx=nx+1&3;same[A%768]=A;
    if(A<sl){const g=Math.min(z,sl-A);t.set(S.subarray(A,A+g),n);n+=g;A+=g;z-=g}
    if(z){let s=A-sl;if(s+z<=n){t.copyWithin(n,s,s+z);n+=z}else while(z--)t[n++]=t[s++]}}}}
  if(sum>=0&&adler(t)!==sum)throw new Say(WRONG);
  sha.up(t);out.push(new Blob([t]));p=end;pr(p/P.length)}
 return{blob:new Blob(out),sha:sha.hex()}}

/* ---- game file access ---- */
const LEG=new Set("144-146 150 151 243-245 249-251 377-386 480-494 638-649 959-962 965-972 974 1000-1004 1006-1008 1012-1018 1021 1029 1030 1032 1037-1048 1051-1066 1069-1085".split(" ").flatMap(r=>{const[a,b=a]=r.split("-").map(Number);return Array.from({length:b-a+1},(_,i)=>a+i)}));
/* abilities that make a species what it is, or hold a strong one back: a species with nothing else keeps them */
const BOUND=new Set([25,54,59,112,121,122,129,161,176,197,208,209,210,211,213,225,241,248,258,278,304]);
/* one-hit and fixed-damage moves, unfair at low levels */
const FIXED=new Set([12,32,49,82,90,329]);
/* damaging moves that can't be relied on as a Pokémon's only attack */
const FUSSY=new Set(["Snore","Fake Out","Sucker Punch","Thunderclap","Dream Eater","Focus Punch","Last Resort","Spit Up","Belch","First Impression","FirstImpression","Upper Hand","Selfdestruct","Self-Destruct","Explosion","Misty Explosion"]);
/* Mega Stones and other items that only work for certain species */
const ONLY=new Set([112,116,117,118,119,135,136,225,226,227,236,256,257,258,259,274,534,535,742,886,...Array.from({length:92},(_,i)=>639+i),...Array.from({length:17},(_,i)=>781+i),...Array.from({length:31},(_,i)=>850+i)]);
/* abilities tied to one form, or that break or stall battles */
const NOABIL=new Set([23,25,54,59,71,100,112,121,122,129,149,150,161,176,197,208,209,210,211,213,225,241,248,256,258,266,267,278,279,303,304,305,306]);
class Rom{
 static async open(f){const r=new Rom();r.f=f;const h=await buf(f,0,0x200);if(h.length<0x200)throw new Say("That file is too small to be a game.");r.h=h;const v=new DataView(h.buffer);r.code=String.fromCharCode(...h.subarray(12,16));
  const fn=v.getUint32(0x40,true),fs=v.getUint32(0x44,true);r.fatAt=v.getUint32(0x48,true);const fz=v.getUint32(0x4c,true);if(!fs||fs>1<<20||!fz||fz>1<<20)throw new Say("That doesn't look like a Nintendo DS game.");
  const F=await buf(f,fn,fn+fs);r.fat=await buf(f,r.fatAt,r.fatAt+fz);const V=new DataView(F.buffer);r.ids={};
  const been=new Set();const walk=(d,p,n=0)=>{if(n>64||been.has(d))throw new Say("That doesn't look like a Nintendo DS game.");been.add(d);const o=(d&0xfff)*8;let s=V.getUint32(o,true),i=V.getUint16(o+4,true);while(F[s]){const l=F[s]&127,nm=String.fromCharCode(...F.subarray(s+1,s+1+l));if(F[s]&128){walk(V.getUint16(s+1+l,true),p+nm+"/",n+1);s+=3+l}else{r.ids[p+nm]=i++;s+=1+l}}};walk(0xf000,"");return r}
 rng(p){const v=new DataView(this.fat.buffer),i=this.ids[p];if(i===undefined)throw new Say("This game file is missing data the shuffle needs.");return[v.getUint32(i*8,true),v.getUint32(i*8+4,true)]}
 async narc(p){const[a,b]=this.rng(p);return new Narc(await buf(this.f,a,b),a,p)}}
class Narc{constructor(d,at,p){this.d=d;this.at=at;this.p=p;this.v=new DataView(d.buffer);const v=this.v;if(v.getUint32(0,true)!==0x4352414e)throw new Say("This game file has an unexpected layout.");this.n=v.getUint16(24,true);let o=16+v.getUint32(20,true);o+=v.getUint32(o+4,true);this.base=o+8;this.img=o}
 o(i){return this.base+this.v.getUint32(28+8*i,true)}e(i){return this.base+this.v.getUint32(32+8*i,true)}
 u16(o){return this.v.getUint16(o,true)}w16(o,x){this.v.setUint16(o,x,true)}}
function text(N,i){const a=N.o(i),v=N.v,ne=v.getUint16(a+2,true),so=a+v.getUint32(a+12,true),out=[];for(let e=0;e<ne;e++){const o=v.getUint32(so+4+8*e,true),l=v.getUint16(so+8+8*e,true);let k=l?v.getUint16(so+o+2*(l-1),true)^0xffff:0,s="";const c=[];for(let j=l-1;j>=0;j--){c[j]=v.getUint16(so+o+2*j,true)^k;k=(k>>>3|k<<13)&0xffff}for(const x of c){if(x===0xffff)break;s+=String.fromCharCode(x)}out.push(s)}return out}
function rngOf(str){let a=0x9e3779b9,b=0x243f6a88,c=0xb7e15162,d=1;for(let i=0;i<str.length;i++){const k=str.charCodeAt(i);a=Math.imul(a^k,597399067);b=Math.imul(b^k,2869860233)^a>>>7;c=Math.imul(c^k,951274213)^b>>>11;d=Math.imul(d^k,2716044179)^c>>>5}const f=()=>{const t=(a+b|0)+d|0;d=d+1|0;a=b^b>>>9;b=c+(c<<3)|0;c=(c<<21|c>>>11)+t|0;return(t>>>0)/4294967296};for(let i=0;i<20;i++)f();f.int=n=>Math.floor(f()*n);f.pick=x=>x[f.int(x.length)];f.mix=x=>{for(let i=x.length-1;i>0;i--){const j=f.int(i+1);[x[i],x[j]]=[x[j],x[i]]}return x};return f}

async function isBB2(R){try{const P=await R.narc("a/0/1/6");return P.n>=1500&&(await R.narc("a/0/5/6")).n===1819}catch{return false}}

/* place name for each wild area, from the game's own list of maps */
async function places(R,Tx){const out={};try{const Z=await R.narc("a/0/1/2"),t=text(Tx,109);for(let o=Z.o(0);o+48<=Z.e(0);o+=48){const i=Z.d[o+20],n=t[Z.d[o+26]];if(i!==255&&!out[i]&&n&&/^[\p{L}\p{N}' .-]+$/u.test(n)&&n!=="Mystery Zone")out[i]=n}}catch{}return out}

async function shuffle(file,O,pr){
 if(file.size!==SIZE)throw new Say("This copy of Boundless Black 2 is incomplete. Copy or download it again.");
 const R=await Rom.open(file),edits=[],log=["Boundless Black 2 shuffle","Seed: "+O.seed,"Settings: "+JSON.stringify(O),""];const on=x=>x&&x!=="0",G=k=>rngOf(O.seed+"|"+k);
 const[P,L,E,M,Tx]=[await R.narc("a/0/1/6"),await R.narc("a/0/1/8"),await R.narc("a/0/1/9"),await R.narc("a/0/2/1"),await R.narc("a/0/0/2")];pr(.15);
 const nm=text(Tx,90),an=text(Tx,374),mn=text(Tx,403);if(nm.length<1086||P.n<1500)throw new Say("This isn't Boundless Black 2 v1.1.0, so the shuffle can't be used on it.");
 const sp=[];for(let i=1;i<1086;i++)if((i<650||i>709)&&P.d[P.o(i)])sp.push(i);const ok=new Set(sp);
 const bst=i=>{const o=P.o(i);let s=0;for(let k=0;k<6;k++)s+=P.d[o+k];return s},B={};sp.forEach(i=>B[i]=bst(i));
 const evo={},from=new Set(),par={};sp.forEach(i=>{par[i]=i;evo[i]=[];for(let k=0;k<7;k++){const o=E.o(i)+6*k,t=E.u16(o+4);if(E.u16(o)&&ok.has(t)&&t!==i){evo[i].push(t);from.add(t)}}});
 const root=i=>{while(par[i]!==i)i=par[i]=par[par[i]];return i};sp.forEach(i=>evo[i].forEach(t=>{const a=root(i),b=root(t);if(a!==b)par[Math.max(a,b)]=Math.min(a,b)}));
 const owner={};sp.forEach(i=>{owner[i]=i;const o=P.o(i),q=P.u16(o+0x1c),n=P.d[o+0x20];if(q)for(let k=0;k<n-1;k++)if(q+k>=1086&&q+k<P.n-1)owner[q+k]=i});
 const pool=sp.filter(i=>!O.noleg||!LEG.has(i));
 /* strength is the total of the base stats, using the form's own stats where it has them */
 const strength=(i,f)=>{const o=P.o(i),q=P.u16(o+0x1c);return f&&f<P.d[o+0x20]&&q&&q+f-1<P.n-1?bst(q+f-1):B[i]};
 const fair=O.fair!==false&&O.fair!=="0",cap=l=>!fair||!l||l>30?999:l<=10?350:l<=20?450:530;
 const near=(list,x,not)=>{let w=.08,c;do{c=list.filter(y=>y!==not&&Math.abs(B[y]-x)<=x*w);w+=.05}while(c.length<10&&w<1);return c.length?c:list};
 const swap=(r,i,l,f)=>{const m=cap(l),list=m===999?pool:pool.filter(x=>B[x]<=m),x=strength(i,f);return r.pick(O.sim&&x?near(list,Math.min(x,m),i):list)};
 const all=Object.keys(owner).map(Number).sort((a,b)=>a-b);
 if(on(O.stats)){const done={};for(const i of all){const f=root(owner[i]),q=done[f]=done[f]||G("st"+f).mix([0,1,2,3,4,5]),o=P.o(i),s=P.d.slice(o,o+6);if(owner[i]===292||s.every(x=>!x))continue;q.forEach((x,k)=>P.d[o+k]=s[x]);
   if(P.d[o]<20){let k=1;for(let j=2;j<6;j++)if(P.d[o+j]>P.d[o+k])k=j;P.d[o+k]-=20-P.d[o];P.d[o]=20}}log.push("Base stats mixed within each family.","")}
 if(on(O.abil)){const sig=o=>P.d[o+0x39]===0x42&&P.d[o+0x3a]===0x32,free=o=>sig(o)||P.d.subarray(o+0x35,o+0x3c).every(x=>!x),use=new Set(),own=new Set();for(const i of all){const o=P.o(i);let has=0,tied=0;for(let k=0;k<3;k++){const a=P.d[o+0x18+k]+(sig(o)&&P.d[o+0x35+k]&1?256:0);if(a&&!NOABIL.has(a)&&an[a]&&an[a]!=="--")use.add(a);if(a){has++;if(BOUND.has(a))tied++}}if(has&&has===tied)own.add(i)}
  const hi=[...use].sort((a,b)=>a-b),lo=hi.filter(a=>a<256);log.push("== Abilities ==");
  const mem={};for(const i of all){const o=P.o(i);if(own.has(i)||own.has(owner[i])||!P.d[o])continue;const f=O.abil==="fam"?"ab"+root(owner[i]):"ab"+i;if(!mem[f]){const r=G(f);mem[f]=[0,1,2].map(()=>[r.pick(hi),r.pick(lo)])}
   const can=free(o),a=mem[f].map(x=>can?x[0]:x[0]<256?x[0]:x[1]);if(!sig(o)&&a.some(x=>x>255)){P.d[o+0x39]=0x42;P.d[o+0x3a]=0x32;P.d[o+0x3b]=1}
   const s=sig(o);a.forEach((x,k)=>{P.d[o+0x18+k]=x&255;if(s)P.d[o+0x35+k]=x>255?1:0});if(i<1086)log.push(nm[i]+": "+a.map(x=>an[x]).join(" / "))}log.push("")}
 pr(.3);
 const power=m=>M.d[M.o(m)+3],mtype=m=>M.d[M.o(m)],mcat=m=>M.d[M.o(m)+2],hurts=m=>m&&mcat(m)&&power(m)>=10&&!FUSSY.has(mn[m]);
 /* every move known by a level, oldest first; the game gives a new Pokémon the last four */
 const known=(i,lv)=>{const a=[];for(let o=L.o(i);o<L.e(i);o+=4){const x=L.u16(o);if(x===0xffff||L.u16(o+2)>lv)break;const k=a.indexOf(x);if(k>=0)a.splice(k,1);a.push(x)}return a},held=(i,lv)=>known(i,lv).slice(-4);
 if(on(O.moves)){const s=new Set();for(let i=0;i<L.n;i++)for(let o=L.o(i);o<L.e(i);o+=4){const x=L.u16(o);if(x===0xffff)break;if(x&&x!==165&&mn[x]&&!mn[x].startsWith("--"))s.add(x)}
  const mv=[...s].sort((a,b)=>a-b),hit=mv.filter(x=>power(x)>=20&&power(x)<=70&&hurts(x));
  for(const i of all){if(i>=L.n)continue;const r=G("mv"+i),o0=P.o(i),ty=[P.d[o0+6],P.d[o0+7]],own=mv.filter(x=>ty.includes(mtype(x))),used=new Set(),keep=new Set();let first=true,late=0,spare=0;
   /* some species evolve by knowing a move, so that move stays */
   for(let k=0;k<7&&i<E.n;k++){const e=E.o(i)+6*k;if(E.u16(e)===21)keep.add(E.u16(e+2))}
   for(let o=L.o(i);o<L.e(i);o+=4){const was=L.u16(o);if(was===0xffff)break;let x,g=0;
    if(!first&&(late||keep.has(was))){x=late||was;late=late&&keep.has(was)?was:0}
    else{if(first&&keep.has(was))late=was;do{x=r.pick(first?hit:O.moves==="type"&&own.length&&r()<.45?own:mv)}while((used.has(x)||keep.has(x))&&g++<30)}
    if(!first&&!keep.has(x)&&L.u16(o+2)<=5)spare=o;used.add(x);first=false;L.w16(o,x)}
   if(spare&&!held(i,5).some(hurts))L.w16(spare,r.pick(hit.filter(x=>!used.has(x))))}
  log.push("Level-up moves randomised.","")}
 /* moves for a trainer's Pokémon: the last four, making sure one of them attacks */
 const movesAt=(i,lv,safe)=>{const a=known(i,lv).filter(x=>!safe||!FIXED.has(x)),q=a.slice(-4);if(!q.some(hurts)){const h=a.filter(hurts).pop();if(h)q[0]=h}if(!q.length)q.push(33);while(q.length<4)q.push(0);return q};
 const calm=(i,l)=>{const q=held(i,l);return q.some(hurts)&&!(fair&&l<20&&q.some(x=>FIXED.has(x)))};
 const three=pool.filter(i=>!from.has(i)&&evo[i].some(j=>evo[j].length));
 /* starters: they must be able to attack at level 5 */
 let st=null;if(on(O.start)){const c=(O.start==="three"?three:pool).filter(i=>held(i,5).some(hurts));st=G("start").mix((O.start!=="three"&&O.sim?near(c,B[495]):c).slice()).slice(0,3)}
 let nw=0,nt=0;
 if(on(O.wild)){const W=await R.narc("a/1/2/7"),wr=G("wild"),each=O.wild==="each",world=O.wild==="world",low={},got={},rows=[],key=(i,x)=>world?x:i+":"+x;log.push("== Wild Pokémon ==");
  const slots=fn=>{for(let i=0;i<W.n;i++)for(let q=W.o(i);q+232<=W.e(i);q+=232)for(let o=q+8;o<q+232;o+=4){const x=W.u16(o);if(ok.has(x&2047))fn(i,o,x,W.d[o+3])}};
  /* one swap covers several slots, so it has to suit the lowest-level one */
  slots((i,o,x,l)=>{const k=key(i,x);if(!(low[k]<=l))low[k]=l});
  slots((i,o,x,l)=>{const s=x&2047,f=x>>11,k=key(i,x);let t;if(each)t=swap(wr,s,l,f);else{t=got[k];if(!t){t=got[k]=swap(wr,s,low[k],f);const a=world?0:i;(rows[a]=rows[a]||[]).push(nm[s]+(f?" (form "+f+")":"")+" > "+nm[t])}}W.w16(o,t);nw++});
  if(each)log.push("Every slot was picked separately.");else if(world)log.push(...(rows[0]||[]));
  else{const at=await places(R,Tx);rows.forEach((x,i)=>log.push((at[i]?at[i]+" (area "+(i+1)+")":"Area "+(i+1))+": "+x.join(", ")))}log.push("");edits.push(W)}
 pr(.5);const tr=on(O.train),lv=+O.lvl||0;
 if(tr||lv){const D=await R.narc("a/0/9/1"),T=await R.narc("a/0/9/2"),r=G("tr");
  /* the rival's starter stays one evolution line all game: the matching new starter, or a line of its own */
  const rv=G("rival"),fit=i=>B[i]<=cap(5)&&calm(i,5),spares=rv.mix(three.filter(i=>fit(i)&&!(st&&st.includes(i)))),lines=[0,1,2].map(k=>{const a=[st&&fit(st[k])?st[k]:spares[k]];while(a.length<3){const n=evo[a[a.length-1]].filter(x=>x!==292&&(!O.noleg||!LEG.has(x))),d=n.filter(x=>evo[x].length);if(!n.length)break;a.push(rv.pick(a.length<2&&d.length?d:n))}return a});
  for(let i=1;i<D.n;i++){const o=D.o(i),f=D.d[o],n=D.d[o+3],z=8+(f&2?2:0)+(f&1?8:0),a=T.o(i),rival=D.d[o+1]===145;if(!n||T.e(i)-a<n*z)continue;
   for(let k=0;k<n;k++){const q=a+k*z,s=T.u16(q+4),l0=T.u16(q+2);let l=l0;if(lv&&l>0&&l<=100){l=Math.max(1,Math.min(100,Math.round(l*(1+lv/100))));T.w16(q+2,l)}
    if(!tr||!ok.has(s))continue;const c=Math.min(l0,l);let t,g=0;
    if(rival&&s>=495&&s<=503){const e=lines[Math.floor((s-495)/3)];let j=Math.min((s-495)%3,e.length-1);while(j&&B[e[j]]>cap(c))j--;t=e[j]}
    else do t=swap(r,s,c,T.u16(q+6));while(!(f&1)&&!calm(t,l)&&g++<30);
    T.w16(q+4,t);T.w16(q+6,0);nt++;if(f&1)movesAt(t,l,fair&&l<20).forEach((x,j)=>T.w16(q+z-8+2*j,x));
    if(f&2&&t!==s){const x=T.u16(q+8);if(ONLY.has(x)||x===538&&!evo[t].length)T.w16(q+8,l<30?158:234)}}}
  edits.push(T);log.push("Trainer Pokémon changed: "+nt+(lv?". Levels "+(lv>0?"+":"")+lv+"%":""),"")}
 pr(.65);
 const h=R.h.slice(),fat=R.fat.slice(),parts=[];
 if(on(O.start)){const S=await R.narc("a/0/5/6"),id=854,a=S.o(id),len=S.e(id)-a,old=[495,498,501],at=[[0x597,0x59c,0x5a1],[0x5cc,0x5d1,0x5d6],[0x5ee,0x5f3,0x5f8]];
  if(!at.every((x,k)=>x.every(o=>S.u16(a+o)===old[k])))throw new Say("Starters aren't where this page expects them in this version. Set Starters to Unchanged and try again.");
  let s=S.d.slice(a,a+len);const v=new DataView(s.buffer);at.forEach((x,k)=>x.forEach(o=>v.setUint16(o,st[k],true)));
  /* a later step looks for the original starters; jump to a copy that always runs */
  const mg=[0x28,0,0xa1,0x40,4,0];let m=-1;for(let o=0;o<s.length-6&&m<0;o++)if(mg.every((x,k)=>s[o+k]===x))m=o;if(m<0)throw new Say("Starters can't be changed on this version. Set Starters to Unchanged and try again.");
  const add=[...mg,0xde,0,0,0,0xfd,1,5,0],g=new Uint8Array(s.length+add.length);g.set(s);g.set(add,s.length);const gv=new DataView(g.buffer);gv.setUint16(m,0x1e,true);gv.setUint32(m+2,s.length-(m+6),true);
  const pad=len+3&~3,np=g.length+3&~3,ex=np-pad,H=S.d.length,N=new Uint8Array(H+ex).fill(255);N.set(S.d.subarray(0,a));N.set(g,a);N.set(S.d.subarray(a+pad),a+np);const nv=new DataView(N.buffer);
  nv.setUint32(8,N.length,true);nv.setUint32(S.img+4,nv.getUint32(S.img+4,true)+ex,true);nv.setUint32(32+8*id,a+g.length-S.base,true);
  for(let i=0;i<S.n;i++)if(i!==id&&S.o(i)>=a+len){nv.setUint32(28+8*i,S.o(i)-S.base+ex,true);nv.setUint32(32+8*i,S.e(i)-S.base+ex,true)}
  /* the file grew, so place it in the empty space at the end of the game */
  let end=R.f.size,lo=-1;while(end>0&&lo<0){const s0=Math.max(0,end-CH),b=await buf(R.f,s0,end);let k=b.length-1;while(k>=0&&b[k]===255)k--;if(k>=0)lo=s0+k+1;end=s0}
  const to=lo+0x3ff&~0x1ff;if(to+N.length>R.f.size)throw new Say("There's no room in this game file for new starters.");
  const fv=new DataView(fat.buffer),fi=R.ids["a/0/5/6"];fv.setUint32(fi*8,to,true);fv.setUint32(fi*8+4,to+N.length,true);parts.push([to,N],[R.fatAt,fat]);
  const hv=new DataView(h.buffer);hv.setUint32(0x80,to+N.length,true);let c16=0xffff;for(let i=0;i<0x15e;i++){c16^=h[i];for(let j=0;j<8;j++)c16=c16&1?c16>>>1^0xa001:c16>>>1}hv.setUint16(0x15e,c16,true);parts.push([0,h]);
  log.push("== Starters ==",...["Snivy","Tepig","Oshawott"].map((x,k)=>x+" > "+nm[st[k]]),"")}
 if(on(O.stats)||on(O.abil))edits.push(P);if(on(O.moves))edits.push(L);edits.forEach(n=>parts.push([n.at,n.d]));
 /* mark the unused end of the file, so the page can tell a shuffled game from a damaged one */
 if((await buf(file,SIZE-MARK.length,SIZE)).every(x=>x===255))parts.push([SIZE-MARK.length,new TextEncoder().encode(MARK)]);
 parts.sort((a,b)=>a[0]-b[0]);
 const out=[];let pos=0;for(const[o,d]of parts){if(o<pos)throw new Say("The shuffle hit an unexpected layout and stopped.");out.push(file.slice(pos,o),new Blob([d]));pos=o+d.length}out.push(file.slice(pos));pr(1);
 return{blob:new Blob(out),log:log.join("\r\n"),starters:st&&st.map(i=>nm[i]),wild:nw,trainers:nt}}

if(typeof onmessage!=="undefined"&&typeof postMessage==="function")onmessage=async({data:m})=>{const pr=(t,k=0,w=1)=>f=>postMessage({p:k+f*w,t});try{
 if(m.cmd==="check"){let f=m.file;const zip=/\.zip$/i.test(m.name),part=zip?[.5,.5]:[0,1];if(zip)f=await unzip(f,pr("Unzipping your game",0,.5));const R=await Rom.open(f),bb2=await isBB2(R);
  /* trusted: this copy was checked in full before the page stored it */
  if(m.trusted&&!(bb2&&f.size===SIZE))throw new Say("The saved copy of your game is incomplete. Add your game again.");
  if(bb2||R.code==="IMWE"){if(f.size!==SIZE)throw new Say("This copy of Boundless Black 2 is incomplete. Copy or download it again.");
   if(!m.trusted){if(new TextDecoder().decode(await buf(f,SIZE-MARK.length,SIZE))===MARK)throw new Say("This game has already been shuffled. Add the original Boundless Black 2, or your Black 2 file.");
    if(await shaBlob(f,pr("Checking your game",...part))!==OUT_SHA)throw new Say("This copy of Boundless Black 2 has been changed or damaged. Add the original v1.1.0, or your Black 2 file.")}
   postMessage({done:"check",kind:"bb2",blob:f});return}
  const c=await crcBlob(f,pr("Checking your game",...part));if(c!==BASE_CRC){const t=R.code.slice(0,3);throw new Say(t==="IRE"?"This is Black 2, but it's a different or changed copy. The patch needs an unmodified USA/Europe copy (CRC32 D4427FD1). Yours is "+c.toString(16).toUpperCase().padStart(8,"0")+".":({IRB:"This is Pokémon Black. You need Pokémon Black 2.",IRA:"This is Pokémon White. You need Pokémon Black 2.",IRD:"This is Pokémon White 2. You need Pokémon Black 2."})[t]||"This isn't Pokémon Black 2.")}
  postMessage({done:"check",kind:"base",blob:f})}
 if(m.cmd==="patch"){const r=await xdelta(m.file,m.patch,pr("Patching to Boundless Black 2"));if(r.sha!==OUT_SHA)throw new Say(WRONG);postMessage({done:"patch",blob:r.blob})}
 if(m.cmd==="names"){const R=await Rom.open(m.file);postMessage({done:"names",names:text(await R.narc("a/0/0/2"),90)})}
 if(m.cmd==="shuffle")postMessage({done:"shuffle",...await shuffle(m.file,m.opts,pr("Shuffling"))})
}catch(e){const x=String(e&&e.message);postMessage({err:e instanceof Say?x:e&&e.name==="NotReadableError"?"The browser couldn't read that file. Close anything using it and add it again.":/alloc|memory|quota/i.test(x+(e&&e.name))?"There isn't enough free memory or storage. Close other tabs and try again.":m.cmd==="patch"?"The patch file looks damaged. Download it again.":m.cmd==="shuffle"?"The shuffle couldn't finish because the game file looks damaged. Add your game again.":"That file looks damaged. Copy or download it again."})}};
