'use strict';
const E=window.PartyEngine;
const $=id=>document.getElementById(id);
const colors=['#55d9e8','#ffb35e','#ee83c0','#b1a7ff'];
const codes=['KeyA','KeyL','KeyQ','KeyP'],keyNames=['A','L','Q','P'];
const texts={
 en:{
 home:'‹ Feel Free',intro:'Five quick games. One device. You versus your friends.',players:'Players',choose:'Choose a game',deviceHint:'Put the phone on the table. Each player gets a color and their own touch button.',language:'Language',games:'Games',player:'Player',menu:'‹ Menu',backMenu:'Game menu',restart:'Restart',pause:'Pause',resume:'Resume',again:'Play again',ready:'Get ready!',go:'GO!',wait:'Wait…',round:'Round',wave:'Wave',time:'Time left',winner:'Winner',winners:'Winners',tie:'Tie!',paused:'Paused',pauseHint:'Continue when everybody is ready.',tap:'TAP',hold:'HOLD',jump:'JUMP',stop:'STOP',early:'Too early!',blocked:'Blocked!',hit:'Hit!',miss:'Missed!',cleared:'Cleared!',target:'Target',score:'Score',locked:'Recharge',energy:'Energy',result:'Round complete',everyone:'Everyone',noWinner:'No point this round',first:'First tap wins',waitNext:'Next round',signalWait:'Wait for green',signalGo:'Tap now!',signalRest:'Round finished',orbitAim:'Stop at the green zone',orbitRest:'Your points this round',meteorNext:'Meteor approaching',riverNext:'Obstacle approaching',countdownHint:'Keep a finger near your colored button.',
 turbo:'Turbo Tap',turboDesc:'Tap as fast as you can. Reach 60 or lead at 12 seconds.',turboHint:'Tap repeatedly — holding does not count.',
 signal:'Signal Dash',signalDesc:'Wait for green, then tap first. Early taps lose the round.',signalHint:'One point for the first valid tap. Seven rounds.',
 orbit:'Orbit Lock',orbitDesc:'Stop the moving marker in the green zone. Five precision rounds.',orbitHint:'Tap once each round, as close to the center of green as possible.',
 meteor:'Meteor Shield',meteorDesc:'Hold your shield at impact, then release to recharge.',meteorHint:'Hold only as the meteor arrives. Release to recharge energy.',
 river:'River Leap',riverDesc:'Jump over incoming obstacles. Clear as many as you can.',riverHint:'Tap just before an obstacle reaches your runner.'
 },
 cs:{
 home:'‹ Feel Free',intro:'Pět rychlých her. Jeden telefon. Ty proti kamarádům.',players:'Počet hráčů',choose:'Vyber hru',deviceHint:'Polož telefon na stůl. Každý hráč má svou barvu a vlastní dotykové tlačítko.',language:'Jazyk',games:'Hry',player:'Hráč',menu:'‹ Menu',backMenu:'Výběr her',restart:'Restartovat',pause:'Pauza',resume:'Pokračovat',again:'Hrát znovu',ready:'Připravte se!',go:'TEĎ!',wait:'Čekej…',round:'Kolo',wave:'Vlna',time:'Zbývá',winner:'Vítěz',winners:'Vítězové',tie:'Remíza!',paused:'Pozastaveno',pauseHint:'Pokračujte, až budou všichni připraveni.',tap:'KLEPEJ',hold:'DRŽ',jump:'SKOČ',stop:'STOP',early:'Příliš brzy!',blocked:'Odraženo!',hit:'Zásah!',miss:'Minuto!',cleared:'Přeskočeno!',target:'Cíl',score:'Skóre',locked:'Dobíjej',energy:'Energie',result:'Kolo dokončeno',everyone:'Všichni',noWinner:'Bez bodu v tomto kole',first:'První klepnutí vítězí',waitNext:'Další kolo',signalWait:'Počkej na zelenou',signalGo:'Klepni teď!',signalRest:'Kolo skončilo',orbitAim:'Zastav v zelené zóně',orbitRest:'Body za toto kolo',meteorNext:'Blíží se meteor',riverNext:'Blíží se překážka',countdownHint:'Připrav prst u svého barevného tlačítka.',
 turbo:'Turbo klepání',turboDesc:'Klepej co nejrychleji. Dosáhni 60 nebo veď po 12 sekundách.',turboHint:'Klepej opakovaně — držení se nepočítá.',
 signal:'Reakční sprint',signalDesc:'Počkej na zelenou a klepni první. Předčasné klepnutí znamená ztrátu kola.',signalHint:'Bod získá první správná reakce. Sedm kol.',
 orbit:'Přesný zásah',orbitDesc:'Zastav pohyblivý ukazatel v zelené zóně. Pět kol přesnosti.',orbitHint:'Klepni jednou za kolo, co nejblíže středu zelené zóny.',
 meteor:'Meteorický štít',meteorDesc:'Při dopadu drž štít, pak ho pusť a dobij energii.',meteorHint:'Drž jen při příletu meteoru. Pusť pro dobíjení energie.',
 river:'Skok přes řeku',riverDesc:'Přeskakuj blížící se překážky. Překonej jich co nejvíce.',riverHint:'Klepni těsně před tím, než překážka dorazí k běžci.'
 },
 de:{
 home:'‹ Feel Free',intro:'Fünf schnelle Spiele. Ein Gerät. Du gegen deine Freunde.',players:'Spieleranzahl',choose:'Spiel wählen',deviceHint:'Lege das Handy auf den Tisch. Jeder Spieler hat eine Farbe und eine eigene Touch-Taste.',language:'Sprache',games:'Spiele',player:'Spieler',menu:'‹ Menü',backMenu:'Spielauswahl',restart:'Neu starten',pause:'Pause',resume:'Fortsetzen',again:'Nochmal spielen',ready:'Bereit machen!',go:'LOS!',wait:'Warte…',round:'Runde',wave:'Welle',time:'Restzeit',winner:'Gewinner',winners:'Gewinner',tie:'Unentschieden!',paused:'Pausiert',pauseHint:'Spielt weiter, wenn alle bereit sind.',tap:'TIPPEN',hold:'HALTEN',jump:'SPRUNG',stop:'STOPP',early:'Zu früh!',blocked:'Abgewehrt!',hit:'Getroffen!',miss:'Verpasst!',cleared:'Übersprungen!',target:'Ziel',score:'Punkte',locked:'Aufladen',energy:'Energie',result:'Runde beendet',everyone:'Alle',noWinner:'Kein Punkt in dieser Runde',first:'Der erste Tipp gewinnt',waitNext:'Nächste Runde',signalWait:'Warte auf Grün',signalGo:'Jetzt tippen!',signalRest:'Runde beendet',orbitAim:'Stoppe in der grünen Zone',orbitRest:'Punkte dieser Runde',meteorNext:'Meteor nähert sich',riverNext:'Hindernis nähert sich',countdownHint:'Halte einen Finger an deiner farbigen Taste bereit.',
 turbo:'Turbo-Tippen',turboDesc:'Tippe so schnell wie möglich. Erreiche 60 oder führe nach 12 Sekunden.',turboHint:'Wiederholt tippen — Halten zählt nicht.',
 signal:'Reaktions-Sprint',signalDesc:'Warte auf Grün und tippe zuerst. Ein Frühstart kostet die Runde.',signalHint:'Ein Punkt für den ersten gültigen Tipp. Sieben Runden.',
 orbit:'Präzisions-Stopp',orbitDesc:'Stoppe die bewegte Markierung in der grünen Zone. Fünf Präzisionsrunden.',orbitHint:'Tippe einmal pro Runde, möglichst nah an der Mitte der grünen Zone.',
 meteor:'Meteor-Schild',meteorDesc:'Halte den Schild beim Einschlag und lade ihn danach wieder auf.',meteorHint:'Nur beim Einschlag halten. Zum Aufladen loslassen.',
 river:'Fluss-Sprung',riverDesc:'Springe über herannahende Hindernisse. Überwinde möglichst viele.',riverHint:'Tippe kurz bevor das Hindernis deinen Läufer erreicht.'
 }};
const metadata={turbo:{icon:'ϟ',color:'#b8ee7c',action:'tap'},signal:{icon:'●',color:'#55d9e8',action:'tap'},orbit:{icon:'◎',color:'#c6a9ff',action:'stop'},meteor:{icon:'✦',color:'#ffb35e',action:'hold'},river:{icon:'↗',color:'#ee83c0',action:'jump'}};
let language='en',count=2;
try{const stored=localStorage.getItem('feelfree.party.language')||localStorage.getItem('donausprint.language');if(Object.hasOwn(texts,stored))language=stored;const saved=Number(localStorage.getItem('feelfree.party.count'));if([2,3,4].includes(saved))count=saved;}catch{}
const t=k=>texts[language][k]??texts.en[k]??k;
const pname=i=>t('player')+' '+(i+1);
const setText=(el,value)=>{value=String(value);if(el.textContent!==value)el.textContent=value;};
let gameId='turbo',round=null,screen='lobby',phase='menu',countdown=0,previous=0,pausedFrom='play',pointerOwners=new Map(),keyOwners=new Set(),pads=[],savedScroll=0,renderWidth=0,renderHeight=0,overlayAction=null,raf=0;
const canvas=$('canvas'),ctx=canvas.getContext('2d');
const slotGroup=()=>E.slots(count);
function save(k,v){try{localStorage.setItem(k,v);}catch{}}
function setLanguage(next){if(!Object.hasOwn(texts,next))return;language=next;save('feelfree.party.language',language);document.documentElement.lang=language;$('language').value=language;document.querySelectorAll('[data-i18n]').forEach(n=>n.textContent=t(n.dataset.i18n));$('language').setAttribute('aria-label',t('language'));$('countPicker').setAttribute('aria-label',t('players'));$('gameList').setAttribute('aria-label',t('games'));$('resetBtn').title=t('restart');$('resetBtn').setAttribute('aria-label',t('restart'));$('pauseBtn').title=t('pause');$('pauseBtn').setAttribute('aria-label',t('pause'));renderLobby();}
function setCount(n){if(![2,3,4].includes(n))return;count=n;save('feelfree.party.count',String(n));renderLobby();}
function node(tag,cls,content){const e=document.createElement(tag);if(cls)e.className=cls;if(content!==undefined)e.textContent=content;return e;}
function renderLobby(){
 document.querySelectorAll('[data-count]').forEach(b=>b.setAttribute('aria-pressed',String(Number(b.dataset.count)===count)));
 $('playerLegend').style.setProperty('--count',count);
 $('playerLegend').replaceChildren(...Array.from({length:count},(_,i)=>{const chip=node('div','legend-chip');chip.style.setProperty('--pc',colors[i]);chip.append(node('span'),document.createTextNode(pname(i)));return chip;}));
 $('gameList').replaceChildren(...Object.entries(metadata).map(([id,m])=>{
  const card=node('button','game-card');card.type='button';card.dataset.game=id;card.style.setProperty('--gc',m.color);
  const icon=node('div','game-icon',m.icon);icon.setAttribute('aria-hidden','true');
  const content=node('div','game-copy');content.append(node('h3','',t(id)),node('p','',t(id+'Desc')));
  card.append(icon,content,node('span','game-arrow','›'));card.addEventListener('click',()=>start(id));return card;
 }));
}
function paintScore(pad,p){
 const score=String(p?.score??0);
 if(pad.score.textContent!==score)pad.score.textContent=score;
 const held=Boolean(p?.held);if(pad.button.dataset.held!==String(held))pad.button.dataset.held=String(held);
 const flash=p&&round.t<p.flashUntil?p.flash:'';if(pad.button.dataset.flash!==flash)pad.button.dataset.flash=flash;
}
function createPad(id){
 const b=node('button','pad');b.type='button';b.dataset.player=String(id);b.style.setProperty('--pc',colors[id]);b.setAttribute('aria-label',pname(id)+' · '+t(metadata[gameId].action));
 const face=node('div','pad-face'),name=node('span','pad-name',pname(id)),action=node('span','pad-action',t(metadata[gameId].action)),score=node('span','pad-score','0'),key=node('span','pad-key',keyNames[id]);
 face.append(name,action,score,key);b.append(face);
 b.addEventListener('pointerdown',event=>{
  if(event.pointerType==='mouse'&&event.button!==0)return;
  event.preventDefault();
  if(phase!=='play'||pointerOwners.has(event.pointerId))return;
  pointerOwners.set(event.pointerId,id);
  try{b.setPointerCapture(event.pointerId);}catch{}
  syncPlayerInput(id);updateUI();
 });
 for(const type of ['pointerup','pointercancel','lostpointercapture'])b.addEventListener(type,event=>endPointer(event.pointerId));
 b.addEventListener('contextmenu',e=>e.preventDefault());
 b.addEventListener('dragstart',e=>e.preventDefault());
 b.addEventListener('keydown',e=>{if((e.key===' '||e.key==='Enter')&&!e.repeat&&phase==='play'){e.preventDefault();keyOwners.add('pad:'+id);syncPlayerInput(id);}});
 b.addEventListener('keyup',e=>{if(e.key===' '||e.key==='Enter'){e.preventDefault();keyOwners.delete('pad:'+id);syncPlayerInput(id);}});
 pads[id]={button:b,score,action};return b;
}
function buildPads(){
 pads=[];const slots=slotGroup();
 for(const [name,ids] of Object.entries(slots)){const root=$(name+'Pads');root.style.setProperty('--slots',ids.length);root.replaceChildren(...ids.map(createPad));}
}
function endPointer(pointerId){const id=pointerOwners.get(pointerId);if(id===undefined)return;pointerOwners.delete(pointerId);syncPlayerInput(id);updateUI();}
function syncPlayerInput(id){
 if(!round||phase!=='play')return;
 const down=[...pointerOwners.values()].includes(id)||keyOwners.has(codes[id])||keyOwners.has('pad:'+id);
 if(down&&!round.players[id].held)E.press(round,id);else if(!down&&round.players[id].held)E.release(round,id);
 if(round.done)complete();
}
function clearInputs(){pointerOwners.clear();keyOwners.clear();E.releaseAll(round);for(const pad of pads)if(pad)pad.button.dataset.held='false';}
function lockPage(){
 savedScroll=window.scrollY||0;document.documentElement.classList.add('playing');document.body.classList.add('playing');$('lobby').hidden=true;$('game').hidden=false;screen='game';
}
function unlockPage(){
 document.documentElement.classList.remove('playing');document.body.classList.remove('playing');$('game').hidden=true;$('lobby').hidden=false;screen='lobby';window.scrollTo(0,savedScroll);
}
function start(id){
 if(!Object.hasOwn(metadata,id))return;
 if(screen==='lobby')lockPage();
 gameId=id;clearInputs();round=E.createRound(id,count);phase='countdown';countdown=3;previous=0;
 buildPads();$('activeTitle').textContent=t(id);$('actionHint').textContent=t(id+'Hint');$('pauseBtn').hidden=false;$('pauseBtn').textContent='Ⅱ';$('pauseBtn').setAttribute('aria-label',t('pause'));$('pauseBtn').title=t('pause');
 $('overlay').hidden=false;$('overlayTitle').textContent='3';$('overlayText').textContent=t('ready')+' '+t('countdownHint');$('overlayButtons').hidden=true;$('resultScores').hidden=true;
 fitCanvas();updateUI();draw();if(!raf)raf=requestAnimationFrame(loop);
}
function showMenu(){clearInputs();phase='menu';round=null;if(raf){cancelAnimationFrame(raf);raf=0;}unlockPage();$('overlay').hidden=true;}
function beginPlay(){phase='play';previous=0;$('overlay').hidden=true;clearInputs();updateUI();}
function pause(){
 if(screen!=='game')return;
 if(phase==='pause'){resume();return;}
 if(phase!=='play'&&phase!=='countdown')return;
 pausedFrom=phase;clearInputs();phase='pause';previous=0;
 $('overlay').hidden=false;$('overlayTitle').textContent=t('paused');$('overlayText').textContent=t('pauseHint');$('resultScores').hidden=true;$('overlayButtons').hidden=false;$('overlayPrimary').textContent=t('resume');overlayAction=resume;
 $('pauseBtn').textContent='▶';$('pauseBtn').title=t('resume');$('pauseBtn').setAttribute('aria-label',t('resume'));updateUI();
}
function resume(){
 if(phase!=='pause')return;phase=pausedFrom;clearInputs();previous=0;
 $('overlay').hidden=phase==='play';if(phase==='countdown'){$('overlayTitle').textContent=String(Math.ceil(countdown));$('overlayText').textContent=t('ready')+' '+t('countdownHint');$('overlayButtons').hidden=true;}
 $('pauseBtn').textContent='Ⅱ';$('pauseBtn').title=t('pause');$('pauseBtn').setAttribute('aria-label',t('pause'));updateUI();
}
function complete(){
 if(phase==='result')return;
 clearInputs();phase='result';const wins=E.winners(round),all=wins.length===count;
 $('overlay').hidden=false;$('overlayTitle').textContent=wins.length===1?t('winner')+': '+pname(wins[0]):t('tie');
 $('overlayText').textContent=wins.length>1&&!all?wins.map(pname).join(' · '):t('result');
 const results=$('resultScores');results.style.setProperty('--count',count);results.replaceChildren(...round.players.map(p=>{
  const item=node('div','result-chip');item.style.setProperty('--pc',colors[p.id]);item.append(node('span','',pname(p.id)),node('strong','',String(p.score)));return item;
 }));
 results.hidden=false;$('overlayButtons').hidden=false;$('overlayPrimary').textContent=t('again');overlayAction=()=>start(gameId);$('pauseBtn').hidden=true;updateUI();
}
function clockLabel(){
 if(gameId==='signal'||gameId==='orbit')return t('round')+' '+round.round+' / '+E.definitions[gameId].rounds;
 if(gameId==='meteor'||gameId==='river')return Math.min(round.wave+1,round.events.length)+' / '+round.events.length;
 return Math.max(0,Math.ceil(round.limit-round.t))+' s';
}
function statusLabel(){
 if(phase==='countdown')return t('ready');
 if(phase==='pause')return t('paused');
 if(phase==='result')return t('result');
 if(gameId==='signal')return t(round.phase==='wait'?'signalWait':round.phase==='go'?'signalGo':'signalRest');
 if(gameId==='orbit')return t(round.phase==='aim'?'orbitAim':'orbitRest');
 if(gameId==='meteor')return t('meteorNext');
 if(gameId==='river')return t('riverNext');
 return t('time');
}
function updateUI(){
 if(!round)return;
 setText($('statusText'),statusLabel());setText($('clockText'),clockLabel());
 for(const p of round.players){
  const pad=pads[p.id];if(!pad)continue;
  const disabled=String(phase!=='play');if(pad.button.getAttribute('aria-disabled')!==disabled)pad.button.setAttribute('aria-disabled',disabled);
  let action=t(metadata[gameId].action);
  if(gameId==='signal'&&p.falseStart&&round.phase!=='rest')action=t('early');
  if(gameId==='meteor'&&p.locked)action=t('locked');
  if(pad.action.textContent!==action)pad.action.textContent=action;
  paintScore(pad,p);
 }
}
function fitCanvas(){
 const bounds=$('canvasWrap').getBoundingClientRect();renderWidth=Math.max(1,bounds.width);renderHeight=Math.max(1,bounds.height);
 const scale=Math.min(2,window.devicePixelRatio||1);const w=Math.round(renderWidth*scale),h=Math.round(renderHeight*scale);
 if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h;}
 ctx.setTransform(scale,0,0,scale,0,0);
}
function rect(x,y,w,h,fill){if(w<=0||h<=0)return;ctx.fillStyle=fill;ctx.fillRect(x,y,w,h);}
function line(x1,y1,x2,y2,stroke,w=1){ctx.beginPath();ctx.moveTo(x1,y1);ctx.lineTo(x2,y2);ctx.strokeStyle=stroke;ctx.lineWidth=w;ctx.stroke();}
function circle(x,y,r,fill){ctx.beginPath();ctx.arc(x,y,Math.max(1,r),0,Math.PI*2);ctx.fillStyle=fill;ctx.fill();}
function label(value,x,y,size,fill='#dce8f9',align='center',weight=750){ctx.fillStyle=fill;ctx.font=weight+' '+Math.max(9,size)+'px system-ui, sans-serif';ctx.textAlign=align;ctx.textBaseline='middle';ctx.fillText(String(value),x,y);}
const laneBounds=(i,W,H,n)=>{const gap=3,pad=5,row=(H-2*pad-gap*(n-1))/n;return {x:pad,y:pad+i*(row+gap),w:W-2*pad,h:Math.max(10,row)};};
function drawLaneBase(b,p){
 rect(b.x,b.y,b.w,b.h,'#1c2a42');rect(b.x,b.y,4,b.h,colors[p.id]);
 const small=b.h<39;label(String(p.id+1),b.x+16,b.y+b.h/2,small?12:16,colors[p.id]);
 return {x:b.x+32,y:b.y+4,w:Math.max(20,b.w-42),h:Math.max(5,b.h-8)};
}
function drawTurbo(W,H){
 for(const p of round.players){
  const b=laneBounds(p.id,W,H,count),r=drawLaneBase(b,p),x=r.x+2,y=r.y+r.h*.5,ww=r.w-22;
  rect(x,y-r.h*.21,ww,r.h*.42,'#0e192c');
  for(let i=1;i<6;i++)line(x+ww*i/6,y-r.h*.19,x+ww*i/6,y+r.h*.19,'#40516b',1);
  rect(x,y-r.h*.21,ww*Math.min(1,p.score/E.definitions.turbo.goal),r.h*.42,colors[p.id]);
  circle(x+ww*Math.min(1,p.score/E.definitions.turbo.goal),y,Math.max(4,Math.min(10,r.h*.23)),colors[p.id]);
  label(p.score,x+ww+8,y,Math.min(15,r.h*.45),'#f4f7ff','left');
 }
}
function drawSignal(W,H){
 const go=round.phase==='go',rest=round.phase==='rest';
 const rowH=Math.min(38,H*.24),yStart=H-rowH-4,centerY=Math.max(18,yStart*.48);
 const radius=Math.min(48,W*.145,Math.max(12,yStart*.28));
 circle(W/2,centerY,radius+4,go?'#155e3c':rest?'#233657':'#69394c');
 circle(W/2,centerY,radius,go?'#9cf27c':rest?'#7194cf':'#f4839a');
 label(go?t('go'):rest?'✓':t('wait'),W/2,centerY,Math.min(25,radius*.53),go?'#112d18':'#142035');
 const gap=4,col=(W-gap*(count+1))/count;
 for(const p of round.players){
  const x=gap+p.id*(col+gap);
  const status=p.falseStart?t('early'):rest&&round.roundWinner===p.id?'+1':String(p.score);
  rect(x,yStart,col,rowH,p.falseStart?'#5c2944':'#22334e');rect(x,yStart,col,3,colors[p.id]);
  label(status,x+col/2,yStart+rowH*.56,Math.min(14,col*.15,rowH*.43),colors[p.id]);
 }
}
function drawOrbit(W,H){
 const marker=round.phase==='aim'?E.markerAt(round):0;
 for(const p of round.players){
  const b=laneBounds(p.id,W,H,count),r=drawLaneBase(b,p),x=r.x+2,y=r.y+r.h*.5,ww=r.w-8,hh=Math.max(8,Math.min(30,r.h*.56));
  rect(x,y-hh/2,ww,hh,'#0d192d');
  const target=round.target;
  rect(x+ww*(target-.085),y-hh/2,ww*.17,hh,'#418b62');line(x+ww*target,y-hh/2,x+ww*target,y+hh/2,'#b4ffc2',2);
  if(p.stopped!==null||round.phase==='aim'){
   const at=p.stopped??marker;line(x+ww*at,y-hh/2-3,x+ww*at,y+hh/2+3,colors[p.id],4);
  }
  if(p.gained!==null)label('+'+p.gained,x+ww*.5,y,Math.min(14,hh*.68),'#fff');
 }
}
function drawMeteor(W,H){
 const due=round.events[round.wave];
 for(const p of round.players){
  const b=laneBounds(p.id,W,H,count),r=drawLaneBase(b,p),x=r.x+6,y=r.y+r.h*.57,shipX=x+12,far=x+r.w-8;
  const energyW=Math.min(58,r.w*.24);rect(x,r.y,energyW,4,'#0c182b');rect(x,r.y,energyW*p.energy/100,4,p.locked?'#f68a9c':colors[p.id]);
  const radius=Math.max(4,Math.min(12,r.h*.22));
  circle(shipX,y,radius,colors[p.id]);
  if(p.held&&!p.locked){ctx.beginPath();ctx.arc(shipX,y,radius+4,-Math.PI/2,Math.PI/2);ctx.strokeStyle='#c9ffd5';ctx.lineWidth=3;ctx.stroke();}
  if(due!==undefined){
   const f=Math.min(1,Math.max(0,(due-round.t)/1.55)),mx=shipX+(far-shipX)*f;
   line(mx+7,y,Math.min(far+2,mx+24),y,'#fa9865',3);circle(mx,y,radius*.7,'#ffb35e');
  }
  if(round.t<p.flashUntil)label(p.flash==='good'?t('blocked'):t('hit'),x+r.w*.56,y,Math.min(14,r.h*.34),p.flash==='good'?'#adffac':'#ffa6b7');
 }
}
function drawRiver(W,H){
 const due=round.events[round.wave];
 for(const p of round.players){
  const b=laneBounds(p.id,W,H,count),r=drawLaneBase(b,p),x=r.x+6,ground=r.y+r.h*.81,runnerX=x+12,far=x+r.w-8,shift=E.jumpHeight(round,p)*r.h*.48;
  rect(x,ground,Math.max(1,r.w-4),Math.max(2,r.h*.12),'#45607d');
  const radius=Math.max(4,Math.min(10,r.h*.18));
  circle(runnerX,ground-radius-shift,radius,colors[p.id]);
  if(due!==undefined){const f=Math.min(1,Math.max(0,(due-round.t)/1.3)),ox=runnerX+(far-runnerX)*f;rect(ox-4,ground-r.h*.34,8,r.h*.34,'#e1ac6d');}
  if(round.t<p.flashUntil)label(p.flash==='good'?t('cleared'):t('miss'),x+r.w*.57,r.y+r.h*.22,Math.min(13,r.h*.34),p.flash==='good'?'#adffac':'#ffa6b7');
 }
}
function draw(){
 if(!round||screen!=='game')return;
 const W=renderWidth,H=renderHeight;if(W<2||H<2)return;
 rect(0,0,W,H,'#101c30');
 if(gameId==='turbo')drawTurbo(W,H);
 else if(gameId==='signal')drawSignal(W,H);
 else if(gameId==='orbit')drawOrbit(W,H);
 else if(gameId==='meteor')drawMeteor(W,H);
 else drawRiver(W,H);
}
function loop(ts){
 raf=0;if(screen!=='game')return;
 const dt=previous?Math.min(.1,(ts-previous)/1000):0;previous=ts;
 if(phase==='countdown'){countdown-=dt;if(countdown<=0)beginPlay();else setText($('overlayTitle'),Math.ceil(countdown));}
 else if(phase==='play'){E.advance(round,dt);if(round.done)complete();}
 updateUI();draw();if(screen==='game')raf=requestAnimationFrame(loop);
}
$('language').addEventListener('change',e=>setLanguage(e.target.value));
document.querySelectorAll('[data-count]').forEach(b=>b.addEventListener('click',()=>setCount(Number(b.dataset.count))));
$('leaveBtn').addEventListener('click',showMenu);$('resetBtn').addEventListener('click',()=>start(gameId));$('pauseBtn').addEventListener('click',pause);
$('overlayPrimary').addEventListener('click',()=>overlayAction?.());$('overlaySecondary').addEventListener('click',showMenu);
window.addEventListener('pointerup',e=>endPointer(e.pointerId));window.addEventListener('pointercancel',e=>endPointer(e.pointerId));
window.addEventListener('keydown',e=>{
 if(screen!=='game')return;
 if(e.code==='Escape'&&!e.repeat){e.preventDefault();if(phase==='pause')resume();else pause();return;}
 const id=codes.indexOf(e.code);
 if(id>=0&&id<count){e.preventDefault();if(!e.repeat&&phase==='play'){keyOwners.add(e.code);syncPlayerInput(id);updateUI();}}
});
window.addEventListener('keyup',e=>{const id=codes.indexOf(e.code);if(id>=0){keyOwners.delete(e.code);syncPlayerInput(id);updateUI();}});
window.addEventListener('blur',()=>{if(screen==='game'){clearInputs();if(phase==='play'||phase==='countdown')pause();}});
document.addEventListener('visibilitychange',()=>{if(document.hidden&&screen==='game'){clearInputs();pause();}});
window.addEventListener('resize',()=>{if(screen==='game'){fitCanvas();draw();}});
if(typeof ResizeObserver==='function')new ResizeObserver(()=>{if(screen==='game'){fitCanvas();draw();}}).observe($('canvasWrap'));
// The play surface deliberately consumes touch movement and browser gestures,
// including iOS Safari's gesture events. Menu scrolling and browser zoom remain normal.
document.addEventListener('touchmove',e=>{if(screen==='game'&&e.cancelable)e.preventDefault();},{passive:false});
for(const event of ['gesturestart','gesturechange','gestureend','contextmenu','selectstart','dragstart'])document.addEventListener(event,e=>{if(screen==='game'&&e.cancelable)e.preventDefault();},{passive:false});
setLanguage(language);
