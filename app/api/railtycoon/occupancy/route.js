import {NextResponse} from "next/server";
export async function GET(req){
const q=new URL(req.url).searchParams,name=q.get("name")||"",station=q.get("station")||"",departure=q.get("departure")||"",country=q.get("country"),origin=q.get("origin")||"";
if(!station||!name||name.length>60||station.length>150||!Number.isFinite(Date.parse(departure)))return NextResponse.json({error:"Invalid stop"},{status:400});
const date=new Intl.DateTimeFormat("sv-SE",{timeZone:"Europe/Zurich",year:"numeric",month:"2-digit",day:"2-digit"}).format(new Date(origin||departure));
const norm=s=>String(s||"").normalize("NFKC").replace(/\s+/g,"").toUpperCase();
try{
if(country==="CH"){
const time=new Date(Date.parse(departure)-5*60000);
const datetime=new Intl.DateTimeFormat("sv-SE",{timeZone:"Europe/Zurich",year:"numeric",month:"2-digit",day:"2-digit",hour:"2-digit",minute:"2-digit",hourCycle:"h23"}).format(time);
const r=await fetch("https://transport.opendata.ch/v1/stationboard?"+new URLSearchParams({station,datetime,limit:"30","transportations[]":"train"}),{next:{revalidate:1800},signal:AbortSignal.timeout(10000)});if(!r.ok)throw Error("Swiss forecast HTTP "+r.status);
const d=await r.json();const hits=(d.stationboard||[]).filter(j=>[j.name,j.category+" "+j.number].some(n=>norm(n)===norm(name))&&Math.abs(Date.parse(j.stop?.departure)-Date.parse(departure))<180000);
const level=n=>({1:"Low",2:"Medium",3:"High"})[n]||null;const s=hits.length===1?hits[0]?.stop?.prognosis:null;return NextResponse.json({first:level(s?.capacity1st),second:level(s?.capacity2nd),source:"transport.opendata.ch",kind:"forecast",matched:hits.length===1});
}
if(country==="DE"){
const key=process.env.BAHNHOFTAFEL_API_KEY;
if(!key)return NextResponse.json({available:false,reason:"German forecast requires provider API key"});
if(!/^(ICE|IC|EC|ECE|NJ|EN|FLX)\s*\d+$/i.test(name))return NextResponse.json({available:false,reason:"Regional train key unavailable"});
const r=await fetch("https://developer.bahnhoftafel.de/v1/trains/"+encodeURIComponent(name.trim().replace(/\s+/g,"_"))+"/occupancy?"+new URLSearchParams({date}),{headers:{Authorization:"Bearer "+key},next:{revalidate:1800},signal:AbortSignal.timeout(10000)});if(!r.ok)throw Error("German forecast HTTP "+r.status);
const d=await r.json();const hits=(d.stops||[]).filter(s=>norm(s.station?.name)===norm(station)&&Math.abs(Date.parse(s.departure)-Date.parse(departure))<180000);const s=hits.length===1?hits[0]:null;return NextResponse.json({first:s?.first_class||null,second:s?.second_class||null,source:"bahnhoftafel.de",kind:"forecast",matched:!!s,updatedAt:s?.updated_at||d.updated_at});
}
return NextResponse.json({available:false,reason:"No verified public occupancy feed for this train"});
}catch(e){return NextResponse.json({error:e.message},{status:502})}}
