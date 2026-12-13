import fs from "node:fs";
import http from "node:http";
import path from "node:path";
import {fileURLToPath} from "node:url";

const root=path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const site=path.join(root,"site");
const types={".html":"text/html; charset=utf-8",".css":"text/css; charset=utf-8",".mjs":"text/javascript; charset=utf-8",".js":"text/javascript; charset=utf-8",".svg":"image/svg+xml",".ico":"image/x-icon",".png":"image/png",".txt":"text/plain; charset=utf-8",".xml":"application/xml"};
const headerRules=fs.readFileSync(path.join(site,"_headers"),"utf8").trim().split(/\r?\n\r?\n/).map(block=>{
  const [pattern,...directives]=block.split(/\r?\n/);
  return {pattern,directives:directives.map(line=>line.trim())};
});

function responseHeaders(pathname){
  const result={};
  for(const {pattern,directives} of headerRules){
    const matches=pattern.endsWith("*")?pathname.startsWith(pattern.slice(0,-1)):pathname===pattern;
    if(!matches)continue;
    for(const directive of directives){
      if(directive.startsWith("! ")){delete result[directive.slice(2)];continue;}
      const i=directive.indexOf(": ");
      if(i>=0)result[directive.slice(0,i)]=directive.slice(i+2);
    }
  }
  return result;
}

const server=http.createServer((req,res)=>{
  try{
    const url=new URL(req.url,"http://127.0.0.1");
    if(process.env.AZIRET_RASTER==="1"&&url.pathname==="/__raster"){
      const {searchParams:opts}=url;
      const key=opts.get("kind")==="og"?"og":"icon";
      const size=key==="og"?[1200,630]:[16,32,48,180].includes(Number(opts.get("size")))?Array(2).fill(Number(opts.get("size"))):[32,32];
      const img=key==="og"?"/__og.svg":"/assets/logo/app-icon-dark.svg";
      res.writeHead(200,{"Content-Type":types[".html"]});
      return res.end('<!doctype html><body style="margin:0"><img style="display:block" width="'+size[0]+'" height="'+size[1]+'" src="'+img+'" alt=""></body>');
    }
    if(process.env.AZIRET_RASTER==="1"&&url.pathname==="/__og.svg"){
      res.writeHead(200,{"Content-Type":types[".svg"]});
      return res.end(fs.readFileSync(path.join(root,"scripts/og-source.svg")));
    }
    const requested=path.resolve(site,"."+decodeURIComponent(url.pathname));
    const found=requested.startsWith(site+path.sep)||requested===site
      ?[requested,path.join(requested,"index.html"),requested+".html"].find(candidate=>fs.existsSync(candidate)&&fs.statSync(candidate).isFile()):null;
    if(found&&url.pathname.endsWith(".html")&&!url.pathname.endsWith("/404.html")){
      const clean=url.pathname.endsWith("/index.html")?url.pathname.slice(0,-10):url.pathname.slice(0,-5);
      res.writeHead(308,{Location:clean+url.search});
      return res.end();
    }
    const language404=url.pathname.startsWith("/en/")?"en/404.html":"404.html";
    const result=found || path.join(site,language404);
    res.writeHead(found?200:404,{...responseHeaders(url.pathname),"Content-Type":types[path.extname(result)]||"application/octet-stream"});
    res.end(fs.readFileSync(result));
  }catch{res.writeHead(400).end()}
});
server.listen(Number(process.env.PORT||8117),"127.0.0.1",()=>console.log(server.address().port));


