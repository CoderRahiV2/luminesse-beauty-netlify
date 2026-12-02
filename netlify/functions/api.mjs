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
const slugify=s=>String(s??"").toLowerCase().normalize("NFKD").replace(/[^a-z0-9]+/g,"-").replace(/^-+|-+$/g,"").slice(0,60);
const addU=d=>{const seen=new Set();return {...d,products:(d.products||[]).map(p=>{let b=slugify(p.slug)||slugify(p.name)||slugify(p.id)||"product";if(seen.has(b))b=(b+"-"+(slugify(p.id)||"x")).slice(0,70);while(seen.has(b))b+="-x";seen.add(b);return {...p,u:b}})}};
const E=s=>String(s??"").replace(/[&<>"']/g,c=>"&#"+c.charCodeAt(0)+";");
const CDN={"Cache-Control":"public, max-age=0, must-revalidate","Netlify-CDN-Cache-Control":"public, max-age=60, stale-while-revalidate=300, durable","Netlify-Cache-Tag":"lum-data"};
function productPage(d,p,o){
  const bn=n=>Number(n).toLocaleString("bn-BD"),url=o+"/p/"+encodeURIComponent(p.u);
  const img=p.img?(/^https?:/.test(p.img)?p.img:o+p.img):o+"/og.png";
  const desc=clip(String(p.desc||"").replace(/\s+/g," "),155)||p.name+" – Luminesse Beauty";
  const title=`${p.name} – ৳${bn(p.price)} | Luminesse Beauty`;
  const dp=p.old>p.price?Math.round((1-p.price/p.old)*100):0;
  const ld={"@context":"https://schema.org","@graph":[
    {"@type":"Product",name:p.name,description:desc,image:[img],sku:p.id,category:p.cat||undefined,brand:{"@type":"Brand",name:"Luminesse Beauty"},
     offers:{"@type":"Offer",url,priceCurrency:"BDT",price:p.price,availability:"https://schema.org/"+(p.stock?"InStock":"OutOfStock"),itemCondition:"https://schema.org/NewCondition"}},
    {"@type":"BreadcrumbList",itemListElement:[{"@type":"ListItem",position:1,name:"Luminesse Beauty",item:o+"/"},{"@type":"ListItem",position:2,name:p.name,item:url}]}]};
  const ask=`আসসালামু আলাইকুম।\n\nআমি Luminesse Beauty থেকে এই পণ্যটি কিনতে আগ্রহী।\n\nপণ্যের নাম: ${p.name}\nবর্তমান মূল্য: ৳${bn(p.price)}\n\nপণ্যটি কি আরও কিছুটা কম দামে পাওয়া সম্ভব? আমার জন্য কি কোনো বিশেষ ছাড়ের ব্যবস্থা করা যাবে?\n\nধন্যবাদ।`;
  const rel=(d.products||[]).filter(x=>x.id!==p.id&&(!p.cat||x.cat===p.cat)).slice(0,6);
  const more=rel.length?`<h2>আরও দেখুন</h2><ul>${rel.map(x=>`<li><a href="/p/${encodeURIComponent(x.u)}">${E(x.name)}</a> – ৳${bn(x.price)}</li>`).join("")}</ul>`:"";
  return `<!doctype html><html lang="bn"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${E(title)}</title><meta name="description" content="${E(desc)}"><link rel="canonical" href="${E(url)}">
<meta property="og:type" content="product"><meta property="og:title" content="${E(title)}"><meta property="og:description" content="${E(desc)}"><meta property="og:image" content="${E(img)}"><meta property="og:url" content="${E(url)}"><meta property="og:site_name" content="Luminesse Beauty"><meta property="og:locale" content="bn_BD"><meta name="twitter:card" content="summary_large_image">
<meta name="theme-color" content="#fffaf6" media="(prefers-color-scheme: light)"><meta name="theme-color" content="#130e10" media="(prefers-color-scheme: dark)">
<link rel="icon" href="/favicon.ico" sizes="any"><link rel="apple-touch-icon" href="/icons/apple-touch-icon.png"><link rel="manifest" href="/manifest.webmanifest">
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin><link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Hind+Siliguri:wght@400;600;700&display=swap">
<script type="application/ld+json">${JSON.stringify(ld).replace(/</g,"\\u003c")}</script>
<style>:root{--bg:#fffaf6;--card:#fff;--tx:#2a1f22;--mu:#7a6a6e;--ac:#9d4a5b;--ac2:#c9788a;--on:#fff;--bd:#f0e4e0}
@media(prefers-color-scheme:dark){:root{--bg:#130e10;--card:#1e1619;--tx:#f6ecee;--mu:#b0a0a4;--ac:#e8a0b0;--ac2:#f2c4cd;--on:#2a1019;--bd:#32262a}.lg img{filter:invert(1)}}
*{box-sizing:border-box;margin:0}body{font:16px/1.7 "Hind Siliguri",system-ui,sans-serif;background:var(--bg);color:var(--tx)}a{color:var(--ac)}
.w{max-width:760px;margin:auto;padding:0 16px 40px}header{padding:12px 0}.lg img{height:44px;width:auto}
.pi{width:100%;aspect-ratio:1;object-fit:cover;border-radius:18px;background:var(--bd)}h1{font-size:26px;margin:14px 0 4px}h2{font-size:20px;margin:26px 0 8px}
.pr{font-size:28px;font-weight:700;color:var(--ac)}.pr s{font-size:16px;color:var(--mu);font-weight:400}.tag{font-size:13px;background:#16a34a;color:#fff;border-radius:6px;padding:1px 8px;margin-left:6px}
.b{display:block;border-radius:999px;padding:12px 20px;font-weight:600;text-decoration:none;text-align:center;color:var(--on);background:linear-gradient(90deg,var(--ac),var(--ac2));margin:10px 0}.b.o{background:none;color:var(--tx);border:1.5px solid var(--bd)}.b.g{background:#25d366;color:#fff}
.n{color:var(--mu);font-size:14px;margin-top:6px}ul{padding-left:20px}nav{font-size:14px;color:var(--mu);margin-bottom:10px}</style></head>
<body><div class="w"><header><a class="lg" href="/"><img src="/logo.webp" alt="Luminesse Beauty" width="73" height="44"></a></header>
<nav><a href="/">হোম</a> › ${p.cat?E(p.cat)+" › ":""}${E(p.name)}</nav>
${p.img?`<img class="pi" src="${E(p.img)}" alt="${E(p.name)}" width="720" height="720" fetchpriority="high">`:""}
<h1>${E(p.name)}</h1><div class="pr">৳${bn(p.price)} ${dp?`<s>৳${bn(p.old)}</s><span class="tag">-${bn(dp)}%</span>`:""}</div>
<p style="margin-top:10px">${E(p.desc).replace(/\n/g,"<br>")}</p>
${p.stock?`<a class="b" href="/?add=${encodeURIComponent(p.id)}">🛒 কার্টে যোগ করুন</a><a class="b o" href="/?buy=${encodeURIComponent(p.id)}">এখনই কিনুন</a>`:`<p class="n"><b>স্টক শেষ</b></p>`}
<a class="b g" href="https://wa.me/${E(d.wa)}?text=${encodeURIComponent(ask)}" rel="noopener">আপনি কি আরো কমে চান? হোয়াটসঅ্যাপে জানান</a>
<p class="n">সারাদেশে ক্যাশ অন ডেলিভারি · ডেলিভারি সময় ৩-৫ দিন</p>${more}
<p style="margin-top:20px"><a href="/#products">← সব পণ্য দেখুন</a></p></div></body></html>`;
}


export default async (req)=>{
  const u=new URL(req.url),p=u.pathname.replace(/^\/api\/?/,""),s=st();
  const get=async k=>(await s.get(k,{type:"json"}));

  if(u.pathname.startsWith("/p/")){
    const key=decodeURIComponent(u.pathname.slice(3)).replace(/\/$/,"").toLowerCase(),d=addU((await get("data"))||DEF);
    let p=d.products.find(x=>x.u===key);
    if(!p){const q=d.products.find(x=>String(x.id).toLowerCase()===key);
      if(q)return new Response(null,{status:301,headers:{location:u.origin+"/p/"+encodeURIComponent(q.u),"cache-control":"public, max-age=300"}})}
    if(!p)return new Response("<!doctype html><meta charset=utf-8><meta name=robots content=noindex><title>পণ্য পাওয়া যায়নি</title><p style='font-family:system-ui;padding:24px'>পণ্যটি পাওয়া যায়নি। <a href='/'>সব পণ্য দেখুন</a></p>",{status:404,headers:{"content-type":"text/html; charset=utf-8"}});
    return new Response(productPage(d,p,u.origin),{headers:{"content-type":"text/html; charset=utf-8",...CDN}});
  }
  if(p==="data"&&req.method==="GET"){
    const d=addU((await get("data"))||DEF);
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
  if(u.pathname==="/sitemap.xml"){
    const d=addU((await get("data"))||DEF),L=[[u.origin+"/","daily","1.0"],...d.products.map(x=>[u.origin+"/p/"+encodeURIComponent(x.u),"weekly","0.8"])];
    return new Response(`<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${L.map(([l,c,pr])=>`<url><loc>${E(l)}</loc><changefreq>${c}</changefreq><priority>${pr}</priority></url>`).join("")}</urlset>`,{headers:{"content-type":"application/xml","cache-control":"public, max-age=0, must-revalidate","netlify-cdn-cache-control":"public, max-age=300, stale-while-revalidate=600, durable","netlify-cache-tag":"lum-data"}});
  }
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
export const config={path:["/api/*","/p/*","/robots.txt","/sitemap.xml"]};
