import {NextResponse} from "next/server";
export const dynamic="force-dynamic";
export async function GET(){
try{
const url="https://v6.oebb.transport.rest/api/radar?north=49.1&west=9.4&south=46.3&east=17.2&results=300&duration=30&frames=1";
const response=await fetch(url,{next:{revalidate:60},signal:AbortSignal.timeout(12000),headers:{Accept:"application/json"}});
if(!response.ok)throw new Error("Radar HTTP "+response.status);
const data=await response.json();
const rows=Array.isArray(data)?data:data.movements;
if(!Array.isArray(rows))throw new Error("Unexpected radar response");
const trains=rows.filter(t=>t.line?.mode==="train"||["nationalExpress","national","interregional","regionalExpress","regional","suburban"].includes(t.line?.product)).map(t=>{
const p=t.location;const n=t.nextStopovers?.[0];return {id:String(t.tripId||t.id||""),name:t.line?.name||"Train",direction:t.direction||"",lat:p?.latitude,lon:p?.longitude,delay:typeof n?.arrivalDelay==="number"?n.arrivalDelay:typeof n?.departureDelay==="number"?n.departureDelay:null,next:n?.stop?.name||"",when:n?.arrival||n?.departure||null};
}).filter(t=>t.id&&Number.isFinite(t.lat)&&Number.isFinite(t.lon));
return NextResponse.json({trains,source:"ÖBB transport.rest radar",fetchedAt:new Date().toISOString()},{headers:{"Cache-Control":"public, s-maxage=60, stale-while-revalidate=30"}});
}catch(e){return NextResponse.json({error:"Radar unavailable: "+e.message},{status:502});}
}