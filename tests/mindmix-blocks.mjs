import assert from 'node:assert/strict';
import {levelType,makeGame,typeCount,makeBlocks,blockStep,blockShape,blockFits,blockLanding,hash,rng} from '../public/mindmix/engine.js';
import {validateLevels} from '../public/mindmix/verify.js';
function solve(g){
 while(!g.done&&!g.lost&&g.index<g.target){
  const gap=g.gaps[g.index];
  while(g.rot%2)blockStep(g,'rotate');
  for(let i=0;i<8&&g.x!==gap.x;i++)blockStep(g,g.x>gap.x?'left':'right');
  assert.equal(g.x,gap.x);assert.ok(blockLanding(g)>=0);
  blockStep(g,'drop');
 }
 assert.ok(g.done&&!g.lost);assert.equal(g.lines,g.target);return [...g.trace];
}
for(let n=0;n<200;n++){
 const seed='duel:blocks-v1:'+n,g=makeGame(seed,1,'block','cs'),proof=solve(g);
 const levels=[{type:'block',proof,skipped:false,seconds:10,hints:0,mistakes:1}];
 assert.equal(validateLevels(seed,'cs',levels)?.[0].points,150);
 assert.equal(validateLevels(seed,'cs',[{...levels[0],proof:proof.slice(0,-1)}]),null);
 assert.equal(validateLevels(seed,'cs',[{...levels[0],proof:[...proof,'drop']}]),null);
 const advanced=makeBlocks(rng(hash('advanced:'+n)),4);solve(advanced);
 for(let round=0;round<6;round++){
  const ns='random:v2:'+n,types=Array.from({length:6},(_,i)=>levelType(ns,round*6+i+1));
  assert.equal(new Set(types).size,6);
  if(round)assert.notEqual(types[0],levelType(ns,round*6));
 }
}
assert.equal(typeCount('daily:2026-12-21'),5);
assert.equal(typeCount('daily:2026-12-22'),6);
assert.equal(typeCount('duel:old'),5);
assert.equal(typeCount('duel:v2:abc'),6);
// Test bounds and gravity-based lock.
const g=makeBlocks(rng(12));for(let i=0;i<20;i++)blockStep(g,'left');assert.equal(g.x,0);assert.ok(blockFits(g,g.x,g.y));for(let i=0;i<20&&!g.done&&!g.lost;i++)blockStep(g,'tick');assert.ok(g.index>0||g.done||g.lost);
console.log('400 generated Block Bloom boards solved; 200 verified traces and 400 rejected invalid traces; six-type new sequences and legacy compatibility tested.');
