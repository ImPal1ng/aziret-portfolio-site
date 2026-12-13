import fs from "node:fs";
import path from "node:path";
import {fileURLToPath} from "node:url";

const root=path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const dir=path.join(root,"site/assets/logo");
fs.mkdirSync(dir,{recursive:true});
const gradient='<linearGradient id="ocean" x1="0" y1="0" x2="1" y2=".48" gradientUnits="objectBoundingBox" spreadMethod="pad"><stop stop-color="#167DAD"/><stop offset="1" stop-color="#20BFA9"/></linearGradient>';
const full="M12 56 36 15 59 56 M36 15H86L59 56H90 M24 39H49";
const compact="M12 55 36 16 59 55 M36 16H86L59 55H90 M24 38H48";
const centers=[[12,56],[36,15],[86,15],[59,56],[90,56]];
const word="M0 25 13 0 26 25 M38 1h25L38 25h27 M79 1v24 M95 25V1h18q7 0 7 7t-7 7H95m13 0 13 10 M136 25V1h24m-24 12h20m-20 12h24 M173 1h26m-13 0v24";
const svg=(viewBox,body,defs="")=>'<svg xmlns="http://www.w3.org/2000/svg" viewBox="'+viewBox+'" role="img"><title>AZIRET</title>'+ (defs?'<defs>'+defs+'</defs>':'')+body+'</svg>';
function mark({color="url(#ocean)",small=false,animated=false}={}){
  const stroke='<path '+(animated?'class="trace" ':'')+'d="'+(small?compact:full)+'" fill="none" stroke="'+color+'" stroke-width="'+(small?8:6.5)+'" stroke-linecap="round" stroke-linejoin="round" pathLength="100"/>';
  const nodes=small?"":centers.map(([x,y],i)=>'<circle '+(animated?'class="node n'+i+'" ':'')+'cx="'+x+'" cy="'+y+'" r="4.5" fill="'+color+'"/>').join("");
  return stroke+nodes;
}
const save=(name,body)=>fs.writeFileSync(path.join(dir,name),body+"\n");
save("logo-mark.svg",svg("0 0 102 71",mark(),gradient));
save("logo-primary.svg",svg("0 0 326 70",mark()+'<path d="'+word+'" transform="translate(119 22)" fill="none" stroke="#172B3A" stroke-width="4" stroke-linecap="square" stroke-linejoin="round"/>',gradient));
save("logo-compact.svg",svg("0 0 102 102",'<g transform="translate(0 15)">'+mark({small:true})+'</g>',gradient));
save("logo-mono-dark.svg",svg("0 0 102 71",mark({color:"#172B3A"})));
save("logo-mono-light.svg",svg("0 0 102 71",mark({color:"#FFFFFF"})));
function app(bg,border){return svg("0 0 102 102",'<rect x="1" y="1" width="100" height="100" rx="23" fill="'+bg+'" stroke="'+border+'"/><g transform="translate(10 24) scale(.8)">'+mark({small:true})+'</g>',gradient)}
save("app-icon-dark.svg",app("#172B3A","#172B3A"));
save("app-icon-light.svg",app("#FFFFFF","#C8DCE4"));
save("favicon.svg",app("#172B3A","#172B3A"));
const motion='<style>@media(prefers-reduced-motion:no-preference){.trace{stroke-dasharray:100;animation:connect .8s .13s both}.node{animation:appear .35s both}.n1{animation-delay:.06s}.n2{animation-delay:.12s}.n3{animation-delay:.18s}.n4{animation-delay:.24s}}@keyframes connect{from{stroke-dashoffset:100}to{stroke-dashoffset:0}}@keyframes appear{from{opacity:0}to{opacity:1}}</style>';
save("logo-animated.svg",svg("0 0 102 71",motion+mark({animated:true}),gradient));
const og = '<defs>'+gradient+'<pattern id="grid" width="40" height="40" patternUnits="userSpaceOnUse"><path d="M40 0H0v40" fill="none" stroke="#C8DCE4"/></pattern><linearGradient id="paper"><stop stop-color="#fff"/><stop offset="1" stop-color="#E9F4F7"/></linearGradient></defs>'+
  '<rect width="1200" height="630" fill="url(#paper)"/><rect width="1200" height="630" fill="url(#grid)" opacity=".46"/><path d="M772 630 910 384l170 39 120-185m-290 146 49-188 121 227" fill="none" stroke="#167DAD" opacity=".3" stroke-width="2"/><g fill="#20BFA9"><circle cx="910" cy="384" r="9"/><circle cx="959" cy="196" r="7"/><circle cx="1080" cy="423" r="7"/></g><g transform="translate(99 142) scale(5)">'+mark()+'</g><path d="'+word+'" transform="translate(585 225) scale(2.45)" fill="none" stroke="#172B3A" stroke-width="4" stroke-linecap="square" stroke-linejoin="round"/>';
fs.writeFileSync(path.join(root,"scripts/og-source.svg"),'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 630">'+og+'</svg>');
