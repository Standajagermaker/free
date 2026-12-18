import { redirect } from "next/navigation";
export default function Page({searchParams}){
  const p=new URLSearchParams();
  if(typeof searchParams?.from==="string"&&/^[0-9a-f-]{36}$/i.test(searchParams.from)) p.set("from",searchParams.from);
  if(["en","de","cs"].includes(searchParams?.lang))p.set("lang",searchParams.lang);
  redirect("/domino/index.html"+(p.size?"?"+p.toString():""));
}
