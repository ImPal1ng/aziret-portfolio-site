import config from "../config/site.mjs";
import {media,palette,variants} from "../config/content.mjs";
export const esc = v => String(v).replaceAll("&","&amp;").replaceAll("<","&lt;").replaceAll(">","&gt;").replaceAll('"',"&quot;");
export const href = (locale, route="") => (locale==="en"?"/en/":"/")+route.replace(/\.html$/,"");
const picture=(file,alt,w,h,extra="")=>'<img src="'+esc(file)+'" alt="'+esc(alt)+'" width="'+w+'" height="'+h+'" '+extra+'>';
const tags=items=>'<ul class="tags">'+items.map(x=>'<li>'+esc(x)+'</li>').join("")+'</ul>';
const diagramSrc=(d,c)=>c.image?.endsWith(".svg")?c.image.replace(".svg","-"+d.locale+".svg"):c.image;
const sectionIds=["about","expertise","projects","experience","contact"];
const langPair = (d,route)=>["ru","en"].map(l=>'<a href="'+href(l,route)+'" hreflang="'+l+'" lang="'+l+'" data-locale="'+l+'"'+(l===d.locale?' aria-current="true"':'')+'>'+l.toUpperCase()+'</a>').join("");
const navLinks=d=>d.ui.nav.map((n,i)=>'<a href="'+href(d.locale)+"#"+sectionIds[i]+'">'+esc(n)+'</a>').join("");
const wordmark=(animated=false)=>picture(config.files.logo+"logo-primary.svg","AZIRET",326,70)+(animated?picture(config.files.logo+"logo-animated.svg","",102,71,'class="animated-mark" aria-hidden="true"'):"");
const arrow='<span aria-hidden="true">↗</span>';
const contactLink=(label,value,url,extra="")=>'<a class="contact-card'+extra+'" href="'+esc(url)+'" data-cursor="view"><small>'+esc(label)+'</small><strong>'+esc(value)+' '+arrow+'</strong></a>';
function header(d,route){
  return '<a class="skip" href="#main">'+esc(d.ui.skip)+'</a><header class="top"><div class="topinner wrap"><a class="lockup" href="'+href(d.locale)+'">'+wordmark(true)+'</a><nav id="main-navigation" class="nav" aria-label="'+esc(d.ui.menu)+'">'+navLinks(d)+'</nav><div class="header-tools"><div class="lang" role="group" aria-label="'+esc(d.ui.language)+'">'+langPair(d,route)+'</div><button type="button" class="menu-toggle" aria-expanded="false" aria-controls="main-navigation" aria-label="'+esc(d.ui.menu)+'"><i aria-hidden="true"></i><span class="menu-label">'+esc(d.ui.menu)+'</span></button></div></div></header>';
}
function footer(d){
  return '<footer class="footer"><div class="wrap footer-inner"><div><a href="'+href(d.locale)+'">'+picture(config.files.logo+"logo-mono-dark.svg","AZIRET",102,71,'class="footer-logo"')+'</a><div class="footer-signature">'+esc(d.footer.signature)+'</div></div><nav class="footer-links" aria-label="'+esc(d.ui.footerNav)+'"><a href="'+href(d.locale,"#projects")+'">'+esc(d.ui.all)+'</a><a href="'+href(d.locale,"#contact")+'">'+esc(d.ui.nav[4])+'</a><a href="'+href(d.locale,"brand/")+'">'+esc(d.ui.brand)+'</a></nav><svg class="footer-graphics" viewBox="0 0 290 100" aria-hidden="true" fill="none" stroke="#167dad"><path d="M5 100 65 48l46 31 52-53 39 53 44-58 43 39M65 48l98-22 83-5m-135 58h91"/><g fill="#167dad"><circle cx="65" cy="48" r="3"/><circle cx="111" cy="79" r="3"/><circle cx="163" cy="26" r="3"/><circle cx="202" cy="79" r="3"/><circle cx="246" cy="21" r="3"/></g></svg></div></footer>';
}
const person=d=>({ "@context":"https://schema.org","@type":"Person",name:d.hero.first+" "+d.hero.last,jobTitle:d.hero.role,url:config.origin+href(d.locale),sameAs:[config.contact.telegramURL] });
const controls = [["left","←","rotateLeft"],["right","→","rotateRight"],["in","+","zoomIn"],["out","−","zoomOut"],["reset","↺","reset"]];
const icons=[
  '<path d="M5 7h8m6 0h8M9 11v10m14-10v10M9 21h14"/><rect x="3" y="3" width="8" height="8" rx="2"/><rect x="21" y="3" width="8" height="8" rx="2"/><circle cx="9" cy="24" r="3"/><circle cx="23" cy="24" r="3"/>',
  '<circle cx="16" cy="16" r="12"/><circle cx="16" cy="16" r="5"/><path d="M16 4v6m0 12v6M4 16h6m12 0h6"/>',
  '<rect x="4" y="5" width="24" height="9" rx="2"/><rect x="4" y="18" width="24" height="9" rx="2"/><path d="M9 9h1m-1 13h1m5-13h8m-8 13h8"/>',
  '<path d="m11 9-7 7 7 7m10-14 7 7-7 7m-3-18-4 22"/>'
];
function hero(d){
  const h=d.hero,u=d.ui;
  return '<section class="hero" aria-labelledby="hero-title"><div class="wrap hero-grid"><div class="hero-copy"><p class="eyebrow">'+esc(h.role)+'</p><h1 id="hero-title"><span>'+esc(h.first)+'</span><span>'+esc(h.last)+'</span></h1><p class="summary">'+esc(h.summary)+'</p><div class="actions"><a class="btn btn-primary" href="#projects">'+esc(h.action)+' '+arrow+'</a><a class="btn" href="#about">'+esc(h.about)+'</a></div><p class="location">'+esc(h.location)+'</p></div><figure class="network" aria-label="'+esc(h.figure)+'"><div class="network-visual" data-network data-cursor="drag">'+'<picture><source media="(max-width:570px)" srcset="/assets/diagrams/network-mobile.svg">'+picture("/assets/diagrams/network-fallback.svg",h.figure,720,660,'fetchpriority="high"')+'</picture><canvas aria-hidden="true"></canvas></div><figcaption class="mini-note" hidden>'+esc(h.note)+'</figcaption><div class="network-controls" hidden>'+controls.map(([a,b,c])=>'<button type="button" data-network-action="'+a+'" aria-label="'+esc(u[c])+'">'+b+'</button>').join("")+'</div></figure></div></section>';
}
const card=(d,c)=>{
  const p=media[c.id],url=href(d.locale,"projects/"+c.id+".html");
  return '<article class="card reveal"><a class="tile-media" href="'+url+'" data-cursor="view" aria-label="'+esc(c.name)+'">'+picture(diagramSrc(d,p),c.imageAlt,p.w,p.h,'loading="lazy" decoding="async"')+'</a><div class="card-body"><span class="flag">'+esc(c.status)+'</span><h3><a href="'+url+'">'+esc(c.name)+'</a></h3><p>'+esc(c.short)+'</p>'+tags(c.tag)+'<a class="card-link" href="'+url+'" data-cursor="view">'+esc(d.ui.details)+' '+arrow+'</a></div></article>';
};
function home(d){
  const [a,e,ap,p,x,c]=[d.about,d.expertise,d.approach,d.projects,d.experience,d.contact];
  return hero(d)+
    '<section id="about" class="section wrap about-grid"><p class="label">'+esc(a.label)+'</p><h2 class="reveal">'+esc(a.statement)+'</h2><div class="about-story reveal"><p>'+esc(a.story)+'</p><p class="small">'+esc(a.extra)+'</p></div></section>'+
    '<section id="expertise" class="section shaded"><div class="wrap"><header class="section-head reveal"><h2>'+esc(e.title)+'</h2><p>'+esc(e.intro)+'</p></header><div class="expertise">'+e.items.map(([name,body],i)=>'<article class="expertise-card reveal"><svg viewBox="0 0 32 32" aria-hidden="true">'+icons[i]+'</svg><h3>'+esc(name)+'</h3><p>'+esc(body)+'</p></article>').join("")+'</div></div></section>'+
    '<section class="section approach"><div class="wrap approach-grid"><h2 class="reveal">'+esc(ap.title)+'</h2><ol class="principles">'+ap.items.map((item,i)=>'<li class="reveal"><b aria-hidden="true">'+String(i+1).padStart(2,"0")+'</b><span>'+esc(item)+'</span></li>').join("")+'</ol></div></section>'+
    '<section id="projects" class="section wrap"><header class="section-head reveal"><h2>'+esc(p.title)+'</h2><p>'+esc(p.intro)+'</p></header><div class="gallery">'+d.cases.map(k=>card(d,k)).join("")+'</div></section>'+
    '<section id="experience" class="section shaded"><div class="wrap about-grid"><h2 class="reveal">'+esc(x.title)+'</h2><ol class="timeline">'+x.items.map(([company,role,period,body])=>'<li class="reveal"><h3>'+esc(company)+'</h3><strong>'+esc(role)+'</strong><div class="badge"><i></i>'+esc(period)+'</div><p>'+esc(body)+'</p></li>').join("")+'</ol></div></section>'+
    '<section id="contact" class="section wrap"><div class="contact-box reveal"><div><h2>'+esc(c.title)+'</h2><p class="section-summary">'+esc(c.text)+'</p></div><div class="contact-actions"><a class="contact-card" href="'+config.contact.telegramURL+'" data-cursor="view"><small>'+esc(c.type)+'</small><strong>'+esc(d.ui.openTelegram)+' '+arrow+'</strong></a><button class="contact-card" type="button" data-copy="'+config.contact.telegram+'" data-cursor="copy"><small>'+esc(c.handle)+'</small><strong>'+esc(config.contact.telegram)+'</strong></button>'+contactLink(c.email,config.contact.email,"mailto:"+config.contact.email," contact-direct")+contactLink(c.phone,config.contact.phone,"tel:"+config.contact.phoneDial," contact-direct")+'<output id="copy-status" aria-live="polite"></output></div></div></section>';
}
const caseBlock=(label,value)=>'<section><h2>'+esc(label)+'</h2><p>'+esc(value)+'</p></section>';
const flow=c=> c.flow ? '<ol class="flow">'+c.flow.map(s=>'<li>'+esc(s)+'</li>').join("")+'</ol>' : "";
function casePage(d,c,i){
  const u=d.ui,p=media[c.id],src=diagramSrc(d,p);
  const link=(project,label)=>'<a href="'+href(d.locale,"projects/"+project.id+".html")+'"><span>'+esc(label)+'</span>'+esc(project.name)+'</a>';
  return '<article class="case wrap"><header class="case-head"><a href="'+href(d.locale,"#projects")+'">← '+esc(u.projects)+'</a><span class="flag">'+esc(c.status)+'</span><h1>'+esc(c.name)+'</h1><p>'+esc(c.short)+'</p>'+tags(c.tag)+'</header><figure class="case-hero"><a href="'+src+'" aria-label="'+esc(u.expand+": "+c.imageAlt)+'" data-cursor="view">'+picture(src,c.imageAlt,p.w,p.h,'fetchpriority="high"')+'</a><figcaption>'+esc(c.imageAlt)+'</figcaption></figure><div class="case-body">'+caseBlock(u.task,c.task)+'<section><h2>'+esc(u.architecture)+'</h2><p>'+esc(c.arch)+'</p>'+flow(c)+'</section><section><h2>'+esc(u.implementation)+'</h2><ol>'+c.steps.map(k=>'<li>'+esc(k)+'</li>').join("")+'</ol></section>'+caseBlock(u.role,c.role)+caseBlock(u.results,c.result)+(p.next?'<section><h2>'+esc(u.gallery)+'</h2><figure class="case-hero"><a href="'+p.next+'" aria-label="'+esc(u.expand+": "+c.gallery[0])+'">'+picture(p.next,c.gallery[0],1200,790,'loading="lazy"')+'</a><figcaption>'+esc(c.gallery[0])+'</figcaption></figure></section>':"")+'<nav class="case-nav" aria-label="'+esc(u.projects)+'">'+link(d.cases[(i+4)%5],u.prev)+link(d.cases[(i+1)%5],u.next)+'</nav></div></article>';
}
function brand(d,preview=false){
  const b=d.brand,u=d.ui;
  if(preview)return '<section class="brand-page wrap"><div class="brand-intro"><a href="'+href(d.locale,"brand/")+'">← '+esc(u.brand)+'</a><h1>'+esc(u.previewTitle)+'</h1></div><div class="size-sheet">'+["size-light","size-dark"].map((mode,i)=>'<div class="size-cell '+mode+'">'+[16,32,64,512].map(n=>'<figure>'+picture(config.files.logo+(i?"app-icon-dark.svg":"app-icon-light.svg"),"AZIRET",n,n)+'<figcaption>'+n+' × '+n+' px</figcaption></figure>').join("")+'</div>').join("")+'</div></section>';
  return '<article class="brand-page wrap"><div class="brand-intro"><a href="'+href(d.locale)+'">← '+esc(u.home)+'</a><h1>'+esc(b.title)+'</h1><p>'+esc(b.intro)+'</p></div><section><h2>'+esc(b.variants)+'</h2><div class="brand-variants">'+variants.map((v,i)=>'<figure class="brand-tile'+([4,5,8].includes(i)?" dark":"")+'"><a class="plate" href="'+config.files.logo+v+'" aria-label="'+esc(u.expand+": "+b.variantsList[i])+'">'+picture(config.files.logo+v,"AZIRET · "+b.variantsList[i],220,100)+'</a><figcaption>'+esc(b.variantsList[i])+'</figcaption></figure>').join("")+'</div></section><section><h2>'+esc(b.palette)+'</h2><ul class="swatches">'+palette.map((hex,i)=>'<li><svg viewBox="0 0 140 60" preserveAspectRatio="none" aria-hidden="true"><rect width="140" height="60" fill="'+hex+'"/></svg><b>'+esc(b.colors[i])+'</b><code>'+hex+'</code></li>').join("")+'</ul></section><section><h2>'+esc(b.rules)+'</h2><ul class="brand-notes">'+b.notes.map(n=>'<li>'+esc(n)+'</li>').join("")+'</ul><a class="btn" href="'+href(d.locale,"brand/preview.html")+'">'+esc(u.brandPreview)+' '+arrow+'</a></section></article>';
}
export function render(d,route="",type="home",index=0){
  const c=d.cases[index];
  const title=type==="home"?d.seo.home:(type==="case"?c.name:type==="preview"?d.ui.previewTitle:type==="error"?d.ui.notFound:d.brand.title)+" · AZIRET";
  const description=type==="case"?c.short:type==="brand"||type==="preview"?d.brand.intro:d.seo.description;
  const canonical=config.origin+href(d.locale,route);
  const social=config.origin+config.files.logo+"og-image.png";
  const head='<meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="theme-color" content="#F2F5F7"><meta data-page name="description" content="'+esc(description)+'"><meta data-page property="og:title" content="'+esc(title)+'"><meta data-page property="og:description" content="'+esc(description)+'"><meta data-page property="og:type" content="website"><meta data-page property="og:locale" content="'+(d.locale==="ru"?"ru_RU":"en_US")+'"><meta data-page property="og:locale:alternate" content="'+(d.locale==="ru"?"en_US":"ru_RU")+'"><meta data-page property="og:url" content="'+canonical+'"><meta data-page property="og:image" content="'+social+'"><link data-page rel="canonical" href="'+canonical+'">'+["ru","en"].map(l=>'<link data-page rel="alternate" hreflang="'+l+'" href="'+config.origin+href(l,route)+'">').join("")+'<link data-page rel="alternate" hreflang="x-default" href="'+config.origin+href("ru",route)+'"><link rel="icon" href="/assets/logo/favicon.ico" sizes="16x16 32x32 48x48"><link rel="icon" href="/assets/logo/favicon.svg" type="image/svg+xml"><link rel="apple-touch-icon" href="/assets/logo/apple-touch-icon.png"><link rel="stylesheet" href="/assets/bundle.css">'+(type==="error"?'<meta name="robots" content="noindex">':"")+'<script type="application/ld+json" data-page>'+JSON.stringify(person(d))+'</script><title>'+esc(title)+'</title><script type="module" src="/assets/js/main.mjs"></script>';
  const body=type==="home"?home(d):type==="case"?casePage(d,c,index):type==="error"?'<section class="case wrap"><h1>'+esc(d.ui.notFound)+'</h1><a class="btn" href="'+href(d.locale)+'">'+esc(d.ui.home)+'</a></section>':brand(d,type==="preview");
  return '<!doctype html><html lang="'+d.locale+'" data-page-type="'+type+'"><head>'+head+'</head><body><div id="layout">'+header(d,route)+'<main id="main" tabindex="-1">'+body+'</main>'+footer(d)+'</div></body></html>\n';
}




