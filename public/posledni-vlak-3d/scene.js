'use strict';

const $ = id => document.getElementById(id);
const canvas = $('view');
const gl = canvas.getContext('webgl', { alpha: false, antialias: true });
const flat = gl ? null : canvas.getContext('2d', {alpha:false});
if (!gl && !flat) throw new Error('Zobrazení grafiky není v tomto prohlížeči dostupné.');

const vertexSource = `
attribute vec3 aPosition, aNormal, aColor;
attribute vec2 aUV;
attribute float aMaterial;
uniform vec3 uEye, uForward, uRight, uUp, uOffset;
uniform vec2 uScale;
varying vec3 vWorld, vNormal, vColor;
varying vec2 vUV;
varying float vMaterial;
void main() {
  vWorld = aPosition + uOffset;
  vec3 ray = vWorld - uEye;
  float depth = dot(ray,uForward);
  gl_Position = vec4(dot(ray,uRight)*uScale.x, dot(ray,uUp)*uScale.y,
    depth*1.00066 - 0.079, depth);
  vNormal = aNormal;
  vColor = aColor;
  vUV = aUV;
  vMaterial = aMaterial;
}`;
const fragmentSource = `
precision highp float;
uniform vec3 uEye;
uniform sampler2D uSign;
uniform float uTime, uPower;
varying vec3 vWorld, vNormal, vColor;
varying vec2 vUV;
varying float vMaterial;
float hash(vec2 p) {
  return fract(sin(dot(mod(p, 289.),vec2(12.9898,78.233)))*43758.5453);
}
void main() {
  vec3 p=vWorld, n=normalize(vNormal), eye=normalize(uEye-p);
  float d=distance(uEye,p);
  float bay=mod(p.z+4.0,8.0)-4.0;
  vec3 lightAt=vec3(clamp(p.x,-2.5,4.7),7.3,p.z-bay);
  vec3 warm=lightAt-p;
  vec3 cool=vec3(-7.6,6.6,p.z-bay+3.0)-p;
  vec3 diode=vec3(3.0,1.3,-9.6)-p;
  float tint=.32+.32*exp(-abs(p.z+2.0)*.05);
  vec3 shade=vec3(.30,.39,.45)*tint+vec3(.25,.21,.17)*uPower+
    vec3(1.,.72,.41)*max(.12,dot(n,normalize(warm)))*13.0/(12.+dot(warm,warm))+
    vec3(.32,.68,.85)*max(.1,dot(n,normalize(cool)))*16.0/(14.+dot(cool,cool))+
    mix(vec3(1.,.09,.025),vec3(.08,1.,.65),uPower)*2.0/(5.+dot(diode,diode));
  vec2 surface=abs(n.y)>.6?p.xz:(abs(n.x)>.6?p.zy:p.xy);
  float grain=hash(floor(surface*88.));
  float grit=.86+hash(floor(surface*4.))*.17+grain*.14;
  vec3 base=vColor*shade*grit;
  if (vMaterial > .5 && vMaterial < 1.5) {
    vec2 grid=abs(fract(p.xz/vec2(1.35,1.8))-.5);
    float seam=1.-smoothstep(.48,.498,max(grid.x,grid.y));
    base*=.61+.39*seam;
    float puddle=smoothstep(.22,.75,.49+.18*sin(p.x*1.6+p.z*.34)+.18*cos(p.z*1.1-p.x));
    float spec=pow(max(0.,dot(n,normalize(normalize(warm)+eye))),22.);
    float edgeLight=exp(-abs(p.x+3.57)*2.7)*(.3+.7*pow(max(0.,cos(p.z*.28)),4.));
    float bounce=exp(-abs(p.x+2.1)*.52)*exp(-abs(p.z+13.)*.043);
    base+=vec3(.89,.59,.28)*spec*(.08+puddle*.28)*seam +
      vec3(.90,.48,.12)*edgeLight*.09+vec3(.13,.33,.41)*bounce*(.18+puddle*.31);
  }
  if(vMaterial>1.5 && vMaterial<2.5){
    float rim=pow(1.-abs(dot(eye,n)),2.);
    base=base*.6+vec3(.16,.36,.43)*(.26+rim*.3)
      +vec3(.50,.37,.22)*pow(max(0.,cos(p.z*1.21+n.z)),20.)*.15;
  }
  if(vMaterial>2.5 && vMaterial<3.5) {
    base = vColor * (.92 + .06 * sin(uTime*.8));
  }
  if(vMaterial>3.5 && vMaterial<4.5) {
    base = texture2D(uSign,vUV).rgb * .87;
  }
  if(vMaterial>4.5) {
    base=mix(vec3(.94,.16,.045)*(.84+.16*sin(uTime*6.)),vec3(.21,.91,.60),uPower);
  }
  float fog = 1.-exp(-d*d*.00026);
  vec3 air = vec3(.032,.066,.081) + .015*clamp(p.y*.13,0.,1.);
  vec3 rgb = mix(base, air, fog);
  gl_FragColor=vec4(pow(max(rgb,0.),vec3(.78)),1.);
}`;

function compile(type, source) {
  const shader = gl.createShader(type);
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(shader));
  return shader;
}

let uniforms, slots;
if (gl) {
  const shader = gl.createProgram();
  gl.attachShader(shader, compile(gl.VERTEX_SHADER, vertexSource));
  gl.attachShader(shader, compile(gl.FRAGMENT_SHADER, fragmentSource));
  gl.linkProgram(shader);
  if (!gl.getProgramParameter(shader, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(shader));
  gl.useProgram(shader);
  gl.enable(gl.DEPTH_TEST);
  gl.clearColor(.033,.065,.08,1);
  uniforms = Object.fromEntries(['Eye','Forward','Right','Up','Offset','Scale','Sign','Time','Power']
    .map(name => [name, gl.getUniformLocation(shader, 'u' + name)]));
  slots = [['Position',3,0],['Normal',3,3],['Color',3,6],['UV',2,9],['Material',1,11]]
    .map(([name,size,offset]) => [gl.getAttribLocation(shader,'a'+name),size,offset]);
}

let faces = [];
let mesh = [];
const signs = [];
const hex = value => [16,8,0].map(shift => ((value >> shift) & 255) / 255);
const palette = {
  stone:0x35464b, wall:0x293d45, steel:0x29414a, black:0x111d22, copper:0xb47438,
  amber:0xffbc53, light:0xffd697, cyan:0x8ddfe9, glass:0x5c9bab, ivory:0xb6b8a7
};

function quad(corners, normal, color, material=0, uv=[[0,0],[1,0],[1,1],[0,1]]) {
  const rgb = hex(color);
  if(flat) {
    const center=corners[0].map((value,index)=>(value+corners[2][index])*.5);
    faces.push({corners,normal,rgb,material,uv,center});
    return;
  }
  [0,1,2,0,2,3].forEach(i => mesh.push(...corners[i],...normal,...rgb,...uv[i],material));
}

function box(x,y,z,w,h,d,color,material=0) {
  if(flat && d>8) {
    const count=Math.ceil(d/4), length=d/count;
    for(let i=0;i<count;i++) box(x,y,z-d/2+length*(i+.5),w,h,length,color,material);
    return;
  }
  const a=x-w/2,b=x+w/2,c=y-h/2,e=y+h/2,f=z-d/2,g=z+d/2;
  quad([[a,c,g],[b,c,g],[b,e,g],[a,e,g]],[0,0,1],color,material);
  quad([[b,c,f],[a,c,f],[a,e,f],[b,e,f]],[0,0,-1],color,material);
  quad([[a,c,f],[a,c,g],[a,e,g],[a,e,f]],[-1,0,0],color,material);
  quad([[b,c,g],[b,c,f],[b,e,f],[b,e,g]],[1,0,0],color,material);
  quad([[a,e,g],[b,e,g],[b,e,f],[a,e,f]],[0,1,0],color,material);
  quad([[a,c,f],[b,c,f],[b,c,g],[a,c,g]],[0,-1,0],color,material);
}

function slopingRail(x,y1,z1,y2,z2,width,color,material=0) {
  const dy=y2-y1,dz=z2-z1,len=Math.hypot(dy,dz);
  quad([[x-width/2,y1,z1],[x+width/2,y1,z1],[x+width/2,y2,z2],[x-width/2,y2,z2]],
    [0,Math.abs(dz)/len,dy/len],color,material);
  quad([[x+width/2,y1-.07,z1],[x+width/2,y1,z1],[x+width/2,y2,z2],[x+width/2,y2-.07,z2]],
    [1,0,0],color,material);
}

function sign(x,y,z,w,h,title,sub,accent='#ffd18b',side=false,facing=-1) {
  const index=signs.push({title,sub,accent})-1;
  if (side) {
    box(x-facing*.035,y,z,.11,h+.13,w+.15,palette.black);
  } else {
    box(x,y,z-.045,w+.15,h+.12,.13,palette.black);
  }
  const u=(index%4)/4,v=Math.floor(index/4)/4;
  const uv=[[u,v+.25],[u+.25,v+.25],[u+.25,v],[u,v]];
  const corners=side
    ? [[x+facing*.026,y-h/2,z+w/2*facing],[x+facing*.026,y-h/2,z-w/2*facing],[x+facing*.026,y+h/2,z-w/2*facing],[x+facing*.026,y+h/2,z+w/2*facing]]
    : [[x-w/2,y-h/2,z+.024],[x+w/2,y-h/2,z+.024],[x+w/2,y+h/2,z+.024],[x-w/2,y+h/2,z+.024]];
  quad(corners,side?[facing,0,0]:[0,0,1],0xffffff,4,uv);
}

function railing(x,y,z,length) {
  box(x,y+1.05,z,.085,.075,length,palette.steel);
  box(x,y+.73,z,.035,.43,length,palette.glass,2);
  box(x,y+.48,z,.055,.05,length,palette.black);
  for(let offset=-length/2;offset<length/2+.03;offset+=2) {
    box(x,y+.54,z+offset,.085,1.07,.09,palette.steel);
  }
}

// Concourse, track bed, turbine vents and service deck.
box(1.99,-.29,-22,11.02,.58,72,palette.stone,1);
box(-7.3,-.88,-22,7.56,.36,72,palette.black);
box(-12.15,3.7,-22,1.2,9,72,palette.wall);
box(8.13,3.7,-22,1.2,9,72,palette.wall);
box(-2,8.0,-22,21,.34,72,palette.black);
box(6.6,3.22,-22,1.8,.45,72,palette.steel);
railing(5.71,3.46,-22,70);
box(5.74,3.04,-22,.07,.07,70,palette.amber,3);
box(-10.23,4.94,-22,2.52,.40,72,palette.steel);
railing(-9.0,5.15,-22,70);
box(-9.0,4.74,-22,.07,.065,70,palette.cyan,3);
box(.5,3.53,1.0,15,.39,1.9,palette.black);
box(.5,3.33,2.0,15,.055,.075,palette.light,3);
for (let bx=-6;bx<8;bx+=.78) box(bx,4.17,1.91,.052,1.13,.052,palette.steel);
box(.5,4.72,1.94,15,.06,.085,palette.steel);
box(-3.52,-.047,-22,.075,.09,72,palette.amber,3);
box(-3.28,.001,-22,.26,.02,72,palette.copper);
box(-3.07,.005,-22,.025,.02,72,palette.steel);
for(let z=-57;z<14;z+=.29) {
  box(-3.28,.018,z,.195,.022,.054,0xd18c45);
}
for (const x of [-8.41,-6.41]) {
  box(x,-.56,-22,.10,.2,72,0x829499);
  box(x,-.45,-22,.06,.022,72,0xa7aaa0);
}
for (let z=-55;z<14;z+=.85) box(-7.4,-.675,z,3.0,.13,.19,0x464143);
for(let z=-56;z<=16;z+=4) {
  box(-2.0,7.62,z,19.5,.36,.36,palette.steel);
  box(-2.0,7.41,z,19.5,.055,.42,palette.black);
  box(-9.51,7.25,z,.17,.1,3.6,palette.cyan,3);
  box(4.65,7.34,z,.15,.1,3.35,palette.light,3);
  box(-1.68,7.27,z,3.34,.1,.085,palette.light,3);
  box(7.46,6.04,z,.2,2.87,.14,palette.steel);
  box(-11.5,6.58,z,.28,2.18,.22,palette.steel);
  box(7.48,5.98,z+1.9,.05,1.45,3.62,palette.glass,2);
  box(7.41,6.75,z+1.9,.12,.07,3.68,palette.steel);
  box(7.43,5.17,z+1.9,.09,.07,3.68,palette.steel);
}
for (let z=-52;z<=12;z+=8) {
  for (const x of [-2.7,5.31]) {
    if(x>0 && z>=-12 && z<=-4) continue;
    box(x,3.6,z,.43,7.2,.58,palette.steel);
    box(x,.23,z,.66,.46,.78,palette.black);
    box(x,2.13,z+.315,.22,.85,.042,palette.black);
    box(x,2.39,z+.339,.14,.27,.02,palette.amber,3);
    box(x,1.96,z+.336,.14,.022,.02,palette.amber,3);
    box(x,7.05,z,.76,.44,.74,palette.steel);
  }
  box(-11.5,1.87,z-3,.12,3.45,6.3,palette.glass,2);
  for(let i=0;i<7;i++) box(-11.42,4.2-i*.144,z-3,.17,.042,6.5,palette.steel);
  box(7.47,1.37,z-2,.13,2.46,3.67,palette.black);
  box(7.37,.93,z-2,.05,1.21,3.55,palette.glass,2);
  box(7.28,1.61,z-2,.08,.048,3.34,palette.cyan,3);
  for(let i=0;i<7;i++) box(7.34,.96,z-3.54+i*.52,.056,1.23,.035,palette.steel);
}
for(let z=-52;z<8;z+=10) {
  box(1.37,.43,z,1.0,.14,2.43,palette.black);
  box(1.37,.18,z-.77,.6,.34,.15,palette.steel);
  box(1.37,.18,z+.77,.6,.34,.15,palette.steel);
  for(let i=0;i<5;i++) box(.90+i*.23,.515,z,.175,.064,2.44,0x9c7658);
}

// Stair treads, lit nosings and the upper access walkway.
const stairX=5.55, stairZ=-3.3, steps=20, stairRun=.36, stairRise=.174;
for(let i=0;i<steps;i++) {
  const stepZ=stairZ-i*stairRun, top=(i+1)*stairRise;
  box(stairX,top/2,stepZ,2.25,top,stairRun,0x445157);
  box(stairX,top+.012,stepZ+.159,2.18,.024,.044,palette.light,3);
  for(const x of [4.12,6.44]) {
    if(i%3===0) box(x,top+.47,stepZ,.05,.97,.06,palette.steel);
  }
}
for(const x of [4.12,6.44]) {
  slopingRail(x,1.12,stairZ+.18,4.42,stairZ-19*stairRun-.18,.095,palette.amber,3);
}
box(5.64,3.28,-15,2.97,.41,9.23,palette.steel);
railing(4.15,3.48,-15,9.2);

// Far tunnel and departures signage.
box(2.1,4.0,-57.7,11.3,8.2,.5,palette.wall);
box(-8.98,3.9,-57.7,4.55,8.0,.5,palette.wall);
box(-6.14,3.9,-57.7,.73,8.0,.5,palette.wall);
box(-7.5,4.7,-57.1,4.74,2.1,.38,palette.black);
box(1.6,2.35,-57.36,.1,4.35,.2,palette.copper);
box(3.5,2.35,-57.36,.1,4.35,.2,palette.copper);
sign(1.05,3.15,-3.15,4.6,.90,'NÁSTUPIŠTĚ  4','23:57    /    POSLEDNÍ VLAK');
sign(1.90,4.56,-17.2,4.6,.86,'ODJEZDY','23:57   •   CÍL NEUVEDEN','#91dce3');
sign(5.58,4.38,-13.93,2.66,.68,'MEZIPATRO','SERVISNÍ PŘÍSTUP');
sign(7.31,2.32,4,3.16,.63,'VÝCHOD','MĚSTSKÝ OKRUH','#91dce3',true);
sign(7.31,2.32,-13.93,3.16,.63,'TECHNIKA','POUZE PRO OBSLUHU','#91dce3',true);
sign(2.58,3.43,-56.92,4.02,.74,'KONEC NÁSTUPIŠTĚ','VSTUP DO TUNELU ZAKÁZÁN');

function uploadMesh() {
  if(flat) {
    const object={faces};
    faces=[];
    return object;
  }
  const buffer=gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
  gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(mesh),gl.STATIC_DRAW);
  const object={buffer,count:mesh.length/12};
  mesh=[];
  return object;
}

const station=uploadMesh();

// Train body, doors and interior glimpsed through lit windows.
for(let wagon=0;wagon<3;wagon++){
  const z=4.5-wagon*13.4,x=-7.45;
  box(x,1.03,z,2.77,2.91,12.95,0x64767a);
  box(x,2.54,z,2.58,.22,12.84,0x364b54);
  box(x,2.71,z,2.13,.15,12.55,palette.black);
  box(x,2.82,z,1.00,.16,2.17,palette.steel);
  box(x,2.94,z,.75,.09,1.57,palette.black);
  box(x,-.39,z,2.61,.3,12.82,palette.black);
  for(const side of [-1,1]){
    const edge=x+side*1.394;
    box(edge,.30,z,.042,.25,12.89,0xb8773e);
    box(edge,.52,z,.048,.045,12.83,palette.amber,3);
    box(edge,2.34,z,.04,.055,12.79,0x9ea9aa);
    for(let i=0;i<6;i++) {
      const windowZ=z-5.03+i*2.00;
      const isDoor=i===1||i===4;
      const w=isDoor?1.18:1.55;
      if(isDoor){
        box(edge,.99,windowZ,.07,2.26,1.38,0x374b53);
        box(edge+side*.044,.40,windowZ,.051,.035,1.34,palette.amber,3);
      }
      box(edge+side*.045,1.58,windowZ,.063,.95,w+.14,palette.black);
      box(edge+side*.082,1.59,windowZ,.018,.8,w,0x72828a,2);
      box(edge+side*.096,1.87,windowZ,.021,.063,w-.04,palette.light,3);
      box(edge+side*.094,1.34,windowZ,.02,.113,w-.16,0x46534d);
      for(const offset of [-.31,.29]) {
        box(edge+side*.098,1.42,windowZ+offset,.019,.41,.036,palette.steel);
      }
      box(edge+side*.108,1.57,windowZ,.029,.87,.03,palette.black);
    }
  }
  for(const delta of [-5.08,5.08]) box(x,-.52,z+delta,2.88,.45,1.04,palette.black);
  const end=z+6.49;
  box(x,1.35,end,2.52,2.34,.18,palette.black);
  box(x,1.69,end+.105,1.92,1.02,.033,0x3f6474,2);
  box(x,1.18,end+.155,2.16,.038,.045,palette.amber,3);
  for(const dx of [-.85,.85]) box(x+dx,.37,end+.135,.30,.15,.055,0xc53327,3);
  box(x,.87,end+.16,.91,.19,.065,palette.steel);
}
const train=uploadMesh();

// Lit boarding aperture and a service doorway across the tracks.
box(-6.026,1.04,7.47,.07,2.21,1.40,0x10191d);
box(-5.980,1.99,7.47,.032,.082,1.31,palette.light,3);
box(-5.981,.18,7.47,.058,.10,1.36,palette.amber,3);
box(-5.982,1.08,6.76,.04,2.19,.065,palette.ivory);
box(-5.982,1.08,8.18,.04,2.19,.065,palette.ivory);
const boardingDoor=uploadMesh();

box(-11.38,1.34,6.22,.19,2.66,1.65,0x152329);
for(const z of [5.51,6.93]) box(-11.19,1.35,z,.12,2.68,.045,palette.cyan,3);
box(-11.19,2.70,6.22,.13,.05,1.46,palette.cyan,3);
box(-11.18,1.28,5.81,.06,.085,.19,palette.amber,3);
sign(-11.17,2.29,6.22,.77,.27,'17','SERVIS','#91dce3',true,1);
const serviceDoor=uploadMesh();
box(-11.26,1.28,6.22,.06,2.36,1.41,0x41545a);
const servicePanel=uploadMesh();
box(-11.33,.81,6.22,.11,.08,.91,palette.copper);
box(-11.25,.875,6.22,.16,.045,.58,palette.ivory);
box(-11.19,.926,6.22,.052,.045,.51,palette.light,3);
const archiveDesk=uploadMesh();

const cast = [
  {name:'Hilda',x:-2.38,z:5.72,coat:0x36797e,pants:0x26373e,skin:0xc9a48a,hair:0x543b32,accent:0xb0a984,height:1.64},
  {name:'Zdeněk',x:-1.22,z:4.54,coat:0x354d70,pants:0x242c43,skin:0xc8a486,hair:0x4c4943,accent:0x7d99b7,height:1.80},
  {name:'Adam',x:.14,z:4.78,coat:0x996c3c,pants:0x343936,skin:0xc49978,hair:0x42322b,accent:0xc18a4a,height:1.86},
  {name:'Držitel jízdenky',x:1.26,z:5.70,coat:0x645460,pants:0x303342,skin:0xd9b39a,hair:0x3e3134,accent:0x967f9a,height:1.72}
];

function roundShape(cx,cy,cz,rx,ry,rz,color,rings=5,sides=10){
  function point(lat,lon){
    const nx=Math.cos(lat)*Math.cos(lon),ny=Math.sin(lat),nz=Math.cos(lat)*Math.sin(lon);
    return [cx+nx*rx,cy+ny*ry,cz+nz*rz];
  }
  for(let i=0;i<rings;i++) for(let j=0;j<sides;j++){
    const a=-Math.PI/2+i*Math.PI/rings,b=a+Math.PI/rings;
    const c=j*2*Math.PI/sides,d=c+2*Math.PI/sides;
    const lat=(a+b)/2,lon=(c+d)/2;
    quad([point(a,c),point(a,d),point(b,d),point(b,c)],
      [Math.cos(lat)*Math.cos(lon),Math.sin(lat),Math.cos(lat)*Math.sin(lon)],color);
  }
}

function buildPerson(c){
  const k=c.height/1.76;
  for(const side of [-1,1]){
    const x=side*.116;
    roundShape(x,.41*k,0,.098,.41*k,.107,c.pants,4,8);
    roundShape(x,.073*k,.059,.106,.064*k,.155,palette.black,3,8);
    roundShape(side*.243,1.10*k,0,.091,.226*k,.11,c.coat,4,8);
    roundShape(side*.272,.891*k,.025,.077,.153*k,.085,c.coat,4,8);
    roundShape(side*.275,.745*k,.065,.060,.082*k,.066,c.skin,4,8);
  }
  roundShape(0,1.095*k,0,.22,.337*k,.138,c.coat);
  roundShape(0,.88*k,.006,.183,.123*k,.12,c.coat,4,8);
  box(0,1.123*k,.139,.028,.394*k,.016,c.accent);
  roundShape(0,1.421*k,0,.068,.106*k,.069,c.skin,4,8);
  roundShape(0,1.585*k,.027,.118,.165*k,.112,c.skin);
  roundShape(0,1.694*k,-.004,.126,.091*k,.122,c.hair);
  for(const side of [-1,1]){
    roundShape(side*.115,1.568*k,.019,.027,.053*k,.032,c.skin,4,8);
    box(side*.047,1.599*k,.129,.036,.015,.017,0x272326);
  }
  roundShape(0,1.566*k,.135,.028,.044*k,.037,c.skin,4,8);
  box(0,1.514*k,.124,.053,.012,.02,0x815b55);
  if(c.name==='Hilda') {
    roundShape(0,1.57*k,-.077,.129,.198*k,.106,c.hair);
    roundShape(0,1.393*k,.012,.134,.069*k,.118,c.accent,4,10);
  }
  if(c.name==='Zdeněk'){
    for(const side of [-1,1]) box(side*.053,1.601*k,.141,.064,.043,.012,0x354a59,2);
    box(0,1.601*k,.149,.032,.012,.012,palette.black);
  }
  if(c.name==='Držitel jízdenky') box(.30,.755*k,.116,.135,.08,.019,0xf5c879,3);
  return uploadMesh();
}
cast.forEach(person=>{person.mesh=buildPerson(person);});

// Interior uses the same camera and geometry as the platform.
box(0,-.17,-2.5,2.88,.34,15.2,palette.stone,1);
box(0,2.56,-2.5,2.89,.2,15.2,palette.steel);
for(const side of [-1,1]){
  const x=side*1.41;
  box(x,1.18,-2.5,.15,2.36,15.2,0x5d6668);
  box(x-side*.088,.55,-2.5,.036,.17,14.9,palette.amber,3);
  for(let z=3;z>-10;z-=2.2){
    box(x-side*.093,1.52,z,.027,.86,1.56,0x415a68,2);
    box(x-side*.113,2.0,z,.04,.05,1.61,palette.cyan,3);
    box(side*.94,.47,z+.53,.65,.14,.56,0x77494a);
    box(side*.94,.78,z+.76,.64,.65,.15,0x8e5454);
    box(side*.83,.76,z-.24,.68,.054,.61,0x87806c);
    box(side*.97,.38,z-.24,.071,.73,.081,palette.steel);
  }
  box(side*.58,2.46,-2.5,.07,.07,14.2,palette.light,3);
}
box(0,1.22,-9.6,2.77,2.5,.27,palette.steel);
box(-.91,1.18,-9.41,1.02,2.35,.20,palette.steel);
box(.91,1.18,-9.41,1.02,2.35,.20,palette.steel);
box(0,.66,-9.41,.63,.075,.29,palette.copper);
sign(0,2.35,-9.19,.73,.23,'17','KUPÉ','#ffd18b');
const carriage=uploadMesh();
box(0,1.12,-9.25,.95,2.20,.10,0x5b4744);
box(0,1.69,-9.18,.64,.47,.03,0x374a4d,2);
const compartmentPanel=uploadMesh();


const atlas=document.createElement('canvas');
atlas.width=2048;
atlas.height=512;
const pen=atlas.getContext('2d');
for(const [index,{title,sub,accent}] of signs.entries()){
  const x=(index%4)*512,y=Math.floor(index/4)*128;
  pen.fillStyle='#111e26';
  pen.fillRect(x,y,512,128);
  pen.fillStyle=accent;
  pen.fillRect(x+12,y+15,7,98);
  pen.font='bold 46px Arial';
  pen.fillText(title,x+37,y+59,450);
  pen.fillStyle='#c8d2d3';
  pen.font='bold 20px Arial';
  pen.fillText(sub,x+39,y+98,444);
}
if (gl) {
  const texture=gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D,texture);
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,atlas);
  gl.generateMipmap(gl.TEXTURE_2D);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
  gl.uniform1i(uniforms.Sign,0);
}

function render(object,x=0,y=0,z=0) {
  gl.uniform3f(uniforms.Offset,x,y,z);
  gl.bindBuffer(gl.ARRAY_BUFFER,object.buffer);
  for(const [location,size,offset] of slots) {
    gl.enableVertexAttribArray(location);
    gl.vertexAttribPointer(location,size,gl.FLOAT,false,48,offset*4);
  }
  gl.drawArrays(gl.TRIANGLES,0,object.count);
}

function renderFlat(width,height,fov,sy,cy,sp,cp,objects) {
  flat.fillStyle='#13242c';
  flat.fillRect(0,0,width,height);
  const focal=height*.5*fov, hw=width*.5, hh=height*.5;
  const queue=[];
  const near=.085;
  for(const [object,offsetX,offsetY,offsetZ] of objects) {
    for(const face of object.faces) {
      const [x,y,z]=face.center;
      const dx=x+offsetX-player.x,dy=y+offsetY-player.y,dz=z+offsetZ-player.z;
      const [nx,ny,nz]=face.normal;
      if(dx*nx+dy*ny+dz*nz>=0 || Math.abs(dz)>78) continue;
      const depth=(dx*sy-dz*cy)*cp+dy*sp;
      const view=face.corners.map(([x,y,z])=>{
        const rx=x+offsetX-player.x,ry=y+offsetY-player.y,rz=z+offsetZ-player.z;
        const forward=rx*sy-rz*cy;
        return [rx*cy+rz*sy,ry*cp-forward*sp,forward*cp+ry*sp];
      });
      if(view.every(point=>point[2]<near)) continue;
      const points=[];
      for(let i=0;i<4;i++){
        const a=view[i],b=view[(i+1)%4];
        if(a[2]>=near) points.push(a);
        if((a[2]<near)!==(b[2]<near)){
          const t=(near-a[2])/(b[2]-a[2]);
          points.push([a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,near]);
        }
      }
      const polygon=points.map(([x,y,z])=>[hw+x*focal/z,hh-y*focal/z]);
      if(polygon.every(p=>p[0]<0)||polygon.every(p=>p[0]>width)||
        polygon.every(p=>p[1]<0)||polygon.every(p=>p[1]>height)) continue;
      queue.push({face,polygon,depth});
    }
  }
  // Paint the deck first. Its broad tiles should sit behind the feet of nearby characters.
  queue.sort((a,b)=>Number(b.face.material===1)-Number(a.face.material===1)||b.depth-a.depth);
  for(const {face,polygon,depth} of queue){
    const {rgb,material,normal,center,uv}=face;
    const bay=((center[2]+4)%8+8)%8-4;
    const shade=(.53+.25*normal[1]+.085*normal[0]+.1*normal[2])*(1-.025*Math.abs(bay));
    const fog=1-Math.exp(-depth*depth*.00031);
    const color=material===5?[1-power*.77,.23+power*.69,.09+power*.56]:rgb;
    const channels=color.map((value,i)=>{
      const lit=material===3||material===5?value:value*shade+.044+i*.018;
      return Math.round(255*Math.min(1,lit*(1-fog)+[.075,.136,.17][i]*fog));
    });
    flat.beginPath();
    for(const [x,y] of polygon) flat.lineTo(x,y);
    flat.closePath();
    flat.fillStyle='rgb('+channels.join(',')+')';
    flat.fill();
    if(material===1) {
      flat.strokeStyle='#26363cb5';
      flat.lineWidth=.85;
      flat.stroke();
    }
    if(material===4 && polygon.length===4) {
      const ax=uv[0][0]*2048,ay=uv[3][1]*512;
      const [bottomLeft,,topRight,topLeft]=polygon;
      flat.save();
      flat.clip();
      flat.globalAlpha=1-fog*.8;
      flat.transform((topRight[0]-topLeft[0])/512,(topRight[1]-topLeft[1])/512,
        (bottomLeft[0]-topLeft[0])/128,(bottomLeft[1]-topLeft[1])/128,topLeft[0],topLeft[1]);
      flat.drawImage(atlas,ax,ay,512,128,0,0,512,128);
      flat.restore();
    }
  }
}

const platformView={x:2.13,y:1.55,z:10.80,yaw:-.43,pitch:.012};
const carriageView={x:-.12,y:1.55,z:2.5,yaw:.006,pitch:-.019};
const doorwayView={x:-.82,y:1.55,z:7.8,yaw:-1.43,pitch:-.01};
const sceneViews={platform:platformView,carriage:carriageView,departure:doorwayView,revealed:doorwayView,returned:platformView};
const player={...platformView};
const labels = cast.map(person=>{
  const label=document.createElement('span');
  label.className='nameplate';
  label.textContent=person.name;
  $('cast').append(label);
  return label;
});

let current=null, currentId=null, scene='platform', fromView=platformView, nextView=platformView;
let sceneStarted=0, cameraStarted=0, now=0, lookX=0, lookY=0, drag=null;
let audio, ambientGain, rumble, muted=false;
const sounds=Boolean(window.AudioContext||window.webkitAudioContext);
$('mute').hidden=!sounds;

function soundOn() {
  const Audio = window.AudioContext || window.webkitAudioContext;
  if (!Audio) return;
  if(!audio) {
    audio=new Audio();
    ambientGain=audio.createGain();
    ambientGain.gain.value=0;
    ambientGain.connect(audio.destination);
    rumble=audio.createOscillator();
    rumble.type='triangle';
    rumble.frequency.value=47;
    rumble.connect(ambientGain);
    rumble.start();
  }
  audio.resume().catch(()=>{});
}

$('mute').addEventListener('click',()=>{
  muted=!muted;
  $('mute').textContent=muted?'Zvuk vypnutý':'Zvuk zapnutý';
  $('mute').setAttribute('aria-pressed',String(muted));
});

function changeNode(id){
  const node=story[id];
  const targetScene=node.scene||'platform';
  if(targetScene!==scene) {
    fromView=sceneViews[scene];
    nextView=sceneViews[targetScene];
    cameraStarted=now;
    if(targetScene!=='revealed'){
      sceneStarted=now;
      lookX=0;
      lookY=0;
    }
  }
  scene=targetScene;
  current=node;
  currentId=id;
  $('speaker').textContent=node.speaker;
  $('line').textContent=node.line;
  $('next').hidden=!node.next;
  $('yes').hidden=!node.yes;
  $('no').hidden=!node.no;
  $('restart').hidden=!node.end;
  if(node.yes){
    $('yes').textContent='ANO · '+node.yes[1];
    $('no').textContent='NE · '+node.no[1];
  }
  const action=$(!node.next?(node.yes?'yes':'restart'):'next');
  action.focus({preventScroll:true});
  labels.forEach((label,index)=>{
    label.dataset.speaking=String(node.speaker===cast[index].name);
  });
}

function startStory(){
  soundOn();
  $('intro').hidden=true;
  $('dialog').hidden=false;
  changeNode('arrival');
}

$('start').addEventListener('click',startStory);
$('restart').addEventListener('click',startStory);
$('next').addEventListener('click',()=>{if(current?.next) changeNode(current.next);});
$('yes').addEventListener('click',()=>{if(current?.yes) changeNode(current.yes[0]);});
$('no').addEventListener('click',()=>{if(current?.no) changeNode(current.no[0]);});
window.addEventListener('keydown',event=>{
  if(event.repeat||event.ctrlKey||event.metaKey||!current?.yes) return;
  if(event.key==='1') changeNode(current.yes[0]);
  if(event.key==='2') changeNode(current.no[0]);
});

canvas.addEventListener('pointerdown',event=>{
  drag={id:event.pointerId,x:event.clientX,y:event.clientY};
  canvas.setPointerCapture(event.pointerId);
});
canvas.addEventListener('pointermove',event=>{
  if(drag?.id!==event.pointerId) return;
  lookX=Math.max(-1.18,Math.min(1.18,lookX+(event.clientX-drag.x)*.0032));
  lookY=Math.max(-.45,Math.min(.45,lookY-(event.clientY-drag.y)*.003));
  drag={id:drag.id,x:event.clientX,y:event.clientY};
});
const endDrag=event=>{if(drag?.id===event.pointerId) drag=null;};
for(const event of ['pointerup','pointercancel','lostpointercapture']) canvas.addEventListener(event,endDrag);

const lerp=(a,b,t)=>a+(b-a)*t;
const clamp=t=>Math.max(0,Math.min(1,t));
function frame(stamp){
  now=stamp/1000;
  const age=Math.max(0,now-sceneStarted), pan=clamp((now-cameraStarted)*1.25);
  const smooth=pan*pan*(3-2*pan);
  const cinematic=scene==='carriage'||scene==='returned';
  if(cinematic&&pan<1) {
    Object.assign(player,nextView);
  } else {
    for(const key of Object.keys(platformView)) player[key]=lerp(fromView[key],nextView[key],smooth);
  }
  player.yaw+=lookX;
  player.pitch+=lookY;
  if(!current) player.yaw+=Math.sin(now*.55)*.018;
  $('transition').style.opacity=cinematic&&age<.55?String(1-age/.55):'0';
  if(ambientGain) {
    const departure=scene==='departure'||scene==='revealed';
    rumble.frequency.value=departure?47+Math.min(age,8)*8:47;
    ambientGain.gain.value=muted?0:(departure ? .011+.029*Math.exp(-((age-2.5)**2)/3):.012);
  }
  const mobile=canvas.clientWidth<canvas.clientHeight;
  const scale=flat?Math.min(1,1100/canvas.clientWidth,800/canvas.clientHeight):Math.min(devicePixelRatio||1,1.45);
  const width=Math.round(canvas.clientWidth*scale),height=Math.round(canvas.clientHeight*scale);
  if(canvas.width!==width||canvas.height!==height){
    canvas.width=width;
    canvas.height=height;
    if(gl) gl.viewport(0,0,width,height);
  }
  const {yaw,pitch}=player;
  const sy=Math.sin(yaw),cy=Math.cos(yaw),sp=Math.sin(pitch),cp=Math.cos(pitch);
  const vertical=mobile?1.10*width/height:1.62;
  const inside=scene==='carriage';
  const afterDeparture=scene==='departure'||scene==='revealed';
  const trainOffset=afterDeparture?-age*age*2.7:0;
  const objects=inside?[[carriage,0,0,0]]:[[station,0,0,0],[serviceDoor,0,0,0]];
  if(inside){
    if(currentId==='meeting') {
      objects.push([compartmentPanel,.94,0,0],[cast[3].mesh,0,0,-8.92]);
    } else {
      objects.push([compartmentPanel,0,0,0]);
    }
  } else if(currentId==='archive'){
    objects.push([servicePanel,0,0,.91],[archiveDesk,0,0,0]);
  } else {
    objects.push([servicePanel,0,0,0]);
  }
  if(!inside&&trainOffset>-76) objects.push([train,0,0,trainOffset],[boardingDoor,0,0,trainOffset]);
  for(const [index,person] of cast.entries()){
    if(inside&&index!==3) continue;
    const px=inside ? .32:person.x,pz=inside?-2.8:person.z;
    const talking=labels[index].dataset.speaking==='true';
    const py=Math.sin(now*(talking?3.5:1.7)+index)*.013;
    objects.push([person.mesh,px,py,pz]);
  }
  if(flat) {
    renderFlat(width,height,vertical,sy,cy,sp,cp,objects);
  } else {
    gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
    gl.uniform3f(uniforms.Eye,player.x,player.y,player.z);
    gl.uniform3f(uniforms.Forward,sy*cp,sp,-cy*cp);
    gl.uniform3f(uniforms.Right,cy,0,sy);
    gl.uniform3f(uniforms.Up,-sy*sp,cp,cy*sp);
    gl.uniform2f(uniforms.Scale,vertical*height/width,vertical);
    gl.uniform1f(uniforms.Time,now);
    gl.uniform1f(uniforms.Power,inside?1:0);
    for(const object of objects)render(...object);
  }
  const cssWidth=canvas.clientWidth, cssHeight=canvas.clientHeight;
  const focal=cssHeight*.5*vertical;
  for(const [index,person] of cast.entries()) {
    const label=labels[index];
    const px=(inside ? .32:person.x)-player.x, pz=(inside?-2.8:person.z)-player.z;
    const py=person.height+.13-player.y;
    const forward=px*sy-pz*cy,depth=forward*cp+py*sp;
    const left=cssWidth*.5+(px*cy+pz*sy)*focal/depth;
    const top=cssHeight*.5-(py*cp-forward*sp)*focal/depth;
    label.hidden=!current||depth<.3||inside&&index!==3||left<25||left>cssWidth-25||top<60||top>cssHeight*.76;
    if(!label.hidden){
      label.style.left=left+'px';
      label.style.top=top+'px';
    }
  }
  requestAnimationFrame(frame);
}

requestAnimationFrame(frame);
