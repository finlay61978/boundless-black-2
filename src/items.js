/* Items owner: TM list, item balls, hidden items, gifts, shops and one-off battles.
   Every script edit replaces a number inside a command that was found by following the scripts from their entry points;
   the page checks each spot again before changing it, and stops if anything differs. */
const it_on=x=>!!x&&x!=="0";
const it_moved=()=>{throw new Say("This game's items aren't where this page expects them. Turn the item options off and try again.")};
const it_rng=s=>{const r=new Set();for(const p of s.split(" ")){const[a,b=a]=p.split("-").map(Number);for(let i=a;i<=b;i++)r.add(i)}return r};
const it_HM=new Set([420,421,422,423,424,425,1178]),it_HMOVE=[15,19,57,70,127,291];
/* items tied to one legendary or to a form (orbs, drives, plates, Mega Stones, masks, memories...), and a few that only work in one place */
const it_TIED=it_rng("112 116-119 135 136 225 298-313 534 535 575 639-730 742 772-802 804-810 850-887 1000");
/* never handed out: battle-launcher items, and balls and stones this game gives no use */
const it_DUD=it_rng("5 499 500 592-615");
/* gifts: file:item offsets, then other places in the same script that name or check that item */
const it_GIFT="14:19bc,1866,1978 30:80a 34:4f6 34:57c 38:105 38:18b 52:197 52:1e8 52:30f 56:6c8 78:78 78:b1 78:ea 78:123 78:15c 78:195 78:1ce 84:663 86:22a,20e 86:276,25a 86:2c2,2a6 86:30e,2f2 86:35a,33e 88:155 88:1eb 88:281 88:373 90:c9 90:17b 102:200 126:414 128:8ff 128:a3e 178:65 190:47 194:1bd 202:ba 210:3ca 214:241 216:1ca 222:962 224:1dc,1c2 224:2ea,2d0 238:15f 238:1db 238:257 242:6e4 248:105 308:14a 310:1a1 310:660 392:174 392:1a2 404:c6 404:ff 404:138 404:171 404:1aa 404:1e3 404:209 412:101 456:11a 466:346 504:20d 506:136 514:17f 514:245 516:26d 638:20d,1cc 642:2c1 654:231 654:294 672:89 676:9a 676:193 690:d6 690:11b 690:160 690:192 700:5a8 700:62f 740:2bc 740:2f5 740:32e 740:367 740:3a0 742:9e 742:d0 770:87 794:5ea 794:8dd 808:14a 808:1f6 808:2de 810:3a8 822:b5 822:ee 822:114 824:d0f 826:80 836:f3d 856:511 868:7d 876:b2 876:133 890:306 890:569 890:80d 892:42d 894:104 910:3fe 914:6a6+6d6,681 914:8b6 928:2d6 936:176 940:2cc 946:170 976:250 978:45c 996:ae 996:fd 996:12f 998:ae 998:fd 998:12f 1004:338 1048:3d6 1058:24d 1058:2b0 1060:3c2 1066:4b5 1078:495 1092:73 1102:355 1170:471 1321:23a,20f 1337:142,130 1345:c5,b3 1355:282,263 1355:317,305 1355:3b0,39e 1361:1e8,1d6 1367:2ba,2a8 1369:a6,94 1389:46d,45b 1393:39f,38d 1405:2ee,2dc 1421:1e4,1b9 1423:78,66 1423:123,111 1435:1ab,18c 1457:137,118 1479:121,102 1483:377,358 1501:a2,83 1505:105,e6 1507:c9,a8 1519:1da,1c8 1521:108,f6 1523:de0,dce 1531:65,53 1535:145,126 1537:52,33 1541:15f,14d 1575:14f,130 1591:5a,3b 1595:4e,2f 1611:a9b,a7c 1627:251,232 1659:8f,66 1661:81,56 1737:fa,db 1755:5e,3f";
/* one-off battles and gift Pokémon: file:offset=species, fOFFSET where a form number has to go back to 0 */
const it_STAT="32:2c9=480 306:5a=518 308:251=1032 310:70b=1047 312:bd=251 316:213=1015 356:55=1012 364:32=637,40=637 390:375=145 394:71=1070 406:a3=972 416:7f=1071 464:196=144,477=1041,217=1002,234=1001,2cb=1001 478:acc=1001,adf=1002 480:10e=593,15e=593 494:649=966 496:375=382 498:572=22 510:df7=1048 526:27e=129,523=488 650:5d=150 652:601=630 664:3b9=585f3bb,3e6=585f3e8,413=585f415,440=585f442 670:13f=1004 676:49f=959 684:1db=481,2f1=385 692:1eb=1014 730:19f=640,1bf=640 748:b5=1030 752:731=969 770:2eb=961 792:701=1052 880:b27=443,b46=147,b3a=443,b59=147 916:2ef=1016 922:14a=146,2e2=143 948:491=639,4b1=639 950:127=482 988:382=133 1008:91=1065 1014:107=383 1018:a8=486 1026:354=491 1030:2ad=558 1032:372=484 1064:332=483 1068:219=485 1080:219=485 1102:5b5=628 1122:7e5=1013 1176:d1=1051 1186:8d=967 1228:9f1=1003 1273:45=590,c7=591 1297:a6=1078 1305:82=1084 1311:d4=1039 1313:d4=1038 1315:d4=974 1317:d4=1017 1323:59=971 1327:1af=965 1329:e6=151 1351:203=243 1355:551=244 1363:d21=1083 1367:f0=185 1375:223=1063 1389:127=130,39f=960,528=1062 1393:45a=1082 1441:4a6=1064 1469:227=1021 1513:9c=131 1531:d6=1085 1541:2be=1029 1551:c2=133 1601:f1a=110,f74=101,fce=76,1028=101,1082=76,10dc=101,1136=101,1190=110,11ea=110,1244=76,129e=76,12f8=110,1352=101,13ac=101,1406=110,1460=76 1603:313=101,38e=101,409=101 1619:286=245 1639:1a2=1080 1649:694=147 1723:109=1006 1731:16c=236 1773:63=1007 1789:42=249";
/* the towns whose second clerk isn't the TM seller */
const it_MART={2:"Black City",40:"Nacrene City",82:"Castelia City",198:"Driftveil City",230:"Icirrus City",244:"Opelucid City",292:"Pokémon League",796:"Accumula Town",826:"Undella Town",850:"White Forest",870:"Aspertia City",886:"Floccesy Town",908:"Virbank City",920:"Lentimas Town",944:"Humilau City",1204:"Victory Road",1427:"Olivine City",1465:"Ecruteak City",1489:"Violet City",1517:"Azalea Town",1599:"Blackthorn City",1631:"Cherrygrove City"};
/* name, then items with a price each; a bare name uses the price before it */
const it_THEME=[
["Special Balls","Heal Ball=300,Premier Ball,Net Ball=1000,Dive Ball,Nest Ball,Repeat Ball,Timer Ball,Dusk Ball,Quick Ball,Luxury Ball"],
["Rare Balls","Fast Ball=1500,Level Ball,Lure Ball,Heavy Ball,Friend Ball,Moon Ball,Love Ball,Dream Ball=3000,Cherish Ball=1000,Master Ball=300000"],
["Snacks and drinks","Fresh Water=200,Soda Pop=300,Lemonade=400,Moomoo Milk=600,Berry Juice=200,Lava Cookie=350,Old Gateau,RageCandyBar,Casteliacone,Sweet Heart=200"],
["Revival and PP","Ether=1500,Max Ether=2500,Elixir=3500,Max Elixir=5000,Max Revive=5000,Sacred Ash=20000,PP Up=9800,PP Max=25000"],
["Herbs","Heal Powder=450,EnergyPowder=500,Energy Root=900,Revival Herb=2800,White Herb=1500,Mental Herb,Power Herb"],
["Healing Berries","Cheri Berry=100,Chesto Berry,Pecha Berry,Rawst Berry,Aspear Berry,Persim Berry,Oran Berry,Leppa Berry=1000,Sitrus Berry=600,Lum Berry=800"],
["Training Berries","Pomeg Berry=300,Kelpsy Berry,Qualot Berry,Hondew Berry,Grepa Berry,Tamato Berry"],
["Shield Berries","Occa Berry=400,Passho Berry,Wacan Berry,Rindo Berry,Yache Berry,Chople Berry,Kebia Berry,Shuca Berry,Coba Berry"],
["Guard Berries","Payapa Berry=400,Tanga Berry,Charti Berry,Kasib Berry,Haban Berry,Colbur Berry,Babiri Berry,Chilan Berry"],
["Emergency Berries","Liechi Berry=1500,Ganlon Berry,Salac Berry,Petaya Berry,Apicot Berry,Lansat Berry,Starf Berry=2500,Enigma Berry=1000,Micle Berry,Custap Berry,Jaboca Berry=800,Rowap Berry"],
["Vitamins","HP Up=9800,Protein,Iron,Calcium,Zinc,Carbos,Rare Candy=12000"],
["Wings","Health Wing=1500,Muscle Wing,Resist Wing,Genius Wing,Clever Wing,Swift Wing,Pretty Wing=100"],
["Evolution stones","Fire Stone=3000,Water Stone,Thunderstone,Leaf Stone,Moon Stone,Sun Stone,Shiny Stone,Dusk Stone,Dawn Stone,Ice Stone,Oval Stone=2000,Everstone=500"],
["Evolution gear","King's Rock=3000,Metal Coat,Dragon Scale,Up-Grade,Dubious Disc,Protector,Electirizer,Magmarizer,Reaper Cloth,Razor Claw,Razor Fang,Linking Cord=4000"],
["Unusual evolution items","Prism Scale=2500,DeepSeaTooth,DeepSeaScale,Sachet,Whipped Dream,Tart Apple,Sweet Apple,Syrupy Apple,Cracked Pot,Unremarkable Cup,Strawberry Sweet,Peat Block"],
["Rare evolution items","Metal Alloy=4000,Auspicious Armor,Malicious Armor,Black Augurite,Galarica Cuff,Galarica Wreath"],
["Battle boosts","X Attack=500,X Defend=550,X Speed=350,X Special,X Sp. Def,X Accuracy=950,Dire Hit=650,Guard Spec.=700"],
["Fiery and earthy Gems","Fire Gem=800,Electric Gem,Fighting Gem,Ground Gem,Rock Gem,Bug Gem,Steel Gem,Dragon Gem,Normal Gem"],
["Cool and eerie Gems","Water Gem=800,Grass Gem,Ice Gem,Poison Gem,Flying Gem,Psychic Gem,Ghost Gem,Dark Gem"],
["Physical type boosters","Silk Scarf=2500,Black Belt,Soft Sand,Hard Stone,SilverPowder,Sharp Beak,Poison Barb,Metal Powder=1000"],
["Special type boosters","Charcoal=2500,Mystic Water,Miracle Seed,Magnet,NeverMeltIce,TwistedSpoon,Spell Tag,Dragon Fang,BlackGlasses"],
["Training gear","Macho Brace=3000,Power Weight,Power Bracer,Power Belt,Power Lens,Power Band,Power Anklet,Exp. Share=5000,Lucky Egg=15000,Amulet Coin=10000,Soothe Bell=3000"],
["Attack and Defense Mints","Lonely Mint=10000,Adamant Mint,Naughty Mint,Brave Mint,Bold Mint,Impish Mint,Lax Mint,Relaxed Mint"],
["Special and Speed Mints","Modest Mint=10000,Mild Mint,Rash Mint,Quiet Mint,Calm Mint,Gentle Mint,Careful Mint,Sassy Mint,Timid Mint,Hasty Mint,Jolly Mint,Naive Mint"],
["Perfecting Pokémon","Ability Capsule=15000,Ability Patch=40000,Bottle Cap=20000,Gold Bottle Cap=80000,Fresh Start Mochi=6000,Mirror Herb=15000"],
["Incenses","Sea Incense=5000,Lax Incense,Rose Incense,Pure Incense,Rock Incense,Odd Incense,Luck Incense,Full Incense,Wave Incense"],
["Explorer's kit","Honey=300,Poké Doll=1000,Fluffy Tail,Poké Toy,Blue Flute=500,Yellow Flute,Red Flute,Black Flute,White Flute"],
["Fossils","Helix Fossil=8000,Dome Fossil,Old Amber,Root Fossil,Claw Fossil,Skull Fossil,Armor Fossil,Cover Fossil,Plume Fossil"],
["Species specials","Light Ball=5000,Lucky Punch=3000,Thick Club=5000,Stick=3000,Quick Powder=1500"]];
const it_COMP=[
["Attackers' gear","Life Orb=15000,Choice Band=20000,Choice Specs,Choice Scarf,Expert Belt=8000,Muscle Band=5000,Wise Glasses,Scope Lens=6000,Wide Lens=5000,Metronome=4000,Weakness Policy=8000,Assault Vest=15000"],
["Defenders' gear","Leftovers=20000,Black Sludge=12000,Rocky Helmet=10000,Eviolite=15000,Shell Bell=6000,Focus Sash=8000,Focus Band=4000,BrightPowder=6000,Heavy-Duty Boots=10000,Safety Goggles=5000,Big Root=3000,Zoom Lens"],
["Weather and field gear","Damp Rock=3000,Heat Rock,Smooth Rock,Icy Rock,Light Clay=5000,Terrain Extender=4000,Electric Seed=1500,Grassy Seed,Misty Seed,Psychic Seed"],
["Tricky gear","Toxic Orb=6000,Flame Orb,Red Card=3000,Eject Button,Air Balloon=4000,Shed Shell=2000,Quick Claw=4000,Iron Ball=1000,Lagging Tail,Sticky Barb,Destiny Knot=4000,Grip Claw=2000,Binding Band"]];
const it_item=n=>n<92?328+n:n<95?526+n:929+n;
const it_u16=(d,o)=>d[o]|d[o+1]<<8,it_w16=(d,o,x)=>{d[o]=x&255;d[o+1]=x>>8};

/* where the TM moves live: TM01-92, six HMs and TM93-95 in one table, TM96 up and HM07 in the hack's own */
function it_tmAt(A){let a=-1;for(let o=0;o+12<A.length;o+=2)if(it_HMOVE.every((m,k)=>it_u16(A,o+2*k)===m)){if(a>=0)it_moved();a=o-184}
 let b=-1;for(let o=0;o+800<A.length&&b<0;o+=2)if(it_u16(A,o)===1024&&it_u16(A,o+8)===1025&&it_u16(A,o+16)===1026)b=o;
 if(a<0||b<0)it_moved();const at=[];for(let n=0;n<194;n++){if(n>=95&&(it_u16(A,b+8*(n-95))!==it_item(n)||A[b+8*(n-95)+4]!==n+1))it_moved();at.push(n<92?a+2*n:n<95?a+196+2*(n-92):b+8*(n-95)+2)}
 if(it_u16(A,b+792)!==1178)it_moved();return{at,icons:a+204,climb:it_u16(A,b+794)}}
/* the new TM moves in order TM01-TM194, or the current ones when the option is off; safe to call at any time */
async function it_tmMoves(ctx){const A=await ctx.code("arm9"),T=it_tmAt(A),now=T.at.map(o=>it_u16(A,o));if(!it_on(ctx.O.tm)||ctx.it_new)return ctx.it_new||now;
 const{R,mn}=ctx,M=await R.narc("a/0/2/1"),L=await R.narc("a/0/1/8"),use=new Set(now);for(let i=0;i<L.n;i++)for(let o=L.o(i);o+4<=L.e(i);o+=4){const x=L.u16(o);if(x===0xffff)break;use.add(x)}
 const no=new Set([...it_HMOVE,T.climb,...FIXED,165]),bad=new Set(["Splash","Celebrate","Hold Hands","Sketch","Teleport","Transform","Struggle"]);
 const all=[...use].filter(m=>m>0&&m<M.n&&!no.has(m)&&mn[m]&&!mn[m].startsWith("--")&&!bad.has(mn[m])).sort((a,b)=>a-b),hits=m=>M.d[M.o(m)+2]>0&&M.d[M.o(m)+3]>1;
 const n=now.filter(hits).length,r=ctx.G("tm-list"),a=r.mix(all.filter(m=>hits(m)&&M.d[M.o(m)+3]>=40&&!FUSSY.has(mn[m]))).slice(0,n),b=r.mix(all.filter(m=>M.d[M.o(m)+2]===0)).slice(0,194-n);
 if(a.length+b.length!==194)it_moved();return ctx.it_new=r.mix(a.concat(b))}
/* replace whole lines of one text file; each line keeps its own scrambling key */
function it_text(d,set){const v=new DataView(d.buffer,d.byteOffset,d.length),n=v.getUint16(2,true),s=v.getUint32(12,true),rows=[];let len=4+8*n;
 for(let e=0;e<n;e++){const o=s+v.getUint32(s+4+8*e,true),l=v.getUint16(s+8+8*e,true);let b=d.slice(o,o+2*l);
  if(set.has(e)){let k=it_u16(d,o+2*l-2)^0xffff;for(let j=1;j<l;j++)k=(k>>>3|k<<13)&0xffff;const c=[...Array.from(set.get(e),x=>x.charCodeAt(0)),0xffff];b=new Uint8Array(2*c.length);c.forEach((x,j)=>{it_w16(b,2*j,x^k);k=(k<<3|k>>>13)&0xffff})}
  rows.push([b,v.getUint16(s+10+8*e,true)]);len+=b.length}
 const z=len+3&~3,out=new Uint8Array(s+z),w=new DataView(out.buffer);out.set(d.subarray(0,s));w.setUint32(4,z,true);w.setUint32(s,z,true);let p=4+8*n;rows.forEach(([b,f],e)=>{w.setUint32(s+4+8*e,p,true);w.setUint16(s+8+8*e,b.length/2,true);w.setUint16(s+10+8*e,f,true);out.set(b,s+p);p+=b.length});return out}
/* rebuild an archive with some files replaced or added at the end */
function it_pack(N,set,add=[]){const F=[];for(let i=0;i<N.n;i++)F.push(set.get(i)||N.d.subarray(N.o(i),N.e(i)));F.push(...add);
 const nt=16+N.v.getUint32(20,true),nz=N.v.getUint32(nt+4,true),bz=12+8*F.length,gz=8+F.reduce((s,f)=>s+(f.length+3&~3),0),out=new Uint8Array(16+bz+nz+gz).fill(255),v=new DataView(out.buffer);
 out.set(N.d.subarray(0,16));v.setUint32(8,out.length,true);out.set(N.d.subarray(16,28),16);v.setUint32(20,bz,true);v.setUint16(24,F.length,true);out.set(N.d.subarray(nt,nt+nz),16+bz);const g=16+bz+nz;out.set(N.d.subarray(N.img,N.img+4),g);v.setUint32(g+4,gz,true);
 let p=0;F.forEach((f,i)=>{v.setUint32(28+8*i,p,true);v.setUint32(32+8*i,p+f.length,true);out.set(f,g+8+p);p+=f.length+3&~3});return out}
/* fit a move description into the three lines an item gets */
function it_wrap(s){const nl="\ufffe",t=s.split(nl).join(" ");for(const w of[38,40,42]){const a=[""];for(const x of t.split(" ")){const k=a.length-1;if(!a[k])a[k]=x;else if(a[k].length+1+x.length<=w)a[k]+=" "+x;else a.push(x)}if(a.length<=3)return a.join(nl)}
 const c=t.lastIndexOf(". ",t.length-3);return c>0?it_wrap(t.slice(0,c+1)):s}

async function it_doTM(ctx){const{mn,log}=ctx,A=(await ctx.code("arm9")).slice(),T=it_tmAt(A),old=T.at.map(o=>it_u16(A,o)),mv=await it_tmMoves(ctx),M=await ctx.R.narc("a/0/2/1"),type=m=>M.d[M.o(m)];
 T.at.forEach((o,n)=>it_w16(A,o,mv[n]));
 /* icon colours: a table for TM01-95, one small colour file each after that */
 const I=new Narc((await ctx.file("a/0/2/5")).slice(),0,"a/0/2/5"),c=T.icons;if(it_u16(A,c)!==1021||it_u16(A,c+4)!==2)it_moved();
 let g=-1;for(let o=0;o+422<A.length&&g<0;o+=2)if(it_u16(A,o)===825&&it_u16(A,o+2)===826&&it_u16(A,o+4)===827&&it_u16(A,o+420)===1177)g=o;if(g<0)it_moved();
 const gone=Array.from({length:211},(_,k)=>it_u16(A,g+2*k)),file=x=>1026+2*(x-637-gone.filter(y=>y<x).length),col={},pal={};
 for(let n=0;n<194;n++){const t=type(old[n]),x=it_item(n),f=n<95?it_u16(A,c+4*x+2):file(x);if(I.e(f)-I.o(f)!==552)it_moved();if(!col[t])col[t]=I.d.slice(I.o(f),I.e(f));if(n<95&&(pal[t]===undefined||t!==1))pal[t]=f;if(n<95&&t===1&&mn[old[n]]!=="Rock Smash")pal[t]=f}
 for(let n=95;n<194;n++){const t=type(mv[n]),f=file(it_item(n));if(!col[t])it_moved();I.d.set(col[t],I.o(f));if(pal[t]===undefined)pal[t]=f}
 for(let n=0;n<95;n++){const f=pal[type(mv[n])];if(f!==undefined)it_w16(A,c+4*it_item(n)+2,f)}
 await ctx.putCode("arm9",A);await ctx.put("a/0/2/5",I.d);
 const X=new Narc((await ctx.file("a/0/0/2")).slice(),0,"a/0/0/2"),D=text(X,63),V=text(X,402),own={},set=new Map();old.forEach((m,n)=>own[m]=D[it_item(n)]);mv.forEach((m,n)=>{const s=own[m]||it_wrap(V[m]||"");if(s)set.set(it_item(n),s)});
 /* the game only starts if this file stays where it was, so the longest new descriptions are shortened until it fits */
 const was=X.d.slice(X.o(63),X.e(63));let t=it_text(was,set);
 for(let k=140;t.length>was.length&&k>=0;k-=5){for(const[i,s]of set)if(s.length>k)set.set(i,s.slice(0,k).replace(/[\s\ufffe]+\S*$/,"").replace(/[,;:]$/,""));t=it_text(was,set)}
 if(t.length>was.length)it_moved();await ctx.put("a/0/0/2",it_pack(X,new Map([[63,t]])));
 log.push("== TMs ==",...mv.map((m,n)=>"TM"+String(n+1).padStart(2,"0")+": "+mn[old[n]]+" > "+mn[m]),"")}

/* item commands: set item, set amount, call the shared "receive an item" script. ext = the hidden ones also set a flag */
function it_calls(S,reg,calls,ext){const d=S.d,out=[],set=(o,r)=>(d[o]===0x28||d[o]===0x2a)&&!d[o+1]&&it_u16(d,o+2)===r;
 for(let i=0;i<S.n;i++)for(let o=S.o(i),e=S.e(i)-(ext?22:16);o<=e;o++){if(!set(o,reg)||!set(o+6,reg+1)||ext&&!set(o+12,reg+2))continue;const c=o+(ext?18:12),x=it_u16(d,o+4);if(it_u16(d,c)===0x1c&&calls.includes(it_u16(d,c+2))&&x&&x<0x4000)out.push({f:i,at:o+4,x,n:it_u16(d,o+10),id:it_u16(d,c+2)})}return out}
/* every item some script takes from you or asks whether you have: those stay where they are */
const it_ASKED=new Set([1,4,25,30,33,93,134,155,397,590,619]);

async function applyItems(ctx){const{O,G,log,nm}=ctx,on=k=>it_on(O[k]);
 if(!["tm","field","hidden","gifts","shops","statics"].some(on))return;
 if(on("tm"))await it_doTM(ctx);
 if(!["field","hidden","gifts","shops","statics"].some(on))return;
 const S=new Narc((await ctx.file("a/0/5/6")).slice(),0,"a/0/5/6"),X=new Narc((await ctx.file("a/0/0/2")).slice(),0,"a/0/0/2"),D=await ctx.R.narc("a/0/2/4"),nmI=text(X,64),desc=text(X,63);
 const real=i=>i>0&&i<D.n&&nmI[i]&&nmI[i]!=="???"&&desc[i],bag=i=>D.u16(D.o(i)+8)>>7&15,cost=i=>D.u16(D.o(i))*10;
 const stay=i=>!real(i)||bag(i)===4||it_HM.has(i)||it_TIED.has(i)||it_ASKED.has(i),at=(f,o)=>{const a=S.o(f)+o;if(a+2>S.e(f))it_moved();return a};
 const deal=(sites,k)=>{const a=sites.filter(s=>!stay(s.x)),q=G(k).mix(a.map(s=>s.x));a.forEach((s,j)=>S.w16(s.at,q[j]));return a.length};
 if(on("field")){const F=it_calls(S,0x800c,[7400]).filter(s=>s.n===1);if(F.length!==279)it_moved();
  /* script file 1240 holds the other 400, one per entry, all of one shape */
  const a=S.o(1240);for(let k=0;k<400;k++){const e=a+4*k+4+S.v.getInt32(a+4*k,true);if(e+18>S.e(1240)||it_u16(S.d,e)!==0x2e||it_u16(S.d,e+2)!==0x28||it_u16(S.d,e+4)!==0x800c||it_u16(S.d,e+8)!==0x28||it_u16(S.d,e+10)!==0x800d||it_u16(S.d,e+12)!==1)it_moved();F.push({f:1240,at:e+6,x:it_u16(S.d,e+6)})}
  const n=deal(F,"field-items");log.push("Item balls shuffled: "+n+" of "+F.length+".","")}
 if(on("hidden")){const H=it_calls(S,0x8000,[2811],true);if(H.length!==357)it_moved();const n=deal(H,"hidden-items");log.push("Hidden items shuffled: "+n+" of "+H.length+".","")}
 if(on("gifts")){const r=G("gift-items"),pool=[];for(let i=1;i<D.n;i++)if(real(i)&&bag(i)!==4&&!it_HM.has(i)&&!it_TIED.has(i)&&!it_DUD.has(i))pool.push(i);
  /* several at once: only everyday Balls, medicine, Berries and wings */
  const small=pool.filter(i=>(i>1&&i<17||i>=17&&i<=43||i>=149&&i<=212||i>=565&&i<=571)&&cost(i)<=3000),out=[];
  const ok=new Map(it_calls(S,0x8000,[2801,2802,2805,2806,2807,2814]).map(s=>[s.at,s]));
  for(const w of it_GIFT.split(" ")){const[f,p]=w.split(":"),[a,...more]=p.split(","),spots=a.split("+").map(o=>at(+f,parseInt(o,16))),rest=more.map(o=>at(+f,parseInt(o,16))),x=S.u16(spots[0]);
   if(!spots.every(o=>ok.has(o)&&ok.get(o).x===x)||!rest.every(o=>S.u16(o)===x)||stay(x))it_moved();
   const n=ok.get(spots[0]).n,y=r.pick(n>1?small:pool);spots.concat(rest).forEach(o=>S.w16(o,y));out.push(nmI[x]+(n>1?" x"+n:"")+" > "+nmI[y])}
  log.push("== Gifts from people ==",...out,"")}
 if(on("statics")){const P=ctx.pool,like=O.statics==="like",rows=it_STAT.split(" ").flatMap(w=>{const[f,p]=w.split(":");return p.split(",").map(q=>{const[o,x]=q.split("="),[s,z]=x.split("f");return{o:at(+f,parseInt(o,16)),s:+s,z:z&&at(+f,parseInt(z,16))}})});
  if(!rows.every(q=>S.u16(q.o)===q.s&&(!q.z||S.u16(q.z)<4)))it_moved();
  const olds=[...new Set(rows.map(q=>q.s))].sort((a,b)=>a-b),r=G("statics"),to={},used=new Set(),hat=[r.mix(P.filter(i=>!like||!LEG.has(i))),r.mix(P.filter(i=>LEG.has(i)))],spare=r.mix(P.slice());
  for(const s of r.mix(olds.slice())){const list=like&&LEG.has(s)&&hat[1].length?hat[1]:hat[0],free=i=>!used.has(i)&&i!==s,t=list.find(free)||spare.find(free);if(!t)throw new Say("There aren't enough Pokémon left to change the special battles. Leave fewer groups out and try again.");used.add(t);to[s]=t}
  rows.forEach(q=>{S.w16(q.o,to[q.s]);if(q.z)S.w16(q.z,0)});log.push("== Special battles and gift Pokémon ==",...olds.map(s=>nm[s]+" > "+nm[to[s]]),"")}
 if(on("shops"))await it_shops(ctx,S,nmI,cost,bag);
 await ctx.put("a/0/5/6",S.d)}

async function it_shops(ctx,S,name,cost,bag){const{O,G,log,mn}=ctx,mix=it_on(O.shopmix),r=G("shops"),id={};name.forEach((n,i)=>{if(n&&!(n in id))id[n]=i});
 const read=([t,l])=>{let p=0;return{t,l:l.split(",").map(w=>{const[n,c]=w.split("=");if(c)p=+c;if(!id[n])it_moved();return[id[n],Math.max(p,Math.ceil(cost(id[n])/2))]})}};
 const plain=it_THEME.map(read),comp=it_COMP.map(read),shops=new Narc((await ctx.file("a/2/8/2")).slice(),0,"a/2/8/2"),C=new Narc((await ctx.file("a/2/8/3")).slice(),0,"a/2/8/3"),n0=shops.n;
 if(n0!==104||C.n!==1||C.e(0)-C.o(0)!==104)it_moved();
 /* shop number + 6 = its file; 255 is the clerk whose stock grows with badges */
 const files=Object.keys(it_MART).map(Number),desk=files.map(f=>{const d=S.d,hit=[];for(let o=S.o(f);o+16<=S.e(f);o++)if(it_u16(d,o)===0x2a&&it_u16(d,o+2)===0x8000&&it_u16(d,o+6)===0x2a&&it_u16(d,o+8)===0x8001&&it_u16(d,o+12)===0x1c&&it_u16(d,o+14)===10110)hit.push([o+4,it_u16(d,o+4),it_u16(d,o+10)]);const b=hit.filter(h=>h[1]!==255);if(hit.length!==2||b.length!==1||b[0][2]!==1)it_moved();return b[0][0]});
 const theme=r.mix((mix?plain:plain.concat(comp)).slice()).slice(0,files.length),extra=r.mix(comp.flatMap(c=>c.l)),half=a=>r.mix(a.slice()).slice(0,Math.max(3,Math.ceil(a.length/2)));
 let tms=[];if(mix){const sold=new Set([397,619]);for(let i=0;i<n0;i++){const k=C.d[C.o(0)+i];for(let j=0;j<k;j++)sold.add(shops.u16(shops.o(i)+2*j))}
  const M=await ctx.R.narc("a/0/2/1"),mv=await it_tmMoves(ctx),fee=m=>{const o=M.o(m),p=M.d[o+3];return M.d[o+2]&&p>1?Math.max(5,Math.round(p*p/300))*1000:12000};
  tms=r.mix(mv.map((m,n)=>[it_item(n),fee(m),m]).filter(t=>!sold.has(t[0])))}
 const add=[],cnt=[...C.d.subarray(C.o(0),C.e(0))];log.push("== Second clerk in each town ==");
 files.forEach((f,k)=>{const th=theme[k],l=mix?half(th.l):th.l.slice(),t=mix?tms.splice(0,2):[];l.sort((a,b)=>a[1]-b[1]||a[0]-b[0]);if(mix)l.push(...extra.splice(0,2));l.push(...t);
  /* items, an end mark, then a price for each */
  const at=(l.length+2&~1)*2,b=new Uint8Array(at+4*l.length),v=new DataView(b.buffer);v.setUint16(2*l.length,0xffff,true);l.forEach((x,j)=>{v.setUint16(2*j,x[0],true);v.setUint32(at+4*j,x[1],true)});
  add.push(b);cnt.push(l.length);S.w16(desk[k],n0+k-6);log.push(it_MART[f]+" ("+th.t+"): "+l.map(x=>name[x[0]]+(x[2]?" "+mn[x[2]]:"")+" "+x[1]).join(", "))});
 log.push("");await ctx.put("a/2/8/2",it_pack(shops,new Map(),add));await ctx.put("a/2/8/3",it_pack(C,new Map([[0,Uint8Array.from(cnt)]])))}
