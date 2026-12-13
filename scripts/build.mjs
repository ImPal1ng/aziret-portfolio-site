import fs from "node:fs";
import path from "node:path";
import {createHash} from "node:crypto";
import {fileURLToPath} from "node:url";
import config from "../src/config/site.mjs";
import ru from "../src/i18n/ru.mjs";
import en from "../src/i18n/en.mjs";
import {render,href,esc} from "../src/templates/render.mjs";
import {globeVector,land,landDots,hubs,networkLinks} from "../site/assets/js/network-data.mjs";

const root=path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const site=path.join(root,"site");
const write=(filename,data)=>{
  const full=path.join(site,filename);fs.mkdirSync(path.dirname(full),{recursive:true});fs.writeFileSync(full,data);
};
function shape(value){
  return Array.isArray(value)?value.map(shape):value&&typeof value==="object"
    ?Object.fromEntries(Object.keys(value).sort().map(k=>[k,shape(value[k])]))
    :typeof value;
}
if(JSON.stringify(shape(ru.ui))!==JSON.stringify(shape(en.ui))||
   JSON.stringify(shape(ru.cases))!==JSON.stringify(shape(en.cases)))
  throw new Error("RU/EN schema diverged");
if(ru.cases.some((c,i)=>c.id!==en.cases[i].id))throw new Error("Project routes diverged");

function fallback(simplified=false){
  const R=218,cx=362,cy=317;
  const point=([a,b],radius=1)=>{
    const [x,y,z]=globeVector(a-25,b,radius);
    const yy=y*.98-z*.20,zz=y*.20+z*.98;
    return [cx+R*x,cy-R*yy,zz];
  };
  const draw=(geo,visibility=false)=>{
    let out="",visible=false;
    for(const pair of geo){
      const [x,y,z]=point(pair),show=z>=0||visibility;
      if(show)out+=(visible?"L":"M")+x.toFixed(1)+" "+y.toFixed(1);
      visible=show;
    }
    return out;
  };
  const grid=[];
  for(let lat=-60;lat<=60;lat+=30)grid.push(Array.from({length:181},(_,i)=>[i*2-180,lat]));
  for(let lng=-180;lng<180;lng+=30)grid.push(Array.from({length:91},(_,i)=>[lng,i*2-90]));
  const dots=landDots.filter((_,index)=>!simplified||index%3===0).map(pair=>point(pair)).filter(([,,z])=>z>.03).map(([x,y])=>"M"+x.toFixed(1)+" "+y.toFixed(1)+"h.1").join("");
  const outlines=land.map(p=>draw([...p,p[0]].flatMap(([a,b],i,arr)=>{
    if(!i)return [[a,b]];
    const [c,d]=arr[i-1],n=Math.max(1,Math.ceil(Math.hypot(a-c,b-d)/1.9));
    return Array.from({length:n},(_,j)=>[c+(a-c)*(j+1)/n,d+(b-d)*(j+1)/n]);
  }))).map(d=>'<path d="'+d+'"/>').join("");
  const connections=networkLinks.map(([a,b])=>[point(hubs[a]),point(hubs[b])]).filter(([a,b])=>a[2]>0&&b[2]>0).map(([[x,y],[u,v]])=>'<path d="M'+x+' '+y+'Q'+((x+u)/2+5)+' '+((y+v)/2-58)+' '+u+' '+v+'"/>').join("");
  const nodes=hubs.map(p=>point(p)).filter(p=>p[2]>0).map(([x,y])=>'<circle cx="'+x+'" cy="'+y+'" r="5.2"/>').join("");
  return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 720 660"><title>AZIRET</title><defs><radialGradient id="water" cx=".32" cy=".28" r=".87"><stop stop-color="#99d3e3"/><stop offset=".6" stop-color="#4d9db9"/><stop offset="1" stop-color="#1d5675"/></radialGradient><clipPath id="clip"><circle cx="362" cy="317" r="218"/></clipPath></defs><g fill="none" stroke="#58a2b7" stroke-width="1.4" opacity=".6"><ellipse cx="362" cy="317" rx="303" ry="173" transform="rotate(-24 362 317)"/><ellipse cx="362" cy="317" rx="284" ry="133" transform="rotate(38 362 317)"/><ellipse cx="362" cy="317" rx="266" ry="120" transform="rotate(-62 362 317)"/></g><circle cx="362" cy="317" r="218" fill="url(#water)" stroke="#78c3d4" stroke-width="2"/><g clip-path="url(#clip)"><g fill="none" stroke="#c4eaf1" stroke-width="1" opacity=".37">'+grid.map(g=>'<path d="'+draw(g)+'"/>').join("")+'</g><g fill="none" stroke="#a4e7e1" opacity=".68">'+outlines+'</g><path d="'+dots+'" fill="none" stroke="#b4f4e9" stroke-width="3.5" stroke-linecap="round" opacity=".83"/><g fill="none" stroke="#e9ffff" stroke-width="1.7" opacity=".83">'+connections+'</g><g fill="#ebffff" stroke="#7bd8d5" stroke-width="2">'+nodes+'</g></g><g fill="#f0ffff" stroke="#3592af" stroke-width="2"><circle cx="695" cy="211" r="5"/><circle cx="145" cy="517" r="5"/><circle cx="524" cy="97" r="4"/><circle cx="89" cy="383" r="4"/></g></svg>';
}
function wrapText(s,max=23){
  const lines=[];
  for(const token of s.split(" ")){
    if(lines.length&&lines.at(-1).length+token.length+1<=max)lines[lines.length-1]+=" "+token;
    else lines.push(token);
  }
  return lines;
}
function diagram(d,c){
  const branches=[{x:105,y:233},{x:105,y:383},{x:465,y:307},{x:825,y:307}];
  const sequential=[{x:70,y:307},{x:345,y:307},{x:620,y:307},{x:895,y:307}];
  const sep=c.id==="monitoring"||c.id==="gns3";
  let labels=c.flow;
  if(c.id==="gns3")labels=[c.flow[0],c.flow[1],c.flow[2],c.flow[3]];
  const nodes=sep?branches:sequential;
  const w=sep?235:230, h=92;
  const connectors=c.id==="monitoring"?["M340 279H400v74h65","M340 429H400v-76h65","M700 353h125"]:
    c.id==="gns3"?["M340 279H400v150h-60","M340 429H400v-76h65"]:
    ["M300 353h45","M575 353h45","M850 353h45"];
  const attrs='font-family="Segoe UI, Arial, sans-serif" fill="#172b3a"';
  const line=(text,x,y,size,weight)=>'<text x="'+x+'" y="'+y+'" '+attrs+' font-size="'+size+'" font-weight="'+weight+'">'+esc(text)+'</text>';
  const cards=nodes.map(({x,y},i)=>{
    const words=wrapText(labels[i],22);
    return '<g><rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" fill="#fff" stroke="#8cb7c7" rx="15"/><circle cx="'+(x+22)+'" cy="'+(y+22)+'" r="4" fill="#167DAD"/>'+words.map((s,k)=>line(s,x+20,y+43+k*23,20,650)).join("")+'</g>';
  }).join("");
  return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 630" role="img"><title>'+esc(c.imageAlt)+'</title><defs><linearGradient id="paper"><stop stop-color="#f6fbfc"/><stop offset="1" stop-color="#d6edf4"/></linearGradient><pattern id="p" width="36" height="36" patternUnits="userSpaceOnUse"><path d="M36 0H0v36" fill="none" stroke="#a7c8d2" opacity=".42"/></pattern></defs><rect width="1200" height="630" fill="url(#paper)"/><rect width="1200" height="630" fill="url(#p)"/>'+line(c.name,70,105,51,800)+line(d.ui.visual,72,151,24,500)+'<g fill="none" stroke="#167dad" stroke-width="2">'+connectors.map(q=>'<path d="'+q+'"/>').join("")+'</g>'+cards+'<path d="M70 540h1060" stroke="#8cb7c7"/>'+line(config.name,70,578,19,800)+'</svg>';
}

write("assets/bundle.css",["tokens.css","site.css"].map(name=>fs.readFileSync(path.join(site,"assets",name),"utf8")).join("\n"));
write("assets/diagrams/network-fallback.svg",fallback());
write("assets/diagrams/network-mobile.svg",fallback(true));
const urls=[];
for(const d of [ru,en]){
  const base=d.locale==="en"?"en/":"";
  function page(route,type,index=0){
    const filename=route.endsWith(".html")?route:route+"index.html";
    write(base+filename,render(d,route,type,index));
    if(type!=="error")urls.push({locale:d.locale,route});
  }
  page("","home");
  d.cases.forEach((c,i)=>{
    page("projects/"+c.id+".html","case",i);
    if(c.flow&&c.id!=="umt")write("assets/diagrams/"+c.id+"-"+d.locale+".svg",diagram(d,c));
  });
  page("brand/","brand");page("brand/preview.html","preview");
  page("404.html","error");
}
write("assets/logo/preview.html",render(ru,"brand/preview.html","preview"));
write("assets/js/settings.mjs","export const flags="+JSON.stringify(config.features)+";\nexport const ui="+JSON.stringify({ru:ru.ui,en:en.ui})+";\n");
write("sitemap.xml",'<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n'+urls.map(v=>"<url><loc>"+config.origin+href(v.locale,v.route)+"</loc>"+["ru","en"].map(l=>'<xhtml:link rel="alternate" hreflang="'+l+'" href="'+config.origin+href(l,v.route)+'"/>').join("")+"</url>").join("\n")+"\n</urlset>\n");
write("robots.txt","User-agent: *\nAllow: /\nSitemap: "+config.origin+"/sitemap.xml\n");
const animation=fs.readFileSync(path.join(site,"assets/logo/logo-animated.svg"),"utf8").match(/<style>([\s\S]*?)<\/style>/)[1];
const styleHash=createHash("sha256").update(animation).digest("base64");
write("_headers", [
  "/*",
  "  Content-Security-Policy: default-src 'self'; script-src 'self'; style-src 'self' 'sha256-"+styleHash+"'; img-src 'self'; object-src 'none'; base-uri 'none'; frame-ancestors 'none'; form-action 'none'",
  "  X-Content-Type-Options: nosniff",
  "  Referrer-Policy: strict-origin-when-cross-origin",
  "  Cache-Control: public, max-age=0, must-revalidate",
  "",
  "/assets/js/vendor/three-0.179.1/*",
  "  ! Cache-Control",
  "  Cache-Control: public, max-age=31536000, immutable",
  "",
].join("\n"));
console.log("Built",urls.length,"indexable routes plus 404 and logo preview");




