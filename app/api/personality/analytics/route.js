import { createHash } from "node:crypto";
export const dynamic = "force-dynamic";
export const runtime = "nodejs";
const events = new Set(["visit","identify","start","complete","forget"]);
const devices = new Set(["mobile","tablet","desktop","unknown"]);
const uuid = v => typeof v==="string" && /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(v);
const reply=(body,status=200)=>Response.json(body,{status,headers:{"Cache-Control":"no-store"}});
async function rpc(name, payload) {
  const base=process.env.NEXT_PUBLIC_SUPABASE_URL, key=process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!base||!key) throw Error("Unavailable");
  const res=await fetch(base+"/rest/v1/rpc/"+name,{method:"POST",headers:{apikey:key,Authorization:"Bearer "+key,"Content-Type":"application/json"},body:JSON.stringify(payload),cache:"no-store"});
  if(!res.ok) throw Error("Unavailable");
  if(res.status===204) return null;
  const raw=await res.text();
  return raw ? JSON.parse(raw) : null;
}
export async function GET() {
  try { return reply(await rpc("hpi_analytics_summary",{})); }
  catch { return reply({error:"Unavailable"},503); }
}
export async function POST(request) {
  if(Number(request.headers.get("content-length")||0)>512) return reply({error:"Too large"},413);
  let b;
  try { const raw=await request.text(); if(raw.length>512) return reply({error:"Too large"},413); b=JSON.parse(raw); }
  catch { return reply({error:"Invalid request"},400); }
  if(!b||typeof b!=="object"||Object.keys(b).length!==4||!events.has(b.event)||!devices.has(b.device)||typeof b.reload!=="boolean"||!(b.browser===null||uuid(b.browser))||((b.event==="identify"||b.event==="forget")&&!b.browser)||(!b.browser&&b.device!=="unknown")) return reply({error:"Invalid event"},400);
  const hash=b.browser?createHash("sha256").update("hpi-v1:"+b.browser.toLowerCase()).digest("hex"):null;
  // Vercel provides a country code, not a location we need to look up.
  // Never read/store the source IP, provider, name, answers or user-agent.
  const header=b.browser&&b.event!=="forget" ? request.headers.get("x-vercel-ip-country") : null;
  const country=header&&/^[A-Z]{2}$/.test(header)?header:"XX";
  try {
    await rpc("hpi_analytics_record",{p_event:b.event,p_hash:hash,p_country:country,p_device:b.device,p_reload:b.reload&&(b.event==="visit"||b.event==="identify")});
    // A summary failure does not invalidate a successfully recorded event.
    try { return reply({ok:true,stats:await rpc("hpi_analytics_summary",{})},201); }
    catch { return reply({ok:true},201); }
  } catch { return reply({error:"Unavailable"},503); }
}
