"use client";

import { useEffect, useState } from "react";

export default function Statistics() {
  const [ads, setAds] = useState([]);
  const [counts, setCounts] = useState({});
  const [visits, setVisits] = useState(0);
  const [importResult, setImportResult] = useState(null);
  const [profileStats, setProfileStats] = useState(null);
  const [liveProfileStats, setLiveProfileStats] = useState(null);

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  const headers = {
    apikey: anonKey,
    Authorization: `Bearer ${anonKey}`
  };

  async function loadAll() {
    const adsRes = await fetch(`${supabaseUrl}/rest/v1/ads?select=*`, { headers });
    const adsData = await adsRes.json();

    const respRes = await fetch(`${supabaseUrl}/rest/v1/responses?select=ad_id`, { headers });
    const respData = await respRes.json();

    const visitRes = await fetch(`${supabaseUrl}/rest/v1/site_visits?select=id`, { headers: { ...headers, Prefer: "count=exact" } });
    const range = visitRes.headers.get("content-range") || "";
    const visitCount = range.includes("/") ? Number(range.split("/").pop()) : 0;

    const map = {};
    (respData || []).forEach(r => {
      map[r.ad_id] = (map[r.ad_id] || 0) + 1;
    });

    setAds(adsData || []);
    setCounts(map);
    setVisits(visitCount);
  }

  async function runImport() {
    setImportResult("running...");
    const res = await fetch("/api/import-events", { method: "POST" });
    const data = await res.json();
    setImportResult(JSON.stringify(data, null, 2));
  }

  async function loadProfileStats() {
    try {
      const device = {}, country = {};
      let total = 0, offset = 0;
      for (;;) {
        const res = await fetch(supabaseUrl + "/rest/v1/site_visits?select=page&page=like.personality-complete:*&order=id&limit=1000&offset=" + offset, {headers});
        if (!res.ok) throw new Error("Statistics unavailable");
        const rows = await res.json();
        if (!Array.isArray(rows)) throw new Error("Unexpected data");
        for (const row of rows) {
          const parts = String(row.page || "").split(":");
          if (parts.length !== 3 || parts[0] !== "personality-complete" || !["mobile","tablet","desktop"].includes(parts[1]) || !["CZ","DE","AT","SK","CH","OTHER","NONE"].includes(parts[2])) continue;
          total++; device[parts[1]] = (device[parts[1]] || 0) + 1; country[parts[2]] = (country[parts[2]] || 0) + 1;
        }
        if (rows.length < 1000) break;
        offset += rows.length;
      }
      setProfileStats({total,device,country});
    } catch { setProfileStats({error:true}); }
  }
  async function loadLiveProfileStats(){
    try {
      const res = await fetch("/api/personality/analytics", {cache:"no-store"});
      if(!res.ok) throw Error("Unavailable");
      const data = await res.json();
      setLiveProfileStats(data);
    } catch { setLiveProfileStats({error:true}); }
  }
  useEffect(() => { loadAll(); loadProfileStats(); loadLiveProfileStats(); }, []);

  const totalAnswers = Object.values(counts).reduce((a, b) => a + b, 0);

  const cities = {};
  ads.forEach(a => {
    const c = a.city || "unknown";
    cities[c] = (cities[c] || 0) + 1;
  });

  const topCities = Object.entries(cities).sort((a,b)=>b[1]-a[1]).slice(0,10);

  return (
    <main style={{padding:30,fontFamily:"Arial"}}>
      <h1>statistics</h1>

      <button onClick={runImport} style={{marginBottom:20,padding:10,borderRadius:8,background:"black",color:"white"}}>
        Import events (50+ cities)
      </button>

      {importResult && (
        <pre style={{background:"#111",color:"#0f0",padding:10,fontSize:12}}>
          {importResult}
        </pre>
      )}

      <p>visits: <b>{visits}</b></p>
      <p>ads: <b>{ads.length}</b></p>
      <p>answers: <b>{totalAnswers}</b></p>

      <section style={{background:"#fff",border:"1px solid #ddd",borderRadius:12,padding:18,margin:"20px 0"}}>
        <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",gap:12,flexWrap:"wrap"}}>
          <h2 style={{margin:0,fontSize:21}}>Human Profile Index</h2>
          <button onClick={loadLiveProfileStats} style={{padding:"7px 12px",border:"1px solid #c9d6d6",borderRadius:8,background:"#fff",cursor:"pointer"}}>Refresh statistics</button>
        </div>
        <p style={{color:"#555",fontSize:13}}>Aggregate totals since the new counter launched. Browser recognition and approximate IP country are opt-in. The browser breakdown covers the last 90 days; a browser is not a guaranteed unique person.</p>
        {!liveProfileStats ? <p>Loading…</p> : liveProfileStats.error ? <p>Live statistics unavailable</p> : <>
          <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(145px,1fr))",gap:10}}>
          {[["Page loads","views"],["Reloads (subset)","reloads"],["Test starts","starts"],["Test completions","completions"],["Unique opt-in browsers","uniqueBrowsers"],["Tracked page loads","trackedViews"],["Browsers that started","startedBrowsers"],["Browsers with repeat starts","repeatBrowsers"],["Extra starts from same browsers","repeatStarts"],["Browsers that completed","completedBrowsers"]].map(([label,key])=>
            <div key={key} style={{border:"1px solid #dce5e4",background:"#f5f8f7",borderRadius:9,padding:"10px 12px"}}>
              <div style={{fontSize:12,color:"#50646a"}}>{label}</div><b style={{display:"block",fontSize:24,color:"#153c3a",marginTop:4}}>{liveProfileStats[key] ?? "—"}</b>
            </div>)}
          </div>
          <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(180px,1fr))",gap:18,marginTop:14}}>
            <div><h3>Device category · opt-in</h3>{Object.entries(liveProfileStats.devices||{}).sort((a,b)=>b[1]-a[1]).map(([k,n])=><div key={k}>{k}: <b>{n}</b></div>)}</div>
            <div><h3>Approximate country · opt-in</h3>{Object.entries(liveProfileStats.countries||{}).sort((a,b)=>b[1]-a[1]).map(([k,n])=><div key={k}>{k==="XX"?"Unknown":k}: <b>{n}</b></div>)}</div>
          </div>
        </>}
        <p style={{color:"#777",fontSize:12}}>Legacy opt-in completions (before new counters): <b>{profileStats && !profileStats.error ? profileStats.total : "—"}</b></p>
      </section>
      <h3>top cities</h3>
      {topCities.map(([c,n]) => (
        <div key={c}>{c}: {n}</div>
      ))}

    </main>
  );
}
