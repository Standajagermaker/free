import assert from 'node:assert/strict';
import {makeGame,levelType} from '../public/mindmix/engine.js';
import {validateLevels} from '../public/mindmix/verify.js';
for(let n=0;n<40;n++){
 const seed='duel:'+n,lang=['cs','de','en'][n%3];
 let levels=[];
 for(let i=1;i<=15;i++){
  const type=levelType(seed,i),g=makeGame(seed,i,type,lang);
  const proof=({trail:()=>g.route,number:()=>g.sol,word:()=>g.word,quad:()=>g.solution,signal:()=>[...g.mines]})[type]();
  levels.push({type,proof,skipped:false,seconds:10,hints:0,mistakes:1});
 }
 const valid=validateLevels(seed,lang,levels);assert.equal(valid.length,15);assert.equal(valid[0].points,150);assert.equal(valid[5].points,175);
 for(let i=0;i<levels.length;i++){const bad=structuredClone(levels);bad[i].proof=null;assert.equal(validateLevels(seed,lang,bad),null);}
 const skips=levels.map(h=>({...h,proof:null,skipped:true}));assert.equal(validateLevels(seed,lang,skips).every(h=>h.points===0),true);
 assert.equal(validateLevels(seed,lang,[{...levels[0],seconds:-1}]),null);
}
console.log('600 solved levels accepted; 600 invalid proofs rejected; score and skipped-level validation passed.');
