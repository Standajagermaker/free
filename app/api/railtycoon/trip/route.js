import {NextResponse} from "next/server";
export const dynamic="force-dynamic";
export async function GET(req){
try{const id=new URL(req.url).searchParams.get("id");if(!id||id.length>1000)return NextResponse.json({error:"Invalid trip ID"},{status:400});
const q=new URLSearchParams({tripId:id,detailedLegs:"true"});
let r=await fetch("https://api.transitous.org/api/v6/trip?"+q,{next:{revalidate:60},signal:AbortSignal.timeout(12000),headers:{"User-Agent":"RailTycoon/0.04 (https://feelfree2.vercel.app/railtycoon)"}});
if(r.status===404)r=await fetch("https://api.transitous.org/api/v5/trip?"+q,{next:{revalidate:60},signal:AbortSignal.timeout(10000)});
if(!r.ok)throw Error("Trip HTTP "+r.status);const d=await r.json();if(!Array.isArray(d.legs))throw Error("Trip details unavailable");
return NextResponse.json({legs:d.legs.map(l=>({agencyName:l.agencyName,mode:l.mode,from:l.from,to:l.to,intermediateStops:l.intermediateStops,legGeometry:l.legGeometry,realTime:l.realTime,displayName:l.displayName}))});
}catch(e){return NextResponse.json({error:e.message},{status:502})}}
