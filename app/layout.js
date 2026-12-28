"use client";

import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";

const navLink = {
  color: "#111",
  textDecoration: "none",
  fontWeight: "bold",
  padding: "8px 10px",
  border: "1px solid #ddd",
  borderRadius: 10,
  background: "white"
};

function SubHeader(){
  const p = usePathname() || "/";
  let text = "Create anonymous ads";
  if(p.startsWith("/ideas")) text = "Events";
  if(p.startsWith("/trips")) text = "Trip tips";
  if(p.startsWith("/railtycoon")) text = "RailTycoon · Executive Digital Twin";
  if(p.startsWith("/pay")) text = "Feel Free to Pay · Preview";
  if(p.startsWith("/personality")) text = "Human Profile Index";
  if(p.startsWith("/mindmix")) text = "MindMix · Puzzle Arcade";
  return (
    <div className={p.startsWith("/railtycoon")?"rail-subheader":undefined} style={{padding:"12px 20px",borderBottom:"1px solid #eee",fontFamily:"Arial",fontSize:26,fontWeight:700}}>
      {text}
    </div>
  );
}

export default function RootLayout({children}){
  const pathname=usePathname()||"/";
  const rail=pathname.startsWith("/railtycoon");
  const [menuOpen,setMenuOpen]=useState(false);
  useEffect(()=>{setMenuOpen(false)},[pathname]);
  useEffect(()=>{
    if(!rail||!menuOpen)return;
    const close=()=>setMenuOpen(false);
    const onKey=e=>{if(e.key==="Escape")close()};
    const onOutside=e=>{if(!e.target.closest?.(".rail-site-nav"))close()};
    window.addEventListener("scroll",close,{passive:true});
    window.addEventListener("keydown",onKey);
    document.addEventListener("click",onOutside);
    return()=>{window.removeEventListener("scroll",close);window.removeEventListener("keydown",onKey);document.removeEventListener("click",onOutside)};
  },[rail,menuOpen]);
  return (
    <html>
      <head>
        <link rel="stylesheet" href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css" />
      </head>
      <body style={{ margin: 0, background: "#f5f5f0" }}>
<style>{`
  .rail-menu-toggle { display:none; }
  @media (max-width: 760px) {
    .rail-site-nav { position:relative !important; padding:8px 12px !important; gap:8px !important; }
    .rail-site-nav .rail-menu-toggle { display:block; min-height:40px; padding:8px 12px; background:white; border:1px solid #ddd; border-radius:8px; color:#111; font:600 14px Arial; }
    .rail-site-nav .rail-nav-links { flex-basis:100%; justify-content:flex-start !important; }
    .rail-site-nav .rail-nav-links:not(.rail-menu-open) { display:none !important; }
    .rail-subheader { display:none; }
  }
`}</style>
<nav
  className={rail?"rail-site-nav":undefined}
  style={{
    position: "sticky",
    top: 0,
    zIndex: 1000,
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    padding: "10px 20px",
    gap: 12,
    flexWrap: "wrap",
    background: "rgba(245,245,240,0.94)",
    backdropFilter: "blur(8px)",
    borderBottom: "1px solid #ddd",
    fontFamily: "Arial"
  }}
>


  <div style={{ fontSize: 18, fontWeight: 700 }}>
    feel free 2 ...
  </div>


  {rail&&<button type="button" className="rail-menu-toggle" aria-expanded={menuOpen} aria-controls="rail-site-links" onClick={()=>setMenuOpen(open=>!open)}>{menuOpen?"Close menu":"Menu ☰"}</button>}
  <div id={rail?"rail-site-links":undefined} className={rail?"rail-nav-links"+(menuOpen?" rail-menu-open":""):undefined} style={{ display: "flex", gap: 8, flexWrap: "wrap", justifyContent: "flex-end" }}>
    <a href="/" style={navLink}>Ads</a>
    <a href="/ideas" style={navLink}>Events</a>
    <a href="/domino" style={{...navLink,background:"#a93036",color:"#fff4db",borderColor:"#a93036"}}>🎄 Human Domino</a>
    <a href="/go/index.html" style={{...navLink,background:"#c8f76a",color:"#161914",borderColor:"#161914"}}>GO! · 24h Challenge</a>
    <a href="/personality" style={{...navLink,background:"#102d38",color:"#fff",borderColor:"#102d38"}}>Human Profile Index</a>
    <a href="/mindmix" style={{...navLink,background:"#111b31",color:"#c8f76a",borderColor:"#111b31"}}>MindMix · Puzzle Arcade</a>
    <a href="/wisdom-master" style={{...navLink,background:"#e1efd5",color:"#17253d",borderColor:"#acc69f"}}>Wisdom Master · Languages</a>
    <a href="/party.html" style={{...navLink,background:"#23344c",color:"#bbf075",borderColor:"#23344c"}}>Party Arena · 2–4</a>
    <a href="/trips" style={navLink}>Trips</a>
    <a href="/statistics" style={navLink}>Stats</a>
    <a href="/bmw-crm" style={navLink} lang="cs">BMW · Kusovník a CRM</a>
    <a href="https://posledni-vlak.vercel.app/" style={navLink} lang="cs">Poslední vlak</a>
    <a href="/posledni-vlak-3d/index.html" style={{...navLink,background:"#172b34",color:"#ffd082",borderColor:"#172b34"}} lang="cs">Poslední vlak 3D</a>
    <a href="/railtycoon" style={navLink}>RailTycoon 🚆</a>
    <a href="/donausprint.html" style={navLink} lang="de">Donausprint</a>
    <a href="/pay" style={{...navLink,background:"#342a54",color:"#fff",borderColor:"#342a54"}}>Feel Free to Pay ✨</a>
  </div>

</nav>
        <SubHeader />
        {children}
      </body>
    </html>
  )
}
