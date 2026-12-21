import {makeGame,levelType,neighbors,validQuad,blockStep,BLOCK_ACTIONS} from './engine.js';
export const uuid=v=>typeof v==='string'&&/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(v);
const int=(x,min,max)=>Number.isInteger(x)&&x>=min&&x<=max;
export function validateLevels(seed,lang,levels){
 if(!Array.isArray(levels)||levels.length<1||levels.length>200)return null;
 const result=[];
 for(let i=0;i<levels.length;i++){
  const h=levels[i],type=levelType(seed,i+1);
  if(!h||h.type!==type||typeof h.skipped!=='boolean'||!int(h.seconds,0,86400)||!int(h.hints,0,9999)||!int(h.mistakes,0,9999))return null;
  if(!h.skipped){
   const g=makeGame(seed,i+1,type,lang),p=h.proof;
   let valid=false;
   if(type==='word')valid=typeof p==='string'&&p===g.word;
   else if(type==='number')valid=Array.isArray(p)&&p.length===g.count&&new Set(p).size===p.length&&p.every(x=>int(x,0,g.nums.length-1))&&p.reduce((s,x)=>s+g.nums[x],0)===g.target;
   else if(type==='quad')valid=Array.isArray(p)&&p.length===16&&p.every((v,j)=>int(v,1,4)&&(!g.given[j]||v===g.given[j])&&validQuad(p,j,v));
   else if(type==='signal')valid=Array.isArray(p)&&p.length===g.mineCount&&new Set(p).size===p.length&&p.every(x=>g.mines.has(x));
   else if(type==='block'&&Array.isArray(p)&&p.length>=1&&p.length<=2400){
    valid=true;for(const action of p){if(!BLOCK_ACTIONS.includes(action)||g.done||g.lost||!blockStep(g,action)){valid=false;break}}valid=valid&&g.done&&!g.lost;
   }
   else if(type==='trail'&&Array.isArray(p)&&p.length>=2&&p.length<=3000&&p[0]===g.start&&p.at(-1)===g.end){
    let gate=0;valid=true;
    for(let k=1;k<p.length;k++){let prev=p[k-1],dest=p[k],opt=neighbors(prev,g.n).find(v=>v.j===dest);if(!opt||(g.walls[prev]&(1<<opt.d))||dest===g.end&&(k!==p.length-1||gate!==g.gates.length)){valid=false;break}if(dest===g.gates[gate])gate++}
    valid=valid&&gate===g.gates.length;
   }
   if(!valid)return null;
  }
  const points=h.skipped?0:Math.max(25,100+Math.floor(i/5)*25+Math.max(0,75-h.seconds)-h.hints*25-h.mistakes*15);
  result.push({type,skipped:h.skipped,seconds:h.seconds,hints:h.hints,mistakes:h.mistakes,points});
 }
 return result;
}

