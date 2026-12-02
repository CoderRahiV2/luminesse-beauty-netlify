import {getStore} from "@netlify/blobs";
import {purgeCache} from "@netlify/functions";
import {createHmac,randomUUID,randomBytes,timingSafeEqual} from "node:crypto";

const DEF={
  wa:"8801516535646",bkash:"01603145729",fb:"",ig:"",advMode:"delivery",advPct:50,autoOk:false,
  banner:{on:true,text:"✨ Luminesse Beauty-তে স্বাগতম! বিশেষ অফারে কুপন ব্যবহার করুন",secs:5,link:""},
  zones:[{n:"ফেনী",c:60},{n:"ঢাকা",c:110},{n:"অন্যান্য",c:120}],
  cats:[],coupons:[],proofs:[],
  products:[{id:"p1",name:"নমুনা পণ্য",cat:"",price:999,old:1299,img:"",desc:"অ্যাডমিন প্যানেল থেকে এটি পরিবর্তন করুন।",stock:true}]
};
const st=()=>getStore("luminesse");
const J=(o,s=200,h={})=>new Response(JSON.stringify(o),{status:s,headers:{"content-type":"application/json",...h}});
const sign=t=>createHmac("sha256",process.env.ADMIN_PASSWORD||"").update(t).digest("hex");
const mk=()=>{const e=Date.now()+432e5;return e+"."+sign(""+e)};
const authed=r=>{
  if(!process.env.ADMIN_PASSWORD)return false;
  const [e,s]=(r.headers.get("authorization")||"").replace("Bearer ","").split(".");
  if(!e||!s||!(+e>Date.now()))return false;
  const a=Buffer.from(s),b=Buffer.from(sign(e));return a.length===b.length&&timingSafeEqual(a,b);
};
const clip=(s,n)=>String(s??"").slice(0,n);

export default async (req)=>{
  const u=new URL(req.url),p=u.pathname.replace(/^\/api\/?/,""),s=st();
  const get=async k=>(await s.get(k,{type:"json"}));

  if(p==="data"&&req.method==="GET"){
    const d=(await get("data"))||DEF;
    const reviews=((await get("reviews"))||[]).filter(r=>r.ok);
    const {coupons,...pub}=d;
    return J({...pub,reviews},200,{
      "Cache-Control":"public, max-age=30",
      "Netlify-Cache-Tag":"lum-data",
      "Netlify-CDN-Cache-Control":"public, max-age=60, stale-while-revalidate=300, durable"
    });
  }
  if(p==="coupon"&&req.method==="GET"){
    const d=(await get("data"))||DEF,code=clip(u.searchParams.get("code"),30).trim().toUpperCase(),sub=+u.searchParams.get("sub")||0;
    const c=(d.coupons||[]).find(x=>x.on&&String(x.code).toUpperCase()===code);
    if(!c)return J({ok:false,msg:"কুপন কোডটি সঠিক নয়"});
    if(sub<(+c.min||0))return J({ok:false,msg:`ন্যূনতম অর্ডার ৳${c.min} হতে হবে`});
    const off=Math.min(sub,c.type==="pct"?Math.round(sub*c.val/100):+c.val);
    return J({ok:true,off,msg:`কুপন প্রয়োগ হয়েছে: ৳${off} ছাড়`});
  }
  if(p==="login"&&req.method==="POST"){
    const {p:pw}=await req.json().catch(()=>({}));
    const A=Buffer.from(String(pw||"")),B=Buffer.from(process.env.ADMIN_PASSWORD||"\0");
    if(process.env.ADMIN_PASSWORD&&A.length===B.length&&timingSafeEqual(A,B))return J({token:mk()});
    await new Promise(r=>setTimeout(r,800));
    return J({error:"ভুল পাসওয়ার্ড"},401);
  }
  if(p==="review"&&req.method==="POST"){
    const b=await req.json().catch(()=>null);
    if(!b||!b.text||!b.name||!b.code)return J({error:"নাম, রিভিউ ও ভেরিফিকেশন কোড দিন"},400);
    const codes=(await get("codes"))||[],c=codes.find(x=>x.code===clip(b.code,20).trim().toUpperCase());
    if(!c){await new Promise(r=>setTimeout(r,500));return J({error:"কোডটি সঠিক নয়। ডেলিভারির পর হোয়াটসঅ্যাপে পাওয়া কোড দিন।"},403)}
    if(c.used)return J({error:"এই কোড দিয়ে আগেই রিভিউ দেওয়া হয়েছে"},403);
    const d=(await get("data"))||DEF,list=(await get("reviews"))||[];
    list.unshift({name:clip(b.name,40),rating:Math.min(5,Math.max(1,+b.rating||5)),text:clip(b.text,500),pid:c.product||"",verified:true,ok:!!d.autoOk,t:Date.now()});
    c.used=true;c.usedAt=Date.now();
    await s.setJSON("reviews",list.slice(0,300));await s.setJSON("codes",codes);
    if(d.autoOk){try{await purgeCache({tags:["lum-data"]})}catch{}}
    return J({ok:true,published:!!d.autoOk});
  }
  if(p==="../robots.txt"||u.pathname==="/robots.txt")return new Response(`User-agent: *\nDisallow: /admin/\nDisallow: /api/\nSitemap: ${u.origin}/sitemap.xml\n`,{headers:{"content-type":"text/plain"}});
  if(u.pathname==="/sitemap.xml")return new Response(`<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"><url><loc>${u.origin}/</loc><changefreq>daily</changefreq><priority>1.0</priority></url></urlset>`,{headers:{"content-type":"application/xml","cache-control":"public, max-age=3600"}});
  if(p.startsWith("img/")&&req.method==="GET"){
    const r=await s.getWithMetadata("i-"+p.slice(4),{type:"arrayBuffer"});
    if(!r)return new Response("Not found",{status:404});
    return new Response(r.data,{headers:{"content-type":r.metadata?.type||"image/webp","cache-control":"public, max-age=31536000, immutable","netlify-cdn-cache-control":"public, max-age=31536000, immutable, durable"}});
  }

  // ---- admin only ----
  if(!authed(req))return J({error:"unauthorized"},401);
  if(p==="codes"){
    let codes=(await get("codes"))||[];
    if(req.method==="GET")return J(codes);
    if(req.method==="POST"){
      const b=await req.json(),A="ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
      const code="LB-"+Array.from(randomBytes(5),x=>A[x%A.length]).join("");
      codes.unshift({code,name:clip(b.name,40),phone:clip(b.phone,20),product:clip(b.product,80),used:false,t:Date.now()});
      await s.setJSON("codes",codes.slice(0,1000));return J(codes[0]);
    }
    if(req.method==="DELETE"){await s.setJSON("codes",codes.filter(x=>x.code!==u.searchParams.get("c")));return J({ok:true})}
  }
  if(p==="admin"&&req.method==="GET"){
    const d=(await get("data"))||DEF;
    return J({...d,reviews:(await get("reviews"))||[]});
  }
  if(p==="save"&&req.method==="POST"){
    const {reviews,...d}=await req.json();
    await s.setJSON("data",d);
    await s.setJSON("reviews",reviews||[]);
    let purged=true;try{await purgeCache({tags:["lum-data"]})}catch{purged=false}
    return J({ok:true,purged});
  }
  if(p==="upload"&&req.method==="POST"){
    if(!(req.headers.get("content-type")||"").startsWith("image/"))return J({error:"শুধু ছবি দিন"},400);
    const buf=await req.arrayBuffer();
    if(buf.byteLength>900000)return J({error:"ছবি বড় (৯০০KB এর কম হতে হবে)"},413);
    const k=randomUUID();
    await s.set("i-"+k,buf,{metadata:{type:req.headers.get("content-type")||"image/webp"}});
    return J({url:"/api/img/"+k});
  }
  return J({error:"not found"},404);
};
export const config={path:["/api/*","/robots.txt","/sitemap.xml"]};
