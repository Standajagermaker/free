/* Original local multiplayer rules; no networking or dependencies. */
(function(root,factory){const engine=factory();if(typeof module==='object'&&module.exports)module.exports=engine;else root.PartyEngine=engine;})(typeof globalThis!=='undefined'?globalThis:this,function(){
'use strict';
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const definitions={
 turbo:{seconds:12,goal:60},
 signal:{rounds:7},
 orbit:{rounds:5},
 meteor:{waves:10},
 river:{waves:10}
};
function createRound(game,count,random=Math.random){
 if(!Object.hasOwn(definitions,game)||![2,3,4].includes(count))throw new Error('Invalid game or player count');
 const s={game,count,random,t:0,done:false,limit:0,phase:'active',round:1,phaseAt:0,deadline:0,wave:0,events:[],players:Array.from({length:count},(_,id)=>({id,score:0,held:false,falseStart:false,locked:false,stopped:null,gained:0,energy:100,jumpStart:-Infinity,flashUntil:0,flash:''}))};
 if(game==='turbo')s.limit=definitions.turbo.seconds;
 if(game==='signal')beginSignal(s);
 if(game==='orbit')beginOrbit(s);
 if(game==='meteor'||game==='river'){
  let time=2;
  for(let i=0;i<definitions[game].waves;i++){s.events.push(time);time+=game==='meteor'?1.65+random()*.85:1.55+random()*.85;}
  s.limit=s.events.at(-1)+.65;
 }
 return s;
}
function beginSignal(s){
 s.phase='wait';s.phaseAt=s.t;s.deadline=s.t+.9+s.random()*2.2;s.roundWinner=null;
 for(const p of s.players){p.falseStart=false;p.gained=0;}
}
function resolveSignal(s,winner){
 if(s.phase==='rest'||s.done)return;
 s.roundWinner=winner;s.phase='rest';s.phaseAt=s.t;s.deadline=s.t+.85;
 if(winner!==null){const p=s.players[winner];p.score++;p.gained=1;p.flash='good';p.flashUntil=s.deadline;}
}
function beginOrbit(s){
 s.phase='aim';s.phaseAt=s.t;s.deadline=s.t+5.25;s.target=.2+s.random()*.6;s.period=1.65+s.random()*.55;
 for(const p of s.players){p.stopped=null;p.gained=null;}
}
function markerAt(s){const p=((s.t-s.phaseAt)/s.period)%2;return p<=1?p:2-p;}
function resolveOrbit(s){s.phase='rest';s.deadline=s.t+.9;for(const p of s.players)if(p.stopped===null)p.gained=0;}
function press(s,id){
 const p=s.players[id];if(s.done||!p||p.held)return false;
 p.held=true;
 if(s.game==='turbo'){p.score++;p.flash='good';p.flashUntil=s.t+.11;if(p.score>=definitions.turbo.goal)s.done=true;return true;}
 if(s.game==='signal'){
  if(s.phase==='wait'){p.falseStart=true;p.flash='bad';p.flashUntil=s.deadline;if(s.players.every(q=>q.falseStart))resolveSignal(s,null);}
  else if(s.phase==='go'&&!p.falseStart)resolveSignal(s,id);
  return true;
 }
 if(s.game==='orbit'){
  if(s.phase==='aim'&&p.stopped===null){
   p.stopped=markerAt(s);p.gained=Math.max(0,100-Math.round(Math.abs(p.stopped-s.target)*250));
   p.score+=p.gained;p.flash=p.gained>=75?'good':'bad';p.flashUntil=s.t+.5;
   if(s.players.every(q=>q.stopped!==null))resolveOrbit(s);
  }return true;
 }
 if(s.game==='river'&&s.t-p.jumpStart>=.76){p.jumpStart=s.t;return true;}
 return true;
}
function release(s,id){const p=s?.players[id];if(p)p.held=false;}
function releaseAll(s){if(s)for(const p of s.players)p.held=false;}
function energyStep(s,dt){
 for(const p of s.players){
  if(p.held&&!p.locked){p.energy=clamp(p.energy-39*dt,0,100);if(p.energy<=.001){p.energy=0;p.locked=true;}}
  else if(!p.held){p.energy=clamp(p.energy+29*dt,0,100);if(p.energy>=15)p.locked=false;}
 }
}
function jumpHeight(s,p){const age=s.t-p.jumpStart;return age>=0&&age<.76?Math.sin(Math.PI*age/.76):0;}
function impact(s){
 for(const p of s.players){
  const success=s.game==='meteor'?(p.held&&!p.locked&&p.energy>=8):jumpHeight(s,p)>=.53;
  if(success){p.score++;if(s.game==='meteor'){p.energy=Math.max(0,p.energy-8);if(p.energy===0)p.locked=true;}}
  p.flash=success?'good':'bad';p.flashUntil=s.t+.55;
 }
 s.wave++;
}
function advance(s,dt){
 if(s.done||!Number.isFinite(dt)||dt<=0)return;
 const end=s.t+Math.min(dt,10);
 if(s.game==='turbo'){s.t=Math.min(end,s.limit);if(s.t>=s.limit)s.done=true;return;}
 if(s.game==='signal'||s.game==='orbit'){
  while(!s.done&&s.deadline<=end){
   s.t=s.deadline;
   if(s.game==='signal'){
    if(s.phase==='wait'){s.phase='go';s.phaseAt=s.t;s.deadline=s.t+1.55;}
    else if(s.phase==='go')resolveSignal(s,null);
    else if(s.round>=definitions.signal.rounds)s.done=true;
    else{s.round++;beginSignal(s);}
   }else{
    if(s.phase==='aim')resolveOrbit(s);
    else if(s.round>=definitions.orbit.rounds)s.done=true;
    else{s.round++;beginOrbit(s);}
   }
  }
  if(!s.done)s.t=end;
  return;
 }
 while(s.wave<s.events.length&&s.events[s.wave]<=end){
  const next=s.events[s.wave];
  if(s.game==='meteor')energyStep(s,next-s.t);
  s.t=next;impact(s);
 }
 const stop=Math.min(end,s.limit);
 if(s.game==='meteor')energyStep(s,Math.max(0,stop-s.t));
 s.t=stop;if(s.t>=s.limit)s.done=true;
}
function winners(s){
 const best=Math.max(...s.players.map(p=>p.score));
 return s.players.filter(p=>p.score===best).map(p=>p.id);
}
function slots(count){return count===2?{top:[1],bottom:[0]}:count===3?{top:[2],bottom:[0,1]}:{top:[2,3],bottom:[0,1]};}
return {definitions,createRound,press,release,releaseAll,advance,markerAt,jumpHeight,winners,slots};
});
