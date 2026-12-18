import { redirect } from "next/navigation";
export const metadata = { title: "Human Profile Index · Feel Free", description: "An entertaining multi-stage personality profile." };
export default function Page({searchParams}){
  const lang = ["cs","de","en"].includes(searchParams?.lang) ? searchParams.lang : "";
  redirect("/personality/index.html"+(lang?"?lang="+lang:""));
}
