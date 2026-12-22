/* Changes to the game's own code: no level cap, no party-wide Exp., forgettable HMs.
   Each one checks the exact original bytes first and stops if anything differs. */
const cd_hex=s=>Uint8Array.from(s.match(/../g),x=>parseInt(x,16));
const cd_is=(d,at,s)=>{const b=cd_hex(s);return at+b.length<=d.length&&b.every((x,i)=>d[at+i]===x)};
const cd_crc=(d,a,b)=>{let c=-1;for(let i=a;i<b;i++){c^=d[i];for(let k=0;k<8;k++)c=c&1?c>>>1^0xedb88320:c>>>1}return~c>>>0};
const cd_stop=x=>{throw new Say(x+" can't be changed in this version of the game. Turn that option off and try again.")};
/* Exp. sharing, rewritten for overlay 167 at 0x021AEE70. Half goes to living holders of an Exp. Share, if there are any;
   the rest is split between the living Pokemon that took part. Nobody else gets any. */
const cd_EXP="002700240998844206d20198210000f059f83f180134f5e70026002402980df0b9fb84420fd2029821000df0b7fb010000988068eef7b4f90cf05efa002800d101360134eae70a9c002003900490002f05d06008241a390000f055f80390002e04d02000310000f04ef8049000270998874263d20198390000f02ff800281fd00600002405940cf023fad82800d1039c30000bf09dfe060002980df07bfb059981420ad202980df079fbb04203d0059901310591f0e7049824180c2078432c500137d4e708b500f008f8002804d00cf0fff9d8384142484108bd10b5eef7d2fa04000ed00cf008fa00280ad120000cf071f84c2100226df6c7fe002801d1200010bd002010bd08b5def676ec002800d1012008bd";
async function applyCode(ctx){const{O,log}=ctx,on=x=>!!x&&x!=="0";if(!on(O.nocap)&&!on(O.noexp)&&!on(O.hmforget))return;
 if(on(O.nocap)||on(O.hmforget)){const d=(await ctx.code("arm9")).slice();
  /* 0x02215714 returns the current cap; 0 is the hack's own answer for "no cap" */
  if(on(O.nocap)){const at=0xb3254;if(!cd_is(d,at,"0c4b10b51c880c4b1b68002b02d0d8690028")||!cd_is(d,0xb3334,"0f151c22262d353a4a"))cd_stop("The level cap");d.set(cd_hex("00207047"),at);await ctx.putCode("arm9",d);log.push("No badge level cap: Pokémon can reach level 100.","")}
  /* 0x02036000 is asked "is this move locked?" by the summary and battle screens; the hack already always answers no */
  if(on(O.hmforget)){if(!cd_is(d,0x32000,"002070471847c046"))cd_stop("Forgetting HM moves");log.push("HM moves can be forgotten (Boundless Black 2 already allows this).","")}}
 if(on(O.noexp)){const d=(await ctx.code(167)).slice(),at=0x155b0,end=0x156ec;if(d.length<end||cd_crc(d,at,end)!==0xb09f6bb6)cd_stop("Exp. sharing");d.set(cd_hex(cd_EXP),at);await ctx.putCode(167,d);log.push("Only Pokémon that took part in a battle, or hold an Exp. Share, gain Exp.","")}}
