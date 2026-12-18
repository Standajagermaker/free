"use client";

import { useEffect, useState } from "react";

export default function Statistics() {
  const [ads, setAds] = useState([]);
  const [counts, setCounts] = useState({});
  const [visits, setVisits] = useState(0);
  const [importResult, setImportResult] = useState(null);
  const [profileStats, setProfileStats] = useState(null);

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
  useEffect(() => { loadAll(); loadProfileStats(); }, []);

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

      <section style={{background:"#fff",border:"1px solid #ddd",borderRadius:12,padding:16,margin:"20px 0"}}>
        <h2 style={{margin:"0 0 7px",fontSize:20}}>Human Profile Index</h2>
        <p style={{color:"#555",fontSize:13}}>Optional completed-test statistics only. No names, answers, exact device identifiers or detected locations are recorded. Countries are self-selected, not verified.</p>
        {!profileStats ? <p>Loading…</p> : profileStats.error ? <p>Statistics unavailable</p> : <>
          <p>Opt-in completions: <b>{profileStats.total}</b></p>
          <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(180px,1fr))",gap:18}}>
            <div><h3>Device</h3>{Object.entries(profileStats.device).sort((a,b)=>b[1]-a[1]).map(([k,n])=><div key={k}>{k}: <b>{n}</b></div>)}</div>
            <div><h3>Selected country</h3>{Object.entries(profileStats.country).sort((a,b)=>b[1]-a[1]).map(([k,n])=><div key={k}>{k==="NONE"?"Not specified":k==="OTHER"?"Other":k}: <b>{n}</b></div>)}</div>
          </div>
        </>}
      </section>
      <h3>top cities</h3>
      {topCities.map(([c,n]) => (
        <div key={c}>{c}: {n}</div>
      ))}

    </main>
  );
}
