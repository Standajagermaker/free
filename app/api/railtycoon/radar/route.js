import {NextResponse} from "next/server";
export const dynamic="force-dynamic";
export async function GET(req){
try{
const q=new URL(req.url).searchParams;
const region=q.get("region")||"central";
const bounds={central:["46,9","51,17"],west:["46,2","51,9"],north:["51,5","55,15"],east:["46,17","51,24"]}[region]||["46,9","51,17"];
const now=Math.floor(Date.now()/60000)*60000;
const params=new URLSearchParams({min:bounds[0],max:bounds[1],zoom:"7",precision:"5",startTime:new Date(now-60000).toISOString(),endTime:new Date(now+120000).toISOString()});
let response=await fetch("https://api.transitous.org/api/v6/map/trips?"+params,{next:{revalidate:60},signal:AbortSignal.timeout(15000),headers:{"User-Agent":"RailTycoon/0.03 (https://feelfree2.vercel.app/railtycoon)",Accept:"application/json"}});
if(response.status===404){response=await fetch("https://api.transitous.org/api/v5/map/trips?"+params,{next:{revalidate:60},signal:AbortSignal.timeout(12000)});}
if(!response.ok)throw Error("Transitous HTTP "+response.status);
const rows=await response.json();if(!Array.isArray(rows))throw Error("Unexpected response");
const modes=new Set(["RAIL","HIGHSPEED_RAIL","LONG_DISTANCE","NIGHT_RAIL","REGIONAL_FAST_RAIL","REGIONAL_RAIL","SUBURBAN","METRO"]);
const segments=rows.filter(s=>modes.has(s.mode)&&s.polyline&&Array.isArray(s.trips)).map(s=>({trips:s.trips,mode:s.mode,from:s.from?.name,to:s.to?.name,departure:s.departure,arrival:s.arrival,scheduledArrival:s.scheduledArrival,realTime:s.realTime,polyline:s.polyline}));
return NextResponse.json({segments,source:"Transitous / MOTIS",fetchedAt:new Date().toISOString()},{headers:{"Cache-Control":"public, s-maxage=60, stale-while-revalidate=30"}});
}catch(e){return NextResponse.json({error:String(e.message)},{status:502});}
}