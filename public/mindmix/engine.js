const LEGACY_TYPES=['trail','number','word','quad','signal'];
export const TYPES=[...LEGACY_TYPES,'block'];
export const DIRS=[[-1,0],[0,1],[1,0],[0,-1]];
export function hash(str){let h=2166136261;for(const c of String(str)){h^=c.charCodeAt(0);h=Math.imul(h,16777619)}return h>>>0}
export function rng(seed){let n=seed>>>0;return ()=>{n=(n+0x6D2B79F5)|0;let t=Math.imul(n^(n>>>15),1|n);t=(t+Math.imul(t^(t>>>7),61|t))^t;return ((t^(t>>>14))>>>0)/4294967296}}
export const int=(r,m)=>Math.floor(r()*m);
export function shuffle(a,r){a=[...a];for(let i=a.length-1;i>0;i--){let j=int(r,i+1);[a[i],a[j]]=[a[j],a[i]]}return a}
// Keep every existing daily and shared challenge reproducible. New seeded runs
// use six types; the daily puzzle changes on the next UTC day.
export function typeCount(seed){return /^(random|duel):v2:/.test(seed)||(/^daily:\d{4}-\d{2}-\d{2}$/.test(seed)&&seed.slice(6)>='2026-12-22')?6:5}
export function levelType(seed,level){if(seed.startsWith('duel:blocks-v1:'))return 'block';const size=typeCount(seed),types=size===6?TYPES:LEGACY_TYPES,round=Math.floor((level-1)/size),slot=(level-1)%size;let list=shuffle(types,rng(hash(seed+':order:'+round)));if(round>0){const prev=shuffle(types,rng(hash(seed+':order:'+(round-1))));if(list[0]===prev[size-1])[list[0],list[1]]=[list[1],list[0]]}return list[slot]}
export function neighbors(i,n){const y=Math.floor(i/n),x=i%n;return DIRS.map(([dy,dx],d)=>({d,j:(y+dy)*n+x+dx,ok:y+dy>=0&&y+dy<n&&x+dx>=0&&x+dx<n})).filter(v=>v.ok)}
export function pathBetween(walls,n,start,end){let queue=[start],prev=new Map([[start,-1]]);for(let q=0;q<queue.length;q++){let i=queue[q];if(i===end){let route=[];for(let v=end;v!==-1;v=prev.get(v))route.push(v);return route.reverse()}for(const {d,j} of neighbors(i,n)){if(!(walls[i]&(1<<d))&&!prev.has(j)){prev.set(j,i);queue.push(j)}}}return []}
export function makeTrail(r,round){const n=Math.min(9,6+Math.floor(round/2)),len=n*n,walls=Array(len).fill(15),start=int(r,len),stack=[start],seen=new Set(stack);
while(stack.length){let i=stack.at(-1),options=neighbors(i,n).filter(v=>!seen.has(v.j));if(!options.length){stack.pop();continue}let {j,d}=options[int(r,options.length)];walls[i]&=~(1<<d);walls[j]&=~(1<<((d+2)%4));seen.add(j);stack.push(j)}
let candidates=Array.from({length:len},(_,i)=>({i,route:pathBetween(walls,n,start,i)})).sort((a,b)=>a.route.length-b.route.length),want=Math.min(33,14+round*3),pool=candidates.filter(v=>v.route.length>=want-3&&v.route.length<=want+3);if(!pool.length)pool=candidates.slice(-Math.min(5,len));const pick=pool[int(r,pool.length)],route=pick.route,gcount=Math.min(4,2+Math.floor(round/2),route.length-3),gates=Array.from({length:gcount},(_,i)=>route[Math.round((i+1)*(route.length-1)/(gcount+1))]);return {n,walls,start,end:pick.i,gates,route,pos:start,got:0,visited:new Set([start]),hint:null}}
export function makeNumber(r,round){let count=round<2?3:4,size=Math.min(10,7+Math.floor(round/2)),limit=Math.min(60,15+round*5),nums=shuffle(Array.from({length:limit},(_,i)=>i+1),r).slice(0,size),sol=shuffle(nums.map((_,i)=>i),r).slice(0,count),target=sol.reduce((s,i)=>s+nums[i],0);return {nums,count,target,sol,selected:new Set()}}
export const WORDS={
cs:[
['KOTVA','Drží loď na místě.'],['KOMPAS','Ukazuje směr.'],['MRAK','Pluje po obloze.'],['PLAMEN','Tančí nad ohněm.'],['VLAK','Jezdí po kolejích.'],['HOUBA','Roste v lese, často po dešti.'],['ŽELVA','Pomalý tvor s krunýřem.'],['KAPKA','Malá část deště.'],['KORUNA','Nosí ji král.'],['JABLKO','Ovoce ze sadu.'],['SNÍH','Bílá zimní nadílka.'],['PYTEL','Velký vak na věci.'],['KNIHA','Obsahuje stránky a příběhy.'],['ZÁMEK','Může být na dveřích nebo na kopci.'],['HŘIŠTĚ','Místo ke sportování.'],['LUCERNA','Svítí ve tmě.'],['DRAK','Létající papírová hračka.'],['MOTÝL','Hmyz s barevnými křídly.'],['PLANETA','Těleso obíhající kolem hvězdy.'],['PERLA','Poklad z lastury.'],['ČOKOLÁDA','Sladkost z kakaa.'],['KYTARA','Strunný hudební nástroj.'],['MÝDLO','Pomáhá umýt ruce.'],['SOPKA','Může chrlit lávu.'],['PÍSEK','Najdeš jej na pláži.'],['JESKYNĚ','Přírodní prostor pod zemí.'],['HODINY','Ukazují čas.'],['MOST','Spojuje dva břehy.'],['SVÍČKA','Hoří a dává světlo.'],['VRABEC','Malý běžný pták.']],
de:[
['ANKER','Hält ein Schiff an seinem Platz.'],['KOMPASS','Zeigt die Himmelsrichtung.'],['WOLKE','Schwebt am Himmel.'],['FLAMME','Tanzt über dem Feuer.'],['BAHN','Fährt auf Schienen.'],['PILZ','Wächst oft nach Regen im Wald.'],['SCHNECKE','Langsames Tier mit Haus.'],['TROPFEN','Ein kleiner Teil des Regens.'],['KRONE','Trägt ein König.'],['APFEL','Obst vom Baum.'],['SCHNEE','Weiße Winterpracht.'],['SACK','Großer Beutel.'],['BUCH','Enthält Seiten und Geschichten.'],['SCHLOSS','Kann an einer Tür oder auf einem Hügel sein.'],['LATERNE','Leuchtet im Dunkeln.'],['DRACHEN','Papierflieger am Wind.'],['MOTTE','Ein kleiner Nachtfalter.'],['PLANET','Kreist um einen Stern.'],['PERLE','Ein Schatz aus der Muschel.'],['SCHOKOLADE','Süßigkeit aus Kakao.'],['GITARRE','Saiteninstrument.'],['SEIFE','Hilft beim Händewaschen.'],['VULKAN','Kann Lava ausstoßen.'],['SAND','Findest Du am Strand.'],['HÖHLE','Natürlicher Raum unter der Erde.'],['UHR','Zeigt die Zeit.'],['BRÜCKE','Verbindet zwei Ufer.'],['KERZE','Brennt und gibt Licht.'],['SPATZ','Kleiner verbreiteter Vogel.'],['WIESE','Grasfläche mit Blumen.']],
en:[
['ANCHOR','Keeps a ship in place.'],['COMPASS','Shows direction.'],['CLOUD','Floats in the sky.'],['FLAME','Dances above a fire.'],['TRAIN','Travels on rails.'],['FUNGUS','Often grows in the forest after rain.'],['TURTLE','Slow animal with a shell.'],['DROP','A tiny part of rain.'],['CROWN','Worn by a king.'],['APPLE','Fruit from an orchard.'],['SNOW','White winter weather.'],['SACK','A large bag.'],['BOOK','Contains pages and stories.'],['CASTLE','A fortress on a hill.'],['LANTERN','Lights the darkness.'],['KITE','A paper toy that flies in the wind.'],['MOTH','A small nocturnal insect.'],['PLANET','Orbits a star.'],['PEARL','A treasure from an oyster.'],['COCOA','Used to make chocolate.'],['GUITAR','A string instrument.'],['SOAP','Helps wash your hands.'],['VOLCANO','Can erupt with lava.'],['SAND','Found on the beach.'],['CAVERN','Natural underground space.'],['CLOCK','Tells the time.'],['BRIDGE','Connects two banks.'],['CANDLE','Burns and gives light.'],['SPARROW','A common small bird.'],['MEADOW','A grassy field with flowers.']]
};
export function makeWord(r,round,lang){let all=WORDS[lang]||WORDS.en,eligible=all.filter(([w])=>w.length>=(round<1?4:round<3?5:6));if(!eligible.length)eligible=all;let [word,clue]=eligible[int(r,eligible.length)];let letters=shuffle([...word],r);if(letters.join('')===word){let a=letters.findIndex(x=>x!==letters[0]);if(a>0)[letters[0],letters[a]]=[letters[a],letters[0]]}return {word,clue,letters,selected:[]}}
export function validQuad(board,index,val){const row=Math.floor(index/4),col=index%4;for(let i=0;i<16;i++){if(i===index||board[i]!==val)continue;let r=Math.floor(i/4),c=i%4;if(r===row||c===col||(Math.floor(r/2)===Math.floor(row/2)&&Math.floor(c/2)===Math.floor(col/2)))return false}return true}
export function countQuad(puzzle,limit=2){const a=[...puzzle];let count=0;function rec(){if(count>=limit)return;let idx=-1,opts=null;for(let i=0;i<16;i++)if(!a[i]){const v=[1,2,3,4].filter(x=>validQuad(a,i,x));if(!v.length)return;if(!opts||v.length<opts.length){idx=i;opts=v}}if(idx<0){count++;return}for(const v of opts){a[idx]=v;rec();a[idx]=0;if(count>=limit)return}}rec();return count}
export function makeQuad(r,round){let sym=shuffle([1,2,3,4],r),rows=shuffle([0,1],r).flatMap(b=>shuffle([2*b,2*b+1],r)),cols=shuffle([0,1],r).flatMap(b=>shuffle([2*b,2*b+1],r)),solution=rows.flatMap(row=>cols.map(col=>sym[(row*2+Math.floor(row/2)+col)%4])),given=[...solution],removed=0,want=Math.min(12,7+round);for(const i of shuffle(Array.from({length:16},(_,i)=>i),r)){let v=given[i];given[i]=0;if(countQuad(given)===1)removed++;else given[i]=v;if(removed>=want)break}return {solution,given,board:[...given],selected:given.findIndex(v=>!v)}}
export function around(i,n){let y=Math.floor(i/n),x=i%n,a=[];for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++)if((dy||dx)&&y+dy>=0&&y+dy<n&&x+dx>=0&&x+dx<n)a.push((y+dy)*n+x+dx);return a}
export function countSignal(n,hidden,clues,mineCount,limit=2){let order=[...hidden],set=new Set(hidden),constraints=[];for(let i=0;i<n*n;i++)if(!set.has(i)){let adj=around(i,n).filter(j=>set.has(j));if(adj.length)constraints.push({cells:adj,want:clues[i]});else if(clues[i]!==0)return 0}
let use=new Map(order.map(i=>[i,constraints.filter(c=>c.cells.includes(i))]));order.sort((a,b)=>use.get(b).length-use.get(a).length);let assignment=new Map(),count=0;
function rec(k,left){if(count>=limit||left<0||left>order.length-k)return;if(k===order.length){if(left===0)count++;return}let i=order[k];for(let v=0;v<=1;v++){assignment.set(i,v);let ok=true;for(const c of use.get(i)){let found=0,unknown=0;for(const j of c.cells){if(assignment.has(j))found+=assignment.get(j);else unknown++}if(found>c.want||found+unknown<c.want){ok=false;break}}if(ok)rec(k+1,left-v);assignment.delete(i)}}rec(0,mineCount);return count}
export function makeSignal(r,round){let n=round>=3?6:5,mineCount=Math.min(8,4+Math.floor(round/2)),target=Math.min(15,mineCount+4+round),best=null;for(let attempt=0;attempt<30;attempt++){let indices=shuffle(Array.from({length:n*n},(_,i)=>i),r),mines=new Set(indices.slice(0,mineCount)),clues=Array.from({length:n*n},(_,i)=>around(i,n).filter(j=>mines.has(j)).length),hidden=[...mines];for(const i of indices.slice(mineCount)){let candidate=[...hidden,i];if(countSignal(n,candidate,clues,mineCount)===1)hidden=candidate;if(hidden.length>=target)break}if(!best||hidden.length>best.hidden.size)best={n,mineCount,mines,hidden:new Set(hidden),clues,flags:new Set()};if(hidden.length>=target){best={n,mineCount,mines,hidden:new Set(hidden),clues,flags:new Set()};break}}return best}
export function makeGame(seed,level,type,lang){const r=rng(hash(seed+':level:'+level+':'+type)),round=Math.floor((level-1)/5);return type==='trail'?makeTrail(r,round):type==='number'?makeNumber(r,round):type==='word'?makeWord(r,round,lang):type==='quad'?makeQuad(r,round):type==='block'?makeBlocks(r,round):makeSignal(r,round)}


// Block Bloom: original short falling-block challenge. Six columns, small
// dominoes/triominoes and seeded repair rows instead of the classic tetromino set.
const BLOOM_SHAPES=[[[0,0]],[[0,0],[1,0]],[[0,0],[1,0],[2,0]],[[0,0],[0,1],[1,1]]];
export const BLOCK_ACTIONS=['left','right','rotate','down','drop','tick'];
export function blockShape(piece,rot=piece.rot||0){
 let cells=BLOOM_SHAPES[piece.shape].map(c=>[...c]);
 for(let k=0;k<rot;k++){cells=cells.map(([x,y])=>[-y,x]);let minX=Math.min(...cells.map(c=>c[0])),minY=Math.min(...cells.map(c=>c[1]));cells=cells.map(([x,y])=>[x-minX,y-minY])}
 return cells
}
export function blockFits(g,x,y,rot=g.rot){
 const p=g.pieces[g.index];if(!p)return false;
 return blockShape(p,rot).every(([dx,dy])=>{let xx=x+dx,yy=y+dy;return xx>=0&&xx<g.w&&yy>=0&&yy<g.h&&!g.board[yy*g.w+xx]})
}
function blockSpawn(g){
 let p=g.pieces[g.index];if(!p){g.lost=true;return}
 g.rot=p.rot;g.y=0;let width=1+Math.max(...blockShape(p,g.rot).map(c=>c[0]));g.x=Math.floor((g.w-width)/2);
 if(!blockFits(g,g.x,g.y))g.lost=true;
}
export function makeBlocks(r,round=0){
 const w=6,h=9,target=round>=2?3:2,board=Array(w*h).fill(0),pieces=[],gaps=[];
 const first=int(r,2);
 for(let i=0;i<target;i++){
  const y=h-target+i,half=(first+i)%2,span=2+int(r,2),start=half*3+int(r,4-span);
  gaps.push({x:start,span});for(let x=0;x<w;x++)if(x<start||x>=start+span)board[y*w+x]=1+(x+i)%4;
  pieces.push({shape:span-1,rot:int(r,2),color:1+int(r,4)});
 }
 for(let i=0;i<60;i++)pieces.push({shape:int(r,4),rot:int(r,4),color:1+int(r,4)});
 let g={w,h,target,board,pieces,gaps,index:0,x:0,y:0,rot:0,lines:0,lost:false,done:false,trace:[],hint:null};blockSpawn(g);return g;
}
export function blockLanding(g,x=g.x,rot=g.rot,y=g.y){
 if(!blockFits(g,x,y,rot))return -1;while(blockFits(g,x,y+1,rot))y++;return y;
}
function blockLock(g){
 const piece=g.pieces[g.index];if(!blockFits(g,g.x,g.y)){g.lost=true;return}
 for(const [x,y] of blockShape(piece,g.rot))g.board[(g.y+y)*g.w+g.x+x]=piece.color;
 const remain=[];
 for(let y=0;y<g.h;y++){const row=g.board.slice(y*g.w,(y+1)*g.w);if(row.every(Boolean))g.lines++;else remain.push(...row)}
 g.board=Array(g.w*g.h-remain.length).fill(0).concat(remain);g.hint=null;
 if(g.lines>=g.target){g.done=true;return}
 g.index++;blockSpawn(g);
}
export function blockStep(g,action){
 if(g.done||g.lost||!BLOCK_ACTIONS.includes(action))return false;
 if(g.trace.length>=2400){g.lost=true;return false}g.trace.push(action);
 if(action==='left'||action==='right'){let x=g.x+(action==='left'?-1:1);if(blockFits(g,x,g.y))g.x=x}
 else if(action==='rotate'){let rot=(g.rot+1)%4;for(const dx of [0,-1,1,-2,2])if(blockFits(g,g.x+dx,g.y,rot)){g.x+=dx;g.rot=rot;break}}
 else if(action==='drop'){let y=blockLanding(g);if(y>=0){g.y=y;blockLock(g)}}
 else if(blockFits(g,g.x,g.y+1))g.y++;else blockLock(g);
 return true
}
export function blockHint(g){
 if(g.done||g.lost)return null;let best=null;
 for(let rot=0;rot<4;rot++)for(let x=0;x<g.w;x++){
  let y=blockLanding(g,x,rot,g.y);if(y<0)continue;
  const b=[...g.board];for(const [dx,dy] of blockShape(g.pieces[g.index],rot))b[(y+dy)*g.w+x+dx]=1;
  let clear=0;for(let yy=0;yy<g.h;yy++)if(b.slice(yy*g.w,(yy+1)*g.w).every(Boolean))clear++;
  if(!best||clear>best.clear||clear===best.clear&&y>best.y)best={x,y,rot,clear};
 }
 return best
}
