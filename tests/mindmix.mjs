import assert from 'node:assert/strict';
import {TYPES,hash,rng,levelType,makeGame,pathBetween,countQuad,validQuad,countSignal,around} from '../public/mindmix/engine.js';
let minHidden=99, maxTime=0;
for(let i=0;i<80;i++){
 let seed='test:'+i;
 for(let round=0;round<6;round++){
  let levels=Array.from({length:5},(_,k)=>round*5+k+1),types=levels.map(l=>levelType(seed,l));
  assert.equal(new Set(types).size,5);
  if(round)assert.notEqual(types[0],levelType(seed,round*5));
  for(let l of levels){
   let type=levelType(seed,l),start=Date.now(),g=makeGame(seed,l,type,['cs','de','en'][i%3]);maxTime=Math.max(maxTime,Date.now()-start);
   if(type==='trail'){
     let p=pathBetween(g.walls,g.n,g.start,g.end);assert.deepEqual(p,g.route);assert.ok(p.length>=g.gates.length+2);let last=-1;for(let gate of g.gates){let idx=p.indexOf(gate);assert.ok(idx>last);last=idx}assert.ok(g.start!==g.end);
   }else if(type==='number'){
     assert.equal(g.sol.length,g.count);assert.equal(g.sol.reduce((s,j)=>s+g.nums[j],0),g.target);
   }else if(type==='word'){
     assert.equal([...g.word].sort().join(''),[...g.letters].sort().join(''));assert.notEqual(g.word,g.letters.join(''));assert.ok(g.clue);
   }else if(type==='quad'){
     assert.equal(countQuad(g.given),1);assert.ok(g.solution.every((v,j)=>validQuad(g.solution,j,v)));assert.ok(g.given.some(v=>!v));assert.ok(g.given.every((v,j)=>!v||v===g.solution[j]));
   }else{
     assert.equal(countSignal(g.n,[...g.hidden],g.clues,g.mineCount),1);assert.equal(g.mines.size,g.mineCount);assert.ok([...g.mines].every(i=>g.hidden.has(i)));assert.ok([...g.hidden].some(i=>!g.mines.has(i)));minHidden=Math.min(minHidden,g.hidden.size-g.mineCount);for(let j=0;j<g.n*g.n;j++)assert.equal(g.clues[j],around(j,g.n).filter(k=>g.mines.has(k)).length);
   }
  }
 }
}
console.log('2400 generated levels verified across 80 seeds, six rounds; unique Quad and Signal solutions; no adjacent repeat. Minimal mystery safe cells:',minHidden,'max generation ms:',maxTime)
