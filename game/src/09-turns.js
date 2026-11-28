/* ================= TURNS ================= */
async function endTurn(){if(busy)return;busy=true;G.sel=null;G.sailing=false;picked.clear();render();const bz=$('#busy');bz.hidden=false;let i=G.order.indexOf(G.player),guard=0;
 while(guard++<80){i++;if(i>=G.order.length){bz.textContent='The month turns…';await newRound();i=0}const f=G.order[i];if(!G.fac[f]||!G.fac[f].alive)continue;
  if(isHuman(f)){G.player=f;startHumanTurn(f);break}
  bz.textContent=f==='reb'?'Independent lords and bandits stir…':`${FAC[f].name} is on the march…`;await sleep(10);G._moves=[];await aiTurn(f);const mv=G._moves;G._moves=null;
  if(SET.anim!=='off'&&mv.length){drawMap(null);await animMoves(mv)}
  if(!G.humans.some(h=>G.fac[h].alive))break}
 bz.hidden=true;busy=false;save();
 if(G.humans.filter(h=>G.fac[h].alive).length>1)await modal(`<div style="text-align:center">${shield(G.player,70)}<h2 style="margin-top:10px">${esc(FAC[G.player].name)}</h2><p>Pass the device to Player ${G.humans.indexOf(G.player)+1}. The map is hidden until they are ready.</p></div>`,[{t:'Begin my turn',v:1}],{opaque:true});
 render();await showSummary(G.player);await offerCrusade(G.player);await siegeChoices(G.player);checkEnd();render()}
async function siegeChoices(f){for(const p of G.p){if(G.over||p.o!==f||!p.siege||p.siege.f===f)continue;const bs=armiesAt(p.id,p.siege.f);if(!bs.length)continue;
 const mine=armiesAt(p.id,f),my=mine.reduce((t,x)=>t+astr(x),0)+p.gar.reduce((t,u)=>t+ustr(u),0),them=bs.reduce((t,x)=>t+astr(x),0),left=Math.max(0,siegeLen(p)-p.siege.t),e=eqOf(p),eqs=Object.entries(e).filter(([k,v])=>v).map(([k,v])=>SWORKS[k].n+(v>1?' ×'+v:'')).join(', ')||'none yet',wk2=(p.siege.works||[]).map(w=>SWORKS[w.k].n).join(', ');
 mvCentre(p.x,p.y);const v=await modal(`<h2>${esc(p.name)} is under siege</h2><div class="vs"><div><b>${shield(f,22)} Defenders</b><p>Strength ${fmt(my)}<br>${mine.length?`${mine.length} army and `:''}${p.gar.length} garrison units<br>Food for about ${left} month${left===1?'':'s'}</p></div><div><b>${shield(p.siege.f,22)} ${esc(FAC[p.siege.f].name)}</b><p>Strength ${fmt(them)}<br>Siege engines ready: ${esc(eqs)}${wk2?`<br>Building: ${esc(wk2)}`:''}<br>Besieging for ${p.siege.t} month${p.siege.t===1?'':'s'}</p></div></div>
  <p><b>Sally out</b> to fight the besiegers in the open before they finish their engines. <b>Hold the walls</b> to wait for them to assault (walls, towers and gates favour you) or for a relief army.</p>`,[{t:'Sally out',v:'sally',cls:'war'},{t:'Hold the walls',v:'hold'}]);
 if(v==='sally')await sallyOut(p,f)}}
async function sallyOut(p,f){let a=armiesAt(p.id,f).sort((x,y)=>astr(y)-astr(x))[0],temp=false;
 if(!a){if(!p.gar.length)return;a=newArmy(f,p.id,p.gar.map(u=>({...u})),null);p.gar=[];temp=true}
 busy=true;render();await runBattle(mkBattle('sally',a,p),{cancel:true});busy=false;
 if(temp&&G.armies.includes(a)){p.gar=a.u.filter(u=>u.n>=1);G.armies=G.armies.filter(x=>x!==a)}render()}
async function showSummary(f){const s=G.summary[f]||[];G.summary[f]=[];if(!SET.summary||!s.length)return;
 await modal(`<h2>${G.year}: since your last turn</h2><ul class="sumlist">${s.slice(-18).reverse().map(x=>`<li class="${x.c}">${esc(x.t)}</li>`).join('')}</ul>`,[{t:'To work',v:1}])}
function startHumanTurn(f){collect(f);missions(f)}
function collect(f){const n=net(f);G.fac[f].lastInc=incomeParts(f).tax+incomeParts(f).trade;G.gold[f]+=n;
 for(let z=0;z<3&&G.gold[f]<0&&net(f)<0;z++){const ar=G.armies.filter(a=>a.f===f).sort((x,y)=>y.u.length-x.u.length)[0];
  if(ar){let wi=-1,wc=-1;ar.u.forEach((u,i)=>{if(!U[u.t].gen&&U[u.t].up>wc){wc=U[u.t].up;wi=i}});if(wi>=0){const u=ar.u.splice(wi,1)[0];if(isHuman(f))log(`The treasury is empty: unpaid ${U[u.t].n} desert.`,'war',[f])}}}}
async function newRound(){G.turn++;G.month=((G.month||0)+1)%12;const yearly=G.month===0,qtr=G.month%3===0,SE=season(),sk=seasonOf(G.month);if(yearly)G.year++;if(G.plague>0)G.plague--;
 if(G.month===2||G.month===5||G.month===8||G.month===11)log(`${SE.n} begins. ${SE.d}`,'',G.humans);
 await events();
 for(const a of G.armies){resetMp(a);const p=G.p[a.p],home=p.o===a.f&&!p.siege;
  if(!home&&((sk==='winter'&&!fx(a.f,'winter'))||(sk==='summer'&&p.siege&&p.siege.f===a.f))){const r=sk==='winter'?.03:.01;a.u.forEach(u=>u.n=Math.max(1,Math.round(u.n*(1-r))));if(sk==='winter'&&isHuman(a.f)&&R()<.15)log(`Your army at ${p.name} suffers in the winter cold.`,'war',[a.f])}
  if(!home)continue;const r=(.12+.04*p.b.farm)*(has(genOf(a),'drill')?1.5:1)*(G.plague?.5:1)*(sk==='winter'?.5:1);a.u.forEach(u=>{if(!u.m)u.n=Math.min(umen(u.t),Math.round(u.n+umen(u.t)*r))});
  if(a.crus){a.crusIdle=(a.crusIdle||0)+1;if(a.crusIdle>3){a.crus=false;if(G.fac[a.f].stand!=null)G.fac[a.f].stand-=8;if(isHuman(a.f))log('Your army lingered at home and the court withdraws its mandate.','war',[a.f])}}}
 for(const p of G.p){p.conq=Math.max(0,p.conq-1);p.incite=Math.max(0,p.incite-1);p.sabo=Math.max(0,p.sabo-1);if(p.moodT>0)p.moodT--;
  if(p.q.length&&!p.siege){const q=p.q[0];q.turns--;if(q.turns<=0){p.q.shift();if(q.k==='convert'){p.type=p.type==='city'?'castle':'city';p.b.market=Math.min(p.b.market,maxLvl(p,'market'));p.b.stables=Math.min(p.b.stables,maxLvl(p,'stables'));if(isHuman(p.o))log(`${p.name} is now a ${p.type}.`,'good',[p.o])}else{p.b[q.k]=Math.max(p.b[q.k]||0,q.lv);if(isHuman(p.o))log(`${BLD[q.k].n} ${q.lv} completed in ${p.name}.`,'good',[p.o])}addTrait(governor(p),'builder',.1)}}
  if(p.o!=='reb'&&!p.siege&&p.train.length){for(const t0 of p.train){if(t0.startsWith('ship:')){const k=t0.slice(5);let fl=fleetAt(p.o,p.id);if(!fl){fl={id:G.nid++,f:p.o,p:p.id,s:[],mp:0};G.fleets.push(fl)}fl.s.push({t:k,hp:100});continue}
    const [t,aid]=t0.split('@');let a=aid?G.armies.find(x=>x.id===+aid&&x.p===p.id&&x.f===p.o&&x.u.length<20):null;if(!a)a=armiesAt(p.id,p.o).find(x=>x.u.length<20);if(!a){a=newArmy(p.o,p.id,[]);resetMp(a)}a.u.push(mu(t))}p.train=[]}
  if(p.o!=='reb')for(const t of avail(p.o,p))p.pool[t]=Math.min(poolCap(p,t),(p.pool[t]||0)+poolRate(p,t)*SE.pool);
  const o=p.o==='reb'?50:order(p);p.grow=(.6+.5*p.b.farm+(p.o==='reb'?0:TAX[G.fac[p.o].tax].g)+(o>70?.3:o<35?-.6:0)-(p.siege?2:0)-(tier(p)>=3?.3:0))*(SE.grow||0);p.pop=clamp(Math.round(p.pop*(1+p.grow/100*.5)),400,45000);
  if(qtr){const rr=p.o==='reb'?(p.rel.mus>50?'mus':p.rel.pag>50?'pag':p.rel.ort>50?'ort':'cat'):relOf(p.o);let amt=.8+1.2*p.b.church+G.agents.filter(g=>g.p===p.id&&g.t==='priest'&&relOf(g.f)===rr).reduce((s,g)=>s+2+g.lvl,0);
   const gv=governor(p);if(has(gv,'chaplain'))amt+=1;const others=Object.keys(p.rel).filter(k=>k!==rr),tot=others.reduce((s,k)=>s+p.rel[k],0);if(tot>0){const take=Math.min(tot,amt);for(const k of others)p.rel[k]-=take*p.rel[k]/tot;p.rel[rr]+=take}
   if((rr==='cat'||rr==='ort')&&R()<.025*(3-p.b.church))p.her=Math.min(40,p.her+8);p.her=Math.max(0,p.her-1-p.b.church-G.agents.filter(g=>g.p===p.id&&g.t==='priest').length*5)}
  if(!p.siege){p.gar.forEach(u=>u.n=Math.min(umen(u.t),Math.round(u.n+umen(u.t)*(p.o==='reb'?.15:.1))));if(G.turn%2===0){const m=garMissing(p);if(m)p.gar.push(mu(m,.3))}}}
 for(const rg in G.merc)for(const t of MERC[rg].u)G.merc[rg][t]=Math.min(2,(G.merc[rg][t]||0)+.1);
 for(const p of G.p){if(!p.siege)continue;const bs=armiesAt(p.id,p.siege.f);if(!bs.length||!atWar(p.siege.f,p.o)){p.siege=null;continue}const S=p.siege;S.t++;S.eq=S.eq||{lad:0,ram:0,cat:0,tower:0};S.works=S.works||[];
  const crews=Math.min(3,1+Math.floor(bs.reduce((t,a)=>t+a.u.length,0)/7));for(let i=0;i<Math.min(crews,S.works.length);i++)S.works[i].left--;
  for(const w of S.works.filter(w=>w.left<=0)){S.eq[w.k]=(S.eq[w.k]||0)+1;if(isHuman(S.f))log(`${SWORKS[w.k].n} completed at the siege of ${p.name}.`,'good',[S.f])}S.works=S.works.filter(w=>w.left>0);
  if(!isHuman(S.f))aiSiegeWorks(bs[0],p);
  if(S.t>=2){const k=sk==='winter'?.88:.92,starve=u=>u.n=Math.max(0,Math.round(u.n*k));p.gar.forEach(starve);armiesAt(p.id,p.o).forEach(a=>a.u.forEach(starve));p.gar=p.gar.filter(u=>u.n>=1);
   for(const a of armiesAt(p.id,p.o)){a.u=a.u.filter(u=>u.n>=1);const g=genOf(a);if(g&&!a.u.some(u=>u.t==='general'))die(g,'starved during the siege')}G.armies=G.armies.filter(a=>a.u.length)}
  const left=p.gar.length+armiesAt(p.id,p.o).length;
  if(S.t>=siegeLen(p)||!left){const f=S.f;log(`${p.name} surrenders after a ${S.t}-month siege.`,isHuman(f)?'good':isHuman(p.o)?'war':'',[f,p.o]);for(const a of bs)addTrait(genOf(a),'patient',S.t>=4?.5:0);for(const a of armiesAt(p.id,p.o))retreat(a,p.id);await capture(p,f,bs.sort((x,y)=>astr(y)-astr(x))[0])}}
 for(const p of G.p){if(p.o==='reb'||p.siege||armiesAt(p.id,p.o).length)continue;const o=order(p);
  if((o<22&&R()<(22-o)*.012)||(o<50&&R()<.004)){spawnRebels(p,o<22?'revolt':'brigands')}}
 if(yearly){for(const c of [...G.chars]){if(!c.alive)continue;c.age+=1;
  if(c.age>=55&&R()<(c.age-53)*.004){die(c,'has died of old age');continue}
  const a=commanding(c),gp=a&&G.p[a.p].o===c.f?G.p[a.p]:null;c.gov=gp?c.gov+1:0;if(gp){if(c.gov>=3)addTrait(c,'admin',.05);if(c.mgmt<2)addTrait(c,'corrupt',.02);addRet(c,.03)}
  if(!c.fam&&a){if(G.gold[c.f]<0)c.loyal-=1;if(G.fac[c.f].excom&&R()<.3)c.loyal-=1;if(c.loyal<=1&&R()<.3&&!FAC[c.f].ev&&c.f!=='reb')defect(c,a)}
  if(!c.fam||!G.fac[c.f].alive)continue;
  if(c.male&&c.sp&&c.age>=18&&c.age<=56&&R()<.12){const m=R()<.55;const ch=newChar(c.f,{fam:true,male:m,age:0,par:c.id});if(isHuman(c.f))log(`A ${m?'son':'daughter'}, ${ch.first}, is born to ${charName(c)}.`,'good',[c.f])}
  if(c.male&&!c.sp&&c.age>=18&&R()<.15){c.sp=pick(FAC[pick(FO)].lady);if(isHuman(c.f))log(`${charName(c)} has married ${c.sp}.`,'',[c.f])}
  if(!c.male&&!c.sp&&c.age>=24&&R()<.15)c.sp='a foreign noble';
  if(c.male&&c.age===16&&isHuman(c.f))log(`${charName(c)} has come of age and can lead an army.`,'good',[c.f])}
  FO.forEach(f=>{if(G.fac[f].alive)updRoles(f)})}
 for(const g of [...G.agents]){g.mp=3;const q=G.p[g.p];if(q.o!==g.f&&atWar(g.f,q.o)&&R()<.035-.005*g.lvl){G.agents=G.agents.filter(x=>x!==g);if(isHuman(g.f))log(`Your ${AG[g.t].n.toLowerCase()} ${g.name} was caught in ${q.name}.`,'war',[g.f])}
  if(g.t==='priest'&&relOf(g.f)==='cat'&&G.fac[g.f].stand!=null)G.fac[g.f].stand=Math.min(100,G.fac[g.f].stand+.1)}
 for(const x of G.fleets){x.mp=sk==='winter'?30:45;const p=G.p[x.p];if(p.o===x.f&&p.b.port)x.s.forEach(s=>s.hp=Math.min(100,s.hp+20))}
 if(R()<(sk==='winter'?.005:.02)){const cs=G.p.filter(p=>COAST[p.id]&&p.o!=='reb');if(cs.length){const p=pick(cs);G.fleets.push({id:G.nid++,f:'reb',p:p.id,s:[{t:'cog',hp:100},{t:'cog',hp:100}],mp:45});if(isHuman(p.o))log(`Pirates are raiding the coast of ${p.name}.`,'war',[p.o])}}
 updBlockades();if(qtr)pope();flavour();
 for(const f of realms()){const F=G.fac[f];if(F.rep!=null)F.rep+=(60-F.rep)*.02;if(F.noLine)F.noLine--}
 G.memory=G.memory.filter(m=>G.turn-m.turn<36)}
function flavour(){for(const [y,t] of FLAV_DATED)if(G.year>=y&&G.year<y+3&&!G.flav[y]){G.flav[y]=1;log('Chronicle: '+t,'flav',G.humans)}
 for(const h of G.humans){if(!G.fac[h].alive||R()>.07)continue;const ps=owned(h);if(!ps.length)continue;const p=pick(ps),k=G.chars.find(c=>c.f===h&&c.role==='king'&&c.alive),gs=G.chars.filter(c=>c.f===h&&c.alive&&c.male&&commanding(c)),g=gs.length?pick(gs):k;
  const [txt,fx]=pick(FLAV_RANDOM);if(/tuna/.test(txt)&&!COAST[p.id])continue;const t=txt.replace(/{p}/g,p.name).replace(/{g}/g,g?charName(g):'a local lord').replace(/{k}/g,k?charName(k):'the ruler');
  if(fx==='mood'){p.mood=4;p.moodT=6}else if(fx==='gold')G.gold[h]+=40;else if(fx==='cost')G.gold[h]-=50;else if(fx==='cheese'){G.gold[h]-=20;p.mood=3;p.moodT=4}else if(fx==='pope'&&G.fac[h].stand!=null)G.fac[h].stand=Math.max(0,G.fac[h].stand-1);
  log('Chronicle: '+t,'flav',[h])}}
function spawnRebels(p,kind){const n=kind==='revolt'?7:4+Math.floor(R()*3),pool=['militia','spear','spear','archer','hobilar','sword','xbow'];
 const a=newArmy('reb',p.id,Array.from({length:n},()=>mu(pick(pool),.8+R()*.2)));a.mp=0;
 if(!p.gar.length){const old=p.o;p.o='reb';p.gar=garTpl(p).map(t=>mu(t,.5));log(`${p.name} has fallen to ${kind==='revolt'?'an uprising (ikki)':'bandits'}!`,isHuman(old)?'war':'',[old]);G.armies=G.armies.filter(x=>x!==a);if(!owned(old).length)eliminate(old);else if(G.fac[old].cap===p.id)G.fac[old].cap=owned(old)[0].id}
 else{p.siege={f:'reb',t:0,eq:{lad:0,ram:0,cat:0,tower:0},works:[]};log(`${kind==='revolt'?'Peasants rise in an ikki':'Bandits appear'} in ${p.name} and besiege the town!`,isHuman(p.o)?'war':'',[p.o])}}
function defect(c,a){const old=c.f;a.f='reb';c.f='reb';const p=G.p[a.p];log(`${charName(c)} has turned traitor and raised the banner of revolt at ${p.name}!`,isHuman(old)?'war':'',[old]);
 if(p.o===old&&!p.siege)p.siege={f:'reb',t:0,eq:{lad:0,ram:0,cat:0,tower:0},works:[]}}

/* ---------- the court (shogunate), imperial mandates, missions, events ---------- */
function pope(){const cats=realms().filter(f=>relOf(f)==='cat'&&G.fac[f].stand!=null),P=G.pope;
 for(const f of cats){const F=G.fac[f];let d=Math.min(3,owned(f).reduce((s,p)=>s+p.b.church,0)*.15)+(50-F.stand)*.03;
  for(const o of cats)if(o!==f&&atWar(f,o)&&G.warBy[wk(f,o)]===f)d-=3;F.stand=clamp(F.stand+d,0,100);
  if(!F.excom&&F.stand<10){F.excom=true;log(`The court brands the ${FAC[f].name} enemies of the throne (chōteki)!`,isHuman(f)?'war':'')}else if(F.excom&&F.stand>35){F.excom=false;log(`The court pardons the ${FAC[f].name}.`,isHuman(f)?'good':'')}}
 if(P.crus){if(G.turn>=P.crus.endT){log(`The imperial mandate against ${G.p[P.crus.target].name} has lapsed.`);G.armies.forEach(a=>a.crus=false);P.crus=null}}
 else if(G.turn>=P.next&&cats.length&&G.p.find(p=>p.name==='Kyoto')){const cand=G.p.filter(p=>{const r=p.o==='reb'?(p.rel.mus>50?'mus':p.rel.pag>50?'pag':p.rel.ort>50?'ort':null):relOf(p.o);return(r==='mus'||r==='pag'||r==='ort'||(p.o!=='reb'&&G.fac[p.o].excom))&&ADJ[p.id].some(i=>cats.includes(G.p[i].o))});
  if(cand.length){const t=pick(cand);P.crus={target:t.id,endT:G.turn+36,ends:G.year+3,start:G.turn};P.next=G.turn+40;log(`The emperor issues a mandate (rinji) to punish ${t.name}!`,'good');
   for(const f of cats)if(!isHuman(f)&&!G.fac[f].excom&&R()<(G.fac[f].pers==='pious'?1:.5)){const a=G.armies.filter(x=>x.f===f&&genOf(x)&&x.u.length>=6&&G.p[x.p].o===f).sort((x,y)=>astr(y)-astr(x))[0];if(a){a.crus=true;a.crusIdle=0;G.fac[f].stand+=5}}}else P.next=G.turn+4}}
async function offerCrusade(f){const cr=G.pope.crus;if(!cr||relOf(f)!=='cat'||G.fac[f].excom||cr.asked&&cr.asked[f]||G.armies.some(a=>a.f===f&&a.crus))return;cr.asked=cr.asked||{};cr.asked[f]=1;
 const v=await modal(`<h2>An imperial mandate</h2><p>The emperor and the shogun call on loyal lords to punish <b>${esc(G.p[cr.target].name)}</b> by ${cr.ends}. An army under the mandate moves 3 further each turn, costs half upkeep, fights harder, and may cross other Shinbutsu lands. Taking the province earns 1,000 gold and great favour at court.</p>`,[{t:'Not now',v:0,cls:'ghost'},{t:'Accept the mandate',v:1}]);
 if(v)await joinCrusade(f)}
async function joinCrusade(f){const ar=G.armies.filter(a=>a.f===f&&genOf(a)&&G.p[a.p].o===f);if(!ar.length){await modal('<h2>No army ready</h2><p>The mandate needs an army led by a general, standing in your own lands.</p>',[{t:'OK',v:1}]);return}
 const v=await modal(`<h2>Choose the army for the mandate</h2><div class="cands">${ar.map((a,i)=>`<button class="cand" data-pick="${i}"><b>${esc(charName(genOf(a)))}</b> at ${esc(G.p[a.p].name)} · ${a.u.length} units</button>`).join('')}</div>`,[{t:'Cancel',v:-1,cls:'ghost'}],{picker:true});
 if(v>=0){ar[v].crus=true;ar[v].crusIdle=0;G.fac[f].stand=Math.min(100,G.fac[f].stand+5);log(`${charName(genOf(ar[v]))} marches under the imperial mandate.`,'good',[f]);render()}}
function endCrusade(f){const cr=G.pope.crus;const joined=G.armies.some(a=>a.f===f&&a.crus);log(`${FAC[f].name} has taken ${G.p[cr.target].name}. The imperial mandate is fulfilled!`,'good');
 if(joined&&G.fac[f].stand!=null){G.fac[f].stand=Math.min(100,G.fac[f].stand+25);G.gold[f]+=1000}G.armies.forEach(a=>a.crus=false);G.pope.crus=null}
function missions(f){const ms=G.missions[f]=G.missions[f]||[];
 for(const m of [...ms]){let ok=false;if(m.k==='take')ok=G.p[m.p].o===f;else if(m.k==='build')ok=G.p[m.p].o===f&&G.p[m.p].b[m.b]>=m.lv;else if(m.k==='trade')ok=!!G.trade[wk(f,m.o)];else if(m.k==='church')ok=G.p[m.p].o===f&&G.p[m.p].b.church>=m.lv;else if(m.k==='peace')ok=!atWar(f,m.o);else if(m.k==='merchant')ok=G.agents.some(g=>g.f===f&&g.t==='merchant'&&G.p[g.p].o!==f);
  if(ok){ms.splice(ms.indexOf(m),1);if(m.gold)G.gold[f]+=m.gold;if(m.stand&&G.fac[f].stand!=null)G.fac[f].stand=Math.min(100,G.fac[f].stand+m.stand);log(`Mission complete: ${m.txt}. Reward: ${m.rew}.`,'good',[f])}
  else if(G.turn>m.exp){ms.splice(ms.indexOf(m),1);if(m.pen&&G.fac[f].stand!=null){G.fac[f].stand-=m.pen;log(`You ignored the court: ${m.txt}. Court standing falls.`,'war',[f])}else log(`Mission expired: ${m.txt}.`,'',[f])}}
 if(ms.length>=3||R()>.45)return;const own=owned(f),cat=relOf(f)==='cat'&&G.fac[f].stand!=null,opts=[];
 const tg=G.p.filter(p=>p.o!==f&&atWar(f,p.o)&&ADJ[p.id].some(i=>G.p[i].o===f));if(tg.length){const p=pick(tg);opts.push({k:'take',p:p.id,txt:`Capture ${p.name}`,from:'Clan council',gold:600,rew:'600 gold',exp:G.turn+9})}
 const bp=pick(own);if(bp){const b=pick(['market','farm','church','walls','barracks'].filter(k=>bp.b[k]<maxLvl(bp,k)));if(b)opts.push({k:'build',p:bp.id,b,lv:bp.b[b]+1,txt:`Build ${BLD[b].n} ${bp.b[b]+1} in ${bp.name}`,from:'Clan council',gold:300,rew:'300 gold',exp:G.turn+9})}
 const tr=realms().filter(o=>o!==f&&o!=='reb'&&!FAC[o].ev&&!atWar(f,o)&&!G.trade[wk(f,o)]);if(tr.length){const o=pick(tr);opts.push({k:'trade',o,txt:`Sign a trade agreement with ${FAC[o].name}`,from:'Merchant guild (za)',gold:400,rew:'400 gold',exp:G.turn+9})}
 if(!G.agents.some(g=>g.f===f&&g.t==='merchant'))opts.push({k:'merchant',txt:'Have a merchant trading in foreign lands',from:'Merchant guild (za)',gold:400,rew:'400 gold',exp:G.turn+12});
 if(cat){const cp=own.find(p=>p.b.church<maxLvl(p,'church'));if(cp)opts.push({k:'church',p:cp.id,lv:cp.b.church+1,txt:`Build a temple in ${cp.name}`,from:'the court',stand:10,rew:'+10 court standing',exp:G.turn+9});
  const cw=realms().filter(o=>o!==f&&relOf(o)==='cat'&&atWar(f,o)&&o!=='reb'&&!FAC[o].ev);if(cw.length){const o=pick(cw);opts.push({k:'peace',o,txt:`Make peace with ${FAC[o].name}`,from:'the shogun',stand:15,pen:15,rew:'+15 court standing (−15 if ignored)',exp:G.turn+3})}}
 const m=pick(opts.filter(o=>!ms.some(x=>x.txt===o.txt)));if(m){m.until=G.year+(m.exp-G.turn)*2;ms.push(m);m.until=`${MONTHS[(G.month+(m.exp-G.turn))%12]} ${G.year+Math.floor((G.month+(m.exp-G.turn))/12)}`;log(`New mission from ${m.from}: ${m.txt}.`,'',[f])}}
function addFaction(f,cap,pers){if(!G.fac[f])G.fac[f]={alive:true,tax:1,cap,rel:FAC[f].rel,stand:null,rep:30,pers};G.fac[f].alive=true;G.fac[f].cap=cap;if(!G.order.includes(f))G.order.splice(G.order.length-1,0,f);if(G.gold[f]==null)G.gold[f]=2000;
 if(!G.chars.some(c=>c.f===f&&c.role==='king'))newChar(f,{fam:true,role:'king',age:40,sp:pick(FAC[f].lady)})}
function horde(f,pid,n,mix){const g=newChar(f,{fam:true,age:28+Math.floor(R()*15),perks:['fierce','horse',pick(['inspire','tactic','archer'])]});const a=newArmy(f,pid,Array.from({length:n},(_,i)=>mu(mix[i%mix.length])),g.id);resetMp(a);return a}
function seize(p,f){const old=p.o;for(const x of G.armies.filter(x=>x.p===p.id&&x.f!==f))retreat(x,p.id);p.o=f;p.siege=null;p.q=[];p.train=[];p.gar=garTpl(p).map(t=>mu(t,.5));if(old!=='reb'&&!owned(old).length)eliminate(old)}
async function events(){const E=G.ev,y=G.year,byName=n=>G.p.find(p=>p.name===n),tell=async(t,body)=>{log(t,'war');if(G.humans.some(h=>G.fac[h].alive))await modal(`<h2>${esc(t)}</h2><p>${body}</p>`,[{t:'Continue',v:1}])};
 // pestilence: smallpox and famine years recur through the period; once per campaign, at a random point after 1555
 if(!G.bd&&y>=1555&&R()<.012){G.bd=1;G.plague=8;for(const a of G.armies)a.u.forEach(u=>u.n=Math.max(1,Math.round(u.n*.82)));G.p.forEach(p=>{p.gar.forEach(u=>u.n=Math.max(1,Math.round(u.n*.82)));p.pop=Math.round(p.pop*.85)});await tell('Famine and smallpox','A failed harvest is followed by an outbreak of smallpox. Armies and towns lose many of their people, and trade suffers for months.')}
 if(y===1549&&!E.gun){E.gun=1;log('New era: teppō matchlocks are now made in Sakai, Kunitomo and Negoro. Teppō Ashigaru can be raised.','good')}
 if(y===1560&&!E.hiya){E.hiya=1;log('Fire-arrow batteries (bō-hiya) are now in use.','good')}if(y===1570&&!E.ozutsu){E.ozutsu=1;log('Great guns (ōzutsu) and armoured atakebune warships can now be built at level-3 barracks and ports.','good')}
 // the Nanban: Xavier at Kagoshima, Portuguese ships at Hirado and Funai
 if(!E.nanban&&y>=1549){E.nanban=y;const k={Satsuma:6,Hirado:18,Bungo:10,'Ōmura':12,Shimabara:10,'Suō':6,Hakata:5,Kyoto:2};for(const [n,v] of Object.entries(k)){const p=byName(n);if(p){p.rel.mus+=v;p.rel.cat=Math.max(0,p.rel.cat-v)}}
  const west=PDX.filter(d=>d[1]<132.2).map(d=>d[0]);for(const f of realms())if(owned(f).some(p=>west.includes(p.name)))G.fac[f].nw=true;
  await tell('The Nanban arrive','Francis Xavier has landed at Kagoshima, and Portuguese ships trade at Hirado and Funai. Christian converts (Kirishitan) appear in Kyushu, and lords with western ports gain rich new trade.')}
 // the Ainu war of 1550, ended by Kakizaki Suehiro's peace of 1551
 if(!E.ain&&y>=1550&&y<1551){E.ain=y;const ps=['Oshamambe','Iburi','Ishikari'].map(byName).filter(p=>p&&p.o==='reb');if(ps.length){addFaction('ain',ps[0].id,'aggressive');for(const p of ps)seize(p,'ain');for(let i=0;i<2;i++)horde('ain',ps[i%ps.length].id,8,['ainuarch','ainuwar','ainuarch']);
  await tell('War in Ezo','Ainu chiefs have risen against the Wajin traders and their forts on the Oshima peninsula. Their war bands are at war with everyone.')}}
 if(E.ain&&!E.ainGone&&y>=1551&&G.fac.ain&&G.fac.ain.alive&&R()<.25){E.ainGone=1;for(const p of owned('ain'))p.o='reb';G.armies=G.armies.filter(a=>a.f!=='ain');G.fac.ain.alive=false;log('Kakizaki Suehiro and the Ainu chiefs agree a peace: tribute for trade. The war bands go home.','good')}
 // the great age of the wako pirates (1550s), ended by Hideyoshi's edict of 1588
 if(!E.wak&&y>=1552){E.wak=y;const ps=['Gotō','Iki','Tsushima'].map(byName).filter(p=>p&&!isHuman(p.o));if(ps.length){addFaction('wak',ps[0].id,'aggressive');for(const p of ps)seize(p,'wak');for(let i=0;i<3;i++)horde('wak',ps[i%ps.length].id,9,['wako','wakoarch','wako']);
  await tell('The Wakō descend','Pirate fleets under the merchant-captain Wang Zhi have seized islands off Kyushu and raid every coast. They are at war with everyone.')}}
 if(E.wak&&!E.wakGone&&y>=1588&&G.fac.wak&&G.fac.wak.alive){E.wakGone=1;for(const p of owned('wak'))p.o='reb';G.armies=G.armies.filter(a=>a.f!=='wak');G.fac.wak.alive=false;log('An edict against piracy closes the ports to the Wakō. The pirate bands melt away.','good')}
 // Kawanakajima: Takeda and Uesugi fight over northern Shinano from 1553
 if(!E.kawa&&y>=1553){E.kawa=1;if(G.fac.tak.alive&&G.fac.ues.alive&&!atWar('tak','ues')){G.war[wk('tak','ues')]=G.turn;G.warBy[wk('tak','ues')]='tak';delete G.trade[wk('tak','ues')];delete G.ally[wk('tak','ues')];await tell('Kawanakajima','Murakami Yoshikiyo, driven from northern Shinano, begs the lord of Echigo for help. Takeda and Uesugi are at war.')}}
 // the Ishiyama Hongan-ji war, 1570
 if(!E.ishi&&y>=1570){E.ishi=1;if(G.fac.oda.alive&&G.fac.ikk.alive&&!atWar('oda','ikk')&&owned('oda').length>=6){G.war[wk('oda','ikk')]=G.turn;G.warBy[wk('oda','ikk')]='ikk';delete G.trade[wk('oda','ikk')];delete G.ally[wk('oda','ikk')];await tell('The Ishiyama war','The abbot of the Hongan-ji calls on every believer to resist the Oda. The Ikkō-ikki are at war with Nobunaga.')}}
 // Honno-ji, 1582
 if(!E.ake&&y>=1582){E.ake=y;const k=G.chars.find(c=>c.f==='oda'&&c.role==='king'&&c.alive),base=['Tamba','Kyoto','Kannonji','Mino','Owari'].map(byName).find(p=>p&&p.o==='oda');
  if(G.fac.oda.alive&&owned('oda').length>=8&&k&&base){addFaction('ake',base.id,'aggressive');seize(base,'ake');for(let i=0;i<2;i++)horde('ake',base.id,12,EVREC.ake);G.war[wk('ake','oda')]=G.turn;G.warBy[wk('ake','oda')]='ake';die(k,'is betrayed by his general Akechi Mitsuhide and dies in the flames of the Honnō-ji');
   await tell('The enemy is at Honnō-ji!','One of the Oda generals has turned his army on his lord. '+esc(base.name)+' has fallen to the Akechi, and the Oda must find a new head.')}}}
function checkEnd(){if(!G)return;
 for(const h of G.humans){if(G.fac[h].alive&&!owned(h).length)eliminate(h)}
 if(!G.humans.some(h=>G.fac[h].alive)){try{localStorage.removeItem('cq_save1')}catch(e){}modal(`<h2>The clan has fallen</h2><p>No human clan survives in ${G.year}. The chroniclers will remember you.</p>`,[{t:'Return to menu',v:1}]).then(showMenu);return}
 if(!G.fac[G.player].alive&&!busy){endTurn();return}
 for(const h of G.humans){if(!G.fac[h].alive||G.won[h])continue;const np=owned(h).length,rivals=FO.filter(f=>f!==h&&G.fac[f].alive).length,gs=goalState(h);
  if((np>=G.target&&gs.every(g=>g.ok))||!rivals){G.won[h]=1;AU.sfx('cheer');modal(`<h2>Victory for ${esc(FAC[h].name)}!</h2><p>By ${G.year} the ${esc(FAC[h].name)} hold ${np} provinces, including every one they set out to win. The realm under heaven (tenka) is theirs.</p>`,[{t:'Keep playing',v:1}]);return}}
 if(G.year>1615&&!G.over){G.over=1;const rank=FO.filter(f=>G.fac[f].alive).map(f=>[f,owned(f).length]).sort((x,y)=>y[1]-x[1]);
  modal(`<h2>The year 1615</h2><p>With the fall of Osaka the Warring States period ends. Final standing by provinces:</p><ol>${rank.map(([f,n])=>`<li>${esc(FAC[f].name)}${isHuman(f)?' (human)':''}: ${n}</li>`).join('')}</ol>`,[{t:'Keep playing',v:1}])}}
function help(){return modal(`<h2>How to play</h2>
 <p><b>The map.</b> Japan in the Sengoku period, from Ezo (southern Hokkaido) to Tanegashima, in 131 provinces grouped by the old circuits: the Kinai, Tōkaidō, Tōsandō, Hokurikudō, San’indō, San’yōdō, Nankaidō and Saikaidō. Large provinces such as Mutsu, Echigo and Shinano are split by castle district; the old province name shows in italics under the label. Drag the map or use WASD / arrow keys to move; mouse wheel, pinch or + and − to zoom; ⤢ shows the whole map. Narrow straits (Kanmon, Akashi, Naruto, the mouth of Edo bay, Tsugaru) can be marched across; Sado, Oki, Tsushima, Iki and Gotō need ships.</p>
 <p><b>Campaign.</b> Each turn is one month. Seasons matter: armies march further in summer and crawl and freeze in enemy land in winter; spring refills troop pools; autumn brings the rice harvest. <b>Mouse:</b> left-click selects (or deselects) an army banner, fleet, agent or province. With one of your armies, fleets or agents selected, right-click a province to order it there; a box asks you to confirm (turn this off in Settings). Gold stripes show where an army can march this turn, red stripes what it can attack. On touch screens, tap to select, then tap a destination and confirm. Armies need commanders: hire a retainer (random traits) or appoint a member of your clan.</p>
 <p><b>Clans.</b> Fourteen clans can be played. Each has a clan perk (shown on the start screen and in the clan panel) and two or three units only it can raise, such as the Takeda cavalry, the Oda long spears and gunners, the Shimazu teppō or the Ikkō warrior monks. Some arrive with history: teppō from 1549, great guns from 1570.</p>
 <p><b>Building and recruiting.</b> Queue up to three buildings per province; each level takes months. Settlement size limits building levels. Garrisons grow with the town’s size, walls, barracks, stables and garrison quarters. An army with a commander can recruit straight into its ranks, take soldiers from the garrison or leave units behind. Mercenaries (rōnin, Saika gunners, Iga shinobi, sōhei, pirates, Ainu archers) can be hired instantly by an army in their home region.</p>
 <p><b>Armies.</b> Armies do not merge on their own when they meet: use <i>Merge with…</i> or <i>Move picked to…</i> in the army panel. <i>Merge depleted units</i> folds half-empty units of the same type into fuller ones; <i>Refill</i> pays gold to bring units straight back to full strength in your own or allied land. Before a battle you see the weather and can <i>Wait</i> up to twice for different conditions. When you take a castle you can occupy it, loot and occupy, loot and withdraw, or sack it (every building drops a level). When one of your castles is besieged you are asked whether to sally out or hold the walls.</p>
 <p><b>Sieges.</b> Laying siege opens the siege works: spend gold and months building ladders, battering rams, catapults and seirō towers while the defenders starve. In the assault, push rams to the gate and towers to the walls; catapults and guns batter the walls. Defenders can sally, neighbours can relieve.</p>
 <p><b>Clan and court.</b> Taxes, religion, sectarian unrest, garrisons, governors and temples drive public order; low order brings uprisings and bandits. Shinbutsu clans have <i>court standing</i> with the shogun and the imperial court in Kyoto: temples and missions raise it; wars on fellow Shinbutsu lords lower it, and a clan that falls too low is branded an enemy of the court (chōteki). From time to time the court issues an imperial mandate to punish a rebel, Ikkō or Kirishitan province; taking it pays well. Marching into Kyoto (jōraku) earns great standing. Diplomacy covers trade, alliances, military access, vassals, tribute and marriages; AI clans remember broken promises. Fleets blockade, fight and carry armies. History intrudes: the Nanban and Kirishitan (1549), the Ainu war in Ezo, the Wakō pirates, Kawanakajima (1553), the Ishiyama war (1570) and Honnō-ji (1582).</p>
 <p><b>Battles.</b> Press <b>P</b> to pause; you can still select units and give every kind of order while paused. Hold <b>Space</b> (or toggle Plans) to show each unit's formation, its destination and facing, and who it is ordered to attack. Speeds: ½×, 1×, 2×, 4×. <b>Mouse:</b> left-click or drag a box to select, right-click to move or attack, right-drag to draw a line (on touch screens, tap to select and tap again to order). <b>Groups:</b> select units and press <i>Group</i> (G) or Ctrl+1–9; press the number to reselect, and clicking any member selects the whole group. <i>Keep formation</i> makes a group move as one block at the pace of its slowest unit. <b>Sieges:</b> catapults and guns need at most five hits to bring down a wall section or the gate; breaches are marked on the field and minimap, and B jumps to the latest breach. <b>Tooltips:</b> hover over a unit or its card to see its current attack, defence, morale, range and every bonus (▲) or penalty (▼) acting on it. <b>AI command:</b> press <i>AI commands army</i> to let the AI general fight the whole battle for you, or select units and press <i>AI takes selected</i> (key I). <b>Night battles</b> are fought by torchlight: enemies outside your torches show only as distant lights. Abilities: bamboo palisades (stakes), fire arrows, brace, spear wall, guard, rally and war cry. Hills block sight; woods hide; weather matters, and rain soaks the matchlocks.</p>
 <p><b>Custom battles.</b> From the start screen, set up any field battle, river crossing or siege: choose two clans, funds, terrain, weather, season and era, buy each army unit by unit, then fight the AI or a friend on the same device.</p>`,[{t:'Got it',v:1}])}
function save(){try{localStorage.setItem('cq_save1',JSON.stringify(G))}catch(e){}}
function loadSave(){try{const s=localStorage.getItem('cq_save1');const g=s?JSON.parse(s):null;return g&&g.p&&g.p.length===PD.length?g:null}catch(e){return null}}

/* ================= DIPLOMATIC STATE ================= */
function memory(v,by,kind,amt){G.memory.push({v,by,kind,amt,turn:G.turn})}
function repAdj(f,d){const F=G.fac[f];if(!F||F.rep==null)return;const k=G.chars.find(c=>c.f===f&&c.role==='king'&&c.alive);F.rep=clamp(F.rep+d*(d>0&&has(k,'chronicler')?1.5:1),0,100)}
function adjAtt(a,b,d){const k=wk(a,b);G.attB[k]=clamp((G.attB[k]||0)+d,-60,60)}
function att(f,o){if(o==='reb'||hostileAlways(o)||hostileAlways(f))return-100;const k=wk(f,o);let v=(G.attB[k]||0)+(G.trade[k]?15:0)+(G.ally[k]?25:0)+(G.marr[k]?20:0)+(relOf(f)===relOf(o)?10:-5)-(atWar(f,o)?40:0);
 if(owned(f).some(p=>ADJ[p.id].some(i=>G.p[i].o===o)))v-=5;for(const m of G.memory)if(m.v===f&&m.by===o)v-=m.amt*(1-(G.turn-m.turn)/12);
 v+=((G.fac[o].rep??60)-60)*.4;if(G.fac[o].excom&&relOf(f)==='cat')v-=15;return clamp(Math.round(v),-100,100)}
const attLabel=v=>v<-50?'Hostile':v<-15?'Unfriendly':v<15?'Neutral':v<50?'Friendly':'Warm';
function declareWar(f,o,silent){const k=wk(f,o);if(G.ally[k]){delete G.ally[k];repAdj(f,-25);memory(o,f,'betrayal',40)}else if(G.peaceAt[k]&&G.turn-G.peaceAt[k]<5){repAdj(f,-15);memory(o,f,'broken peace',25)}
 if(G.vassal[o]===f||G.vassal[f]===o){delete G.vassal[o];delete G.vassal[f]}
 G.war[k]=G.turn;G.warBy[k]=f;delete G.trade[k];delete G.access[f+'>'+o];delete G.access[o+'>'+f];
 log(`${FAC[f].name} declares war on ${FAC[o].name}!`,isHuman(o)||isHuman(f)?'war':'');
 if(silent)return;for(const x of realms())if(x!==f&&x!==o&&isAlly(x,o)&&!atWar(x,f)){if(isHuman(x))log(`Your ally ${FAC[o].name} has been attacked by ${FAC[f].name}.`,'war',[x]);else if(R()<.45+att(x,o)/150){declareWar(x,f,true);log(`${FAC[x].name} honours its alliance and joins the war.`)}}
 for(const [v,ov] of Object.entries(G.vassal))if(ov===o&&v!==f&&!atWar(v,f))declareWar(v,f,true)}
function makePeace(a,b){const k=wk(a,b);delete G.war[k];G.peaceAt[k]=G.turn;delete G.warBy[k]}

