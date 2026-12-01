import {NextResponse} from "next/server";
export const dynamic="force-dynamic";
async function finland(){
const base="https://rata.digitraffic.fi/api/v1/";
const get=async p=>{const r=await fetch(base+p,{next:{revalidate:60},signal:AbortSignal.timeout(15000),headers:{"Digitraffic-User":"RailTycoon","Accept":"application/json"}});if(!r.ok)throw Error("Digitraffic HTTP "+r.status);return r.json()};
const [trains,locations,operators]=await Promise.all([get("live-trains?running_trains=true&train_categories=Cargo,Long-distance,Commuter"),get("train-locations/latest"),get("metadata/operators").catch(()=>[])]);
const loc=new Map(locations.map(l=>[l.departureDate+"/"+l.trainNumber,l]));
const ops=new Map(operators.map(o=>[o.operatorShortCode,o.operatorName]));
const segments=[];
for(const t of trains){if(t.cancelled||t.runningCurrently===false)continue;const l=loc.get(t.departureDate+"/"+t.trainNumber),p=l?.location?.coordinates;if(!p||!Number.isFinite(p[0])||!Number.isFinite(p[1])||Date.now()-Date.parse(l.timestamp)>600000)continue;
const id="fi:"+t.departureDate+":"+t.trainNumber;
const stops=t.timeTableRows||[],last=stops.filter(s=>s.actualTime).at(-1),next=stops.find(s=>!s.actualTime);
segments.push({trips:[{tripId:id,displayName:t.trainType+" "+t.trainNumber,agencyName:ops.get(t.operatorShortCode)||t.operatorShortCode}],mode:t.trainCategory==="Cargo"?"FREIGHT":"RAIL",gps:[p[1],p[0]],gpsTime:l.timestamp,speed:l.speed,from:stops[0]?.stationShortCode,to:stops.at(-1)?.stationShortCode,lastStop:last?.stationShortCode,nextStop:next?.stationShortCode,delay:last?.differenceInMinutes??null,realTime:true});}
return NextResponse.json({segments,source:"Fintraffic Digitraffic / CC BY 4.0",diagnostics:{trains:trains.length,locations:locations.length,freight:segments.filter(s=>s.mode==="FREIGHT").length},fetchedAt:new Date().toISOString()},{headers:{"Cache-Control":"public, s-maxage=60, stale-while-revalidate=30"}});
}

export async function GET(req){
try{
const q=new URL(req.url).searchParams;
const region=q.get("region")||"central";
if(region==="finland")return await finland();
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