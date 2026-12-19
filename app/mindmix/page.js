import { redirect } from "next/navigation";
export const metadata={title:"MindMix · Feel Free",description:"Five rotating mini puzzle games. Daily challenges, leaderboard and duels."};
export default function Page({searchParams}){
 const params=new URLSearchParams();
 if(["cs","de","en"].includes(searchParams?.lang))params.set("lang",searchParams.lang);
 if(typeof searchParams?.challenge==="string"&&/^[0-9a-f-]{36}$/i.test(searchParams.challenge))params.set("challenge",searchParams.challenge);
 redirect("/mindmix/index.html"+(params.size?"?"+params.toString():""));
}
