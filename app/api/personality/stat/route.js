export const dynamic = "force-dynamic";
const devices = new Set(["mobile", "tablet", "desktop"]);
const countries = new Set(["CZ", "DE", "AT", "SK", "CH", "OTHER", "NONE"]);
const reply=(body,status=200)=>Response.json(body,{status,headers:{"Cache-Control":"no-store"}});
export async function POST(request) {
  // Do not receive or persist names, answers, IP addresses, user agents or IDs.
  // Only consented, coarse completion statistics in the existing site_visits table.
  if (Number(request.headers.get("content-length")||0)>256) return reply({error:"Too large"},413);
  let body;
  try { const raw=await request.text(); if(raw.length>256) return reply({error:"Too large"},413); body=JSON.parse(raw); } catch { return reply({error:"Invalid request"},400); }
  if (!body || typeof body!=="object" || Object.keys(body).length!==2 || !devices.has(body.device) || !countries.has(body.country)) return reply({error:"Invalid statistic"},400);
  const base=process.env.NEXT_PUBLIC_SUPABASE_URL, key=process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!base || !key) return reply({error:"Unavailable"},503);
  try {
    const res=await fetch(base+"/rest/v1/site_visits",{method:"POST",headers:{apikey:key,Authorization:"Bearer "+key,"Content-Type":"application/json",Prefer:"return=minimal"},body:JSON.stringify({page:"personality-complete:"+body.device+":"+body.country}),cache:"no-store"});
    return res.ok ? reply({ok:true},201) : reply({error:"Unavailable"},503);
  } catch { return reply({error:"Unavailable"},503); }
}
