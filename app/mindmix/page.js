import { redirect } from "next/navigation";
export const metadata={title:"MindMix · Feel Free",description:"Five rotating mini puzzle games. A new daily challenge and endless random play."};
export default function Page({searchParams}){
 const lang=["cs","de","en"].includes(searchParams?.lang)?searchParams.lang:"";
 redirect("/mindmix/index.html"+(lang?"?lang="+lang:""));
}
