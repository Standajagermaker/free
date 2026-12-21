"use client";

import { usePathname } from "next/navigation";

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
    <div style={{padding:"12px 20px",borderBottom:"1px solid #eee",fontFamily:"Arial",fontSize:26,fontWeight:700}}>
      {text}
    </div>
  );
}

export default function RootLayout({children}){
  return (
    <html>
      <head>
        <link rel="stylesheet" href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css" />
      </head>
      <body style={{ margin: 0, background: "#f5f5f0" }}>
<nav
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


  <div style={{ display: "flex", gap: 8, flexWrap: "wrap", justifyContent: "flex-end" }}>
    <a href="/" style={navLink}>Ads</a>
    <a href="/ideas" style={navLink}>Events</a>
    <a href="/domino" style={{...navLink,background:"#a93036",color:"#fff4db",borderColor:"#a93036"}}>🎄 Human Domino</a>
    <a href="/go/index.html" style={{...navLink,background:"#c8f76a",color:"#161914",borderColor:"#161914"}}>GO! · 24h Challenge</a>
    <a href="/personality" style={{...navLink,background:"#102d38",color:"#fff",borderColor:"#102d38"}}>Human Profile Index</a>
    <a href="/mindmix" style={{...navLink,background:"#111b31",color:"#c8f76a",borderColor:"#111b31"}}>MindMix · Puzzle Arcade</a>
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
