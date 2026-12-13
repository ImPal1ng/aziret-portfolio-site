import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import {fileURLToPath} from "node:url";
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),"../site");
const html=fs.readdirSync(root,{recursive:true}).filter(f=>f.endsWith(".html"));
for(const file of html){
  const page=fs.readFileSync(path.join(root,file),"utf8");
  assert.equal((page.match(/<h1\b/g)||[]).length,1,file);
  assert.equal((page.match(/rel="alternate" hreflang="(?:ru|en|x-default)"/g)||[]).length,3,file);
  assert(page.includes('"@type":"Person"'),file);
  const ids=new Set([...page.matchAll(/\bid="([^"]+)"/g)].map(m=>m[1]));
  for(const [,ref] of page.matchAll(/\b(?:href|src)="([^"]+)"/g)){
    if(ref.startsWith("#")){assert(ids.has(ref.slice(1)),file+" "+ref);continue}
    if(!ref.startsWith("/")||ref.startsWith("//"))continue;
    const local=ref.split("#")[0];
    const target=path.join(root,local);
    assert([target,path.join(target,"index.html"),target+".html"].some(candidate=>fs.existsSync(candidate)&&fs.statSync(candidate).isFile()),file+" "+ref);
  }
}
const logo=path.join(root,"assets/logo");
const ico=fs.readFileSync(path.join(logo,"favicon.ico"));
assert.equal(ico.readUInt16LE(2),1);assert.equal(ico.readUInt16LE(4),3);
assert.deepEqual([ico[6],ico[22],ico[38]],[16,32,48]);
for(const [name,w,h] of [["apple-touch-icon.png",180,180],["og-image.png",1200,630]]){
  const bytes=fs.readFileSync(path.join(logo,name));
  assert.equal(bytes.readUInt32BE(16),w);assert.equal(bytes.readUInt32BE(20),h);
}
for(const name of fs.readdirSync(logo).filter(f=>f.endsWith(".svg"))){
  const svg=fs.readFileSync(path.join(logo,name),"utf8");
  assert(svg.includes("viewBox="),name);
  assert(!/<image\b|<text\b|font-family/i.test(svg),name);
}
console.log("PASS",html.length,"HTML files, local assets, locales, SVG and icon sizes");

