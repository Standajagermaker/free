export const dynamic = "force-dynamic";
const okUUID = value => typeof value === "string" && /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value);
const deeds = new Set(["call","help","donate","thank","company","care","own"]);
const reply=(body,status=200)=>Response.json(body,{status,headers:{"Cache-Control":"no-store"}});
async function rpc(name,payload){
  const base=process.env.NEXT_PUBLIC_SUPABASE_URL, key=process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if(!base||!key)return {status:503};
  try{
    const res=await fetch(base+"/rest/v1/rpc/"+name,{method:"POST",headers:{apikey:key,Authorization:"Bearer "+key,"Content-Type":"application/json"},body:JSON.stringify(payload),cache:"no-store"});
    if(!res.ok){
      let detail={};try{detail=await res.json()}catch{}
      console.error("human_domino_rpc",name,res.status,detail.code||"");
      return {status:detail.code==="22023"?422:503};
    }
    return {status:200,data:await res.json()};
  }catch{return {status:503}}
}
export async function GET(request){
  const ref=new URL(request.url).searchParams.get("ref");
  if(ref&&!okUUID(ref))return reply({error:"Invalid invitation."},400);
  const result=await rpc("human_domino_stats",{p_ref:ref||null});
  if(result.status!==200)return reply({error:"Campaign counter temporarily unavailable."},result.status);
  return reply(result.data);
}
export async function POST(request){
  if(Number(request.headers.get("content-length")||0)>4096)return reply({error:"Request too large."},413);
  let b;try{b=await request.json()}catch{return reply({error:"Invalid request."},400)}
  if(!b||!okUUID(b.id)||!(b.parent===null||okUUID(b.parent))||b.parent===b.id||!deeds.has(b.deed)||b.completed!==true)return reply({error:"Invalid contribution."},400);
  const result=await rpc("human_domino_record",{p_id:b.id,p_parent:b.parent,p_deed:b.deed});
  if(result.status!==200)return reply({error:result.status===422?"Invitation invalid. Start a new chain.":"Could not record the deed. Please retry."},result.status);
  return reply(result.data,201);
}
