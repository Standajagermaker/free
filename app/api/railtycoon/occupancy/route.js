import {NextResponse} from "next/server";
export async function GET(req){
const q=new URL(req.url).searchParams,station=q.get("station"),name=q.get("name"),departure=q.get("departure");
if(!station||!name||!departure||station.length>150||name.length>60||!Number.isFinite(Date.parse(departure)))return NextResponse.json({error:"Invalid stop"}, {status:400});
try{
const time=new Date(Date.parse(departure)-5*60000);
const parts=new Intl.DateTimeFormat("sv-SE",{timeZone:"Europe/Zurich",year:"numeric",month:"2-digit",day:"2-digit",hour:"2-digit",minute:"2-digit",hourCycle:"h23"}).format(time);
const params=new URLSearchParams({station,datetime:parts,limit:"30","transportations[]":"train"});
const r=await fetch("https://transport.opendata.ch/v1/stationboard?"+params,{next:{revalidate:1800},signal:AbortSignal.timeout(10000)});
if(!r.ok)throw Error("Forecast HTTP "+r.status);
const d=await r.json();const norm=s=>String(s||"").replace(/\s+/g,"").toUpperCase();
const hits=(d.stationboard||[]).filter(j=>[j.name,j.category+" "+j.number].some(n=>norm(n)===norm(name))&&Math.abs(Date.parse(j.stop?.departure)-Date.parse(departure))<180000);
const j=hits.length===1?hits[0]:null;const level=n=>({1:"Low",2:"Medium",3:"High"})[n]||null;
return NextResponse.json({first:level(j?.stop?.prognosis?.capacity1st),second:level(j?.stop?.prognosis?.capacity2nd),source:"opentransportdata.swiss via transport.opendata.ch",kind:"forecast",matched:!!j});
}catch(e){return NextResponse.json({error:e.message},{status:502})}}
