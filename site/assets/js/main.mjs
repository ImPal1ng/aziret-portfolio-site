import {flags,ui} from "./settings.mjs";

const reduce=matchMedia("(prefers-reduced-motion: reduce)");
let controller;
let navigating=false;
let menus;
const storage={
  get(store,key){try{return window[store].getItem(key)}catch{return null}},
  set(store,key,value){try{window[store].setItem(key,value);return true}catch{return false}},
};
const locale=()=>document.documentElement.lang==="en"?"en":"ru";
const t=key=>ui[locale()][key];

function intro(){
  if(!flags.splash||storage.get("sessionStorage","aziret-intro")||!storage.set("sessionStorage","aziret-intro","1"))return;
  if(reduce.matches||document.documentElement.dataset.pageType!=="home")return;
  const splash=document.createElement("div"),mark=new Image(),skip=document.createElement("button");
  splash.className="splash";
  mark.src="/assets/logo/logo-animated.svg";mark.alt="";
  skip.type="button";skip.className="btn";skip.textContent=t("skipSplash");
  splash.append(mark,skip);document.body.append(splash);
  const previous=document.activeElement;
  const timer=setTimeout(close,780);
  function close(){
    clearTimeout(timer);reduce.removeEventListener("change",close);document.removeEventListener("keydown",dismiss);
    const focused=splash.contains(document.activeElement);
    splash.remove();
    if(focused)(previous?.tagName!=="BODY"?previous:document.querySelector("#main"))?.focus({preventScroll:true});
  }
  function dismiss(event){if(event.key==="Escape"||event.key==="Tab")close()}
  skip.addEventListener("click",close,{once:true});
  reduce.addEventListener("change",close,{once:true});
  document.addEventListener("keydown",dismiss);
}
function mountMenu(signal){
  const menu=document.querySelector(".nav"),toggle=document.querySelector(".menu-toggle");
  if(!menu||!toggle)return;
  function close(returnFocus=false){
    delete menu.dataset.open;toggle.setAttribute("aria-expanded","false");
    if(returnFocus)toggle.focus();
  }
  toggle.addEventListener("click",()=>{
    if(menu.hasAttribute("data-open"))close();
    else{menu.dataset.open="";toggle.setAttribute("aria-expanded","true");menu.querySelector("a")?.focus();}
  },{signal});
  menu.addEventListener("click",event=>{if(event.target.closest("a"))close()},{signal});
  document.addEventListener("keydown",event=>{
    if(event.key==="Escape"&&menu.hasAttribute("data-open"))close(true);
  },{signal});
  document.addEventListener("pointerdown",event=>{
    if(!menu.contains(event.target)&&!toggle.contains(event.target))close();
  },{signal});
  menus=close;
}
function mountReveal(signal){
  if(!flags.reveal||reduce.matches||!("IntersectionObserver" in window))return;
  const nodes=document.querySelectorAll(".reveal");
  const observer=new IntersectionObserver(entries=>{
    for(const entry of entries){
      if(entry.isIntersecting){
        delete entry.target.dataset.pending;observer.unobserve(entry.target);
      }else entry.target.dataset.pending="";
    }
  },{threshold:.04,rootMargin:"0px 0px 16px"});
  for(const node of nodes)observer.observe(node);
  const clean=()=>{observer.disconnect();for(const node of nodes)delete node.dataset.pending};
  signal.addEventListener("abort",clean,{once:true});
  reduce.addEventListener("change",()=>{if(reduce.matches)clean()},{signal});
  document.addEventListener("focusin",event=>{
    const card=event.target.closest(".reveal[data-pending]");
    if(card){delete card.dataset.pending;observer.unobserve(card)}
  },{signal});
}
function mountNetwork(signal){
  const network=document.querySelector("[data-network]");
  if(!network||!flags.network||!("IntersectionObserver" in window))return;
  const figure=network.parentElement;
  const controls=figure.querySelector(".network-controls");
  const note=figure.querySelector("figcaption");
  const mobile=matchMedia("(max-width: 570px)");
  let started=false,queued=null;
  controls.hidden=false;
  note.hidden=false;
  async function load(){
    if(started||signal.aborted)return;
    started=true;
    observer.disconnect();
    try {
      const scene=await import("./network.mjs");
      if(signal.aborted)return;
      scene.mountNetwork(network,{signal,motion:reduce});
      queued?.click();queued=null;
    }catch{
      controls.hidden=true;
      note.hidden=true;
    }
  }
  figure.addEventListener("click",event=>{
    const button=event.target.closest("button[data-network-action]");
    if(!button||network.dataset.ready!==undefined)return;
    queued=button;void load();
  },{signal});
  network.addEventListener("pointerdown",load,{signal,passive:true});
  const observer=new IntersectionObserver(entries=>{
    if(!entries[0].isIntersecting||mobile.matches||reduce.matches)return;
    const defer=()=>{if("requestIdleCallback" in window)requestIdleCallback(load,{timeout:1500});else setTimeout(load,160)};
    if(document.readyState==="complete")defer();
    else window.addEventListener("load",defer,{once:true,signal});
  },{threshold:.08});
  observer.observe(network);
  signal.addEventListener("abort",()=>observer.disconnect(),{once:true});
}
function mountCursor(signal){
  const fine=matchMedia("(hover:hover) and (pointer:fine)");
  if(!flags.cursor||!fine.matches||reduce.matches)return;
  const hint=document.createElement("div");
  hint.className="cursor";hint.setAttribute("aria-hidden","true");
  document.body.append(hint);
  document.addEventListener("pointermove",event=>{
    const target=event.target.closest("[data-cursor]");
    if(event.pointerType!=="mouse"||!target||!fine.matches||reduce.matches){hint.style.opacity=0;return}
    hint.textContent=t(target.dataset.cursor);
    hint.style.transform="translate("+Math.min(event.clientX+13,innerWidth-90)+"px,"+Math.min(event.clientY+17,innerHeight-35)+"px)";
    hint.style.opacity=1;
  },{signal,passive:true});
  document.addEventListener("pointerout",event=>{if(!event.relatedTarget)hint.style.opacity=0},{signal});
  signal.addEventListener("abort",()=>hint.remove(),{once:true});
}
function mount(){
  controller?.abort();
  controller=new AbortController();
  const {signal}=controller;
  mountMenu(signal);mountReveal(signal);mountNetwork(signal);mountCursor(signal);
}
function updateDocument(next){
  document.title=next.title;
  document.documentElement.lang=next.documentElement.lang;
  document.documentElement.dataset.pageType=next.documentElement.dataset.pageType;
  for(const old of document.head.querySelectorAll("[data-page]"))old.remove();
  for(const item of next.head.querySelectorAll("[data-page]"))document.head.append(document.importNode(item,true));
  const layout=document.importNode(next.querySelector("#layout"),true);
  layout.querySelectorAll(".animated-mark").forEach(image=>image.remove());
  document.querySelector("#layout").replaceWith(layout);
  mount();
}
async function changeLocale(url,{replace=false,focus=true,historyMode=true}={}){
  if(navigating)return;
  navigating=true;
  try{
    const currentY=scrollY;
    const target=new URL(url,location.href);
    const result=await fetch(target.pathname+target.search,{headers:{Accept:"text/html"}});
    if(!result.ok)throw new Error("Localized page unavailable");
    const next=new DOMParser().parseFromString(await result.text(),"text/html");
    if(!next.querySelector("#layout"))throw new Error("Invalid localized page");
    updateDocument(next);
    if(historyMode)history[replace?"replaceState":"pushState"]({aziret:true},"",target.pathname+target.search+target.hash);
    if(target.hash&&document.getElementById(target.hash.slice(1)))document.getElementById(target.hash.slice(1)).scrollIntoView();
    else scrollTo({top:currentY,behavior:"instant"});
    if(focus)document.querySelector('#main').focus({preventScroll:true});
  }catch{location[replace?"replace":"assign"](url)}
  finally{navigating=false}
}
document.documentElement.classList.add("js");
history.replaceState({aziret:true},"");
document.addEventListener("click",async event=>{
  const link=event.target.closest("a[data-locale]"),button=event.target.closest("[data-copy]");
  if(link&&event.button===0&&!event.ctrlKey&&!event.metaKey&&!event.altKey&&!event.shiftKey){
    event.preventDefault();
    storage.set("localStorage","aziret-locale",link.dataset.locale);
    if(link.dataset.locale!==locale()){
      const url=new URL(link.href); url.hash=location.hash;
      menus?.();await changeLocale(url.href);
    }
  }
  if(button){
    const status=document.getElementById("copy-status");
    try{
      if(navigator.clipboard?.writeText)await navigator.clipboard.writeText(button.dataset.copy);
      else{
        const field=document.createElement("textarea");field.value=button.dataset.copy;
        field.className="clipboard-input";document.body.append(field);field.select();
        const ok=document.execCommand("copy");field.remove();button.focus();
        if(!ok)throw new Error("Copy unavailable");
      }
      if(status)status.textContent=t("copied");
    }catch{if(status)status.textContent=t("copyError")+": "+button.dataset.copy}
  }
});
let loadedPath=location.pathname;
new MutationObserver(()=>{loadedPath=location.pathname}).observe(document.documentElement,{attributes:true,attributeFilter:["lang"]});
window.addEventListener("popstate",event=>{
  if(location.pathname!==loadedPath&&event.state?.aziret){
    loadedPath=location.pathname;
    void changeLocale(location.href,{historyMode:false});
  }
});
mount();
const prior=storage.get("localStorage","aziret-locale");
if(location.pathname==="/"&&!location.hash){
  const preference=prior??(navigator.language?.toLowerCase().startsWith("ru")?"ru":"en");
  if(preference==="en") await changeLocale("/en/",{replace:true,focus:false});
}
intro();



