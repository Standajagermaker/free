import {validateLevels,uuid} from "../../../public/mindmix/verify.js";
export const dynamic="force-dynamic";
export const runtime="nodejs";
const reply=(body,status=200)=>Response.json(body,{status,headers:{"Cache-Control":"no-store"}});
const langs=new Set(["cs","de","en"]),modes=new Set(["daily","random","duel"]),deviceTypes=new Set(["mobile","tablet","desktop","unknown"]);
const dayOK=v=>typeof v==="string"&&/^\d{4}-\d{2}-\d{2}$/.test(v)&&Number.isFinite(Date.parse(v))&&new Date(v).toISOString().slice(0,10)===v;
async function rpc(name,payload){
 const base=process.env.SUPABASE_URL||process.env.NEXT_PUBLIC_SUPABASE_URL,key=process.env.SUPABASE_SERVICE_ROLE_KEY;
 if(!base||!key)throw new Error("storage unavailable");
 const res=await fetch(base.replace(/\/$/,"")+"/rest/v1/rpc/"+name,{method:"POST",headers:{apikey:key,Authorization:"Bearer "+key,"Content-Type":"application/json"},body:JSON.stringify(payload),cache:"no-store"});
 if(!res.ok){let detail={};try{detail=await res.json()}catch{};console.error("mindmix RPC",name,res.status,detail.code||"");let err=new Error("storage error");err.status=detail.code==="22023"?422:503;throw err;}
 if(res.status===204)return null;let raw=await res.text();return raw?JSON.parse(raw):null;
}
export async function GET(request){
 try{
 const u=new URL(request.url),id=u.searchParams.get("challenge"),lang=u.searchParams.get("lang")||"cs",mode=u.searchParams.get("mode")||"daily",day=u.searchParams.get("day")||new Date().toISOString().slice(0,10);
 if(id){if(!uuid(id))return reply({error:"Invalid challenge"},400);let row=await rpc("mindmix_challenge",{p_id:id});return row?reply(row):reply({error:"Challenge not found"},404)}
 if(!langs.has(lang)||!modes.has(mode)||!dayOK(day))return reply({error:"Invalid board"},400);
 return reply(await rpc("mindmix_board",{p_lang:lang,p_mode:mode,p_day:day}));
 }catch(e){return reply({error:"Leaderboard unavailable"},e.status||503)}
}
export async function POST(request){
 const origin=request.headers.get("origin");if(origin&&origin!==new URL(request.url).origin)return reply({error:"Invalid origin"},403);
 let b;try{if(Number(request.headers.get("content-length")||0)>200000)return reply({error:"Too large"},413);let raw=await request.text();if(raw.length>200000)return reply({error:"Too large"},413);b=JSON.parse(raw)}catch{return reply({error:"Invalid data"},400)}
 if(!b||!uuid(b.token))return reply({error:"Invalid profile"},400);
 try{
 if(b.action==="forget"){await rpc("mindmix_forget",{p_token:b.token});return reply({ok:true})}
 if(!uuid(b.run)||typeof b.nickname!=="string"||b.nickname.trim().length<1||b.nickname.trim().length>24||/[\u0000-\u001f\u007f]/.test(b.nickname)||!deviceTypes.has(b.device)||!modes.has(b.mode)||!langs.has(b.lang)||!dayOK(b.day)||typeof b.seed!=="string"||b.seed.length>120||typeof b.final!=="boolean"||!(b.target===null||uuid(b.target)))return reply({error:"Invalid run"},400);
 if(b.mode==="daily"&&(b.seed!=="daily:"+b.day||b.levels?.length>5)||b.mode==="random"&&!b.seed.startsWith("random:")||b.mode!=="duel"&&b.target!==null||b.mode==="duel"&&!b.target&&(!b.seed.startsWith("duel:")||b.levels?.length>5))return reply({error:"Invalid seed"},400);
 if(b.target){let rival=await rpc("mindmix_challenge",{p_id:b.target});if(!rival||rival.seed!==b.seed||rival.lang!==b.lang||b.levels?.length>rival.count)return reply({error:"Invalid challenge"},422)}
 const levels=validateLevels(b.seed,b.lang,b.levels);if(!levels)return reply({error:"Invalid level solution"},422);
 const result=await rpc("mindmix_record",{p_token:b.token,p_run:b.run,p_nickname:b.nickname.trim(),p_device:b.device,p_mode:b.mode,p_seed:b.seed,p_lang:b.lang,p_day:b.day,p_levels:levels,p_final:b.final,p_target:b.target});
 return reply(result,201);
 }catch(e){return reply({error:"Score could not be saved"},e.status||503)}
}
