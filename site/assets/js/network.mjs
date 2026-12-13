import * as T from "./vendor/three-0.179.1/three.module.min.js";
import {globeVector,hubs,networkLinks,land,landDots} from "./network-data.mjs";

const vector=(a,b,r)=>new T.Vector3(...globeVector(a,b,r));
function paths(lines,color,opacity){
  const group=new T.Group();
  const material=new T.LineBasicMaterial({color,transparent:true,opacity,depthWrite:false});
  for(const points of lines)group.add(new T.Line(new T.BufferGeometry().setFromPoints(points),material));
  return group;
}
function arc(a,b,steps=49){
  return Array.from({length:steps+1},(_,i)=>{
    const t=i/steps;
    return a.clone().lerp(b,t).normalize().multiplyScalar(1.005+Math.sin(t*Math.PI)*.135);
  });
}
const vertex="varying vec3 positionOnSphere; void main(){positionOnSphere=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}";
const fragment="varying vec3 positionOnSphere; void main(){vec3 p=normalize(positionOnSphere);float shade=clamp(.51*dot(p,normalize(vec3(-.55,.7,.7)))+.53,0.,1.);vec3 c=mix(vec3(.19,.39,.51),vec3(.49,.74,.81),shade);gl_FragColor=vec4(c,1.);}";

export function mountNetwork(root,{signal,motion}){
  const canvas=root.querySelector("canvas"), figures=root.parentElement;
  const renderer=new T.WebGLRenderer({canvas,alpha:true,antialias:true,powerPreference:"low-power"});
  const scene=new T.Scene(), world=new T.Group(), globe=new T.Group();
  scene.add(world); world.add(globe);
  const camera=new T.PerspectiveCamera(42,1,.1,20);
  camera.position.z=3.6;
  const mobile=matchMedia("(max-width: 570px)");
  const fine=matchMedia("(hover:hover) and (pointer:fine)");
  const globeGeometry=new T.SphereGeometry(1,48,32);
  globe.add(new T.Mesh(globeGeometry,new T.ShaderMaterial({vertexShader:vertex,fragmentShader:fragment})));
  const meridians=[];
  for(let lon=-180;lon<180;lon+=30)meridians.push(Array.from({length:37},(_,i)=>vector(lon,-90+i*5,1.002)));
  for(let lat=-60;lat<=60;lat+=30)meridians.push(Array.from({length:73},(_,i)=>vector(-180+i*5,lat,1.002)));
  globe.add(paths(meridians,0xd5f2f6,.24));
  globe.add(paths(land.map(poly=>[...poly,poly[0]].flatMap(([a,b],i,arr)=>{
    if(i===0)return [vector(a,b,1.007)];
    const [x,y]=arr[i-1],steps=Math.max(1,Math.ceil(Math.hypot(a-x,b-y)/2));
    return Array.from({length:steps},(_,n)=>vector(x+(a-x)*(n+1)/steps,y+(b-y)*(n+1)/steps,1.007));
  })),0xd7ffff,.49));
  globe.add(new T.Points(new T.BufferGeometry().setFromPoints(landDots.map(([a,b])=>vector(a,b,1.01))),new T.PointsMaterial({color:0xa6edeb,size:.013,transparent:true,opacity:.8,depthWrite:false})));
  const points=hubs.map(([a,b])=>vector(a,b,1.017));
  const monitorLinks=paths(networkLinks.map(([a,b])=>arc(points[a],points[b])),0xe1fbff,.76);
  globe.add(monitorLinks);
  const nodeGeo=new T.SphereGeometry(.025,10,8),nodeMat=new T.MeshBasicMaterial({color:0xe7ffff});
  for(const point of points){const node=new T.Mesh(nodeGeo,nodeMat);node.position.copy(point);globe.add(node);}
  const rings=new T.Group();world.add(rings);
  for(const [radius,x,y] of [[1.19,.45,.18],[1.34,1.02,-.48],[1.42,1.25,.42]]){
    const orbit=paths([Array.from({length:121},(_,i)=>new T.Vector3(radius*Math.cos(i*Math.PI/60),radius*Math.sin(i*Math.PI/60),0))],0x167dad,.39);
    orbit.rotation.set(x,y,0);rings.add(orbit);
  }

  let targetX=.12,targetY=-.30,distance=3.6,visible=false,frame=0,last=0,dragging=false,startX=0,startY=0,pointerX=0,pointerY=0;
  const clamp=(value,min,max)=>Math.max(min,Math.min(max,value));
  const draw=()=>{renderer.render(scene,camera)};
  const reset=()=>{targetX=.12;targetY=-.30;distance=3.6;globe.rotation.set(targetX,targetY,0);camera.position.z=distance;draw()};
  reset();
  function resize(){
    const {width,height}=root.getBoundingClientRect();
    if(width<10||height<10)return;
    renderer.setPixelRatio(Math.min(devicePixelRatio,mobile.matches?1.25:1.65));
    renderer.setSize(width,height,false); camera.aspect=width/height;camera.updateProjectionMatrix();
    rings.children[2].visible=!mobile.matches;draw();
  }
  function tick(time){
    frame=0;
    if(!visible||document.hidden||signal.aborted||motion.matches)return;
    const dt=Math.min(time-(last||time),35);last=time;
    if(!dragging&&!mobile.matches)targetY+=dt*.00011;
    globe.rotation.x+=((targetX+pointerY)-globe.rotation.x)*.12;
    globe.rotation.y+=((targetY+pointerX)-globe.rotation.y)*.12;
    camera.position.z+=(distance-camera.position.z)*.17;
    draw();frame=requestAnimationFrame(tick);
  }
  const sync=()=>{
    cancelAnimationFrame(frame);frame=0;last=0;
    if(visible&&!document.hidden&&!motion.matches&&!mobile.matches)frame=requestAnimationFrame(tick);
  };
  const apply=()=>{
    if(motion.matches||!frame){
      globe.rotation.set(targetX,targetY,0);camera.position.z=distance;draw();
    }
  };
  const observer=new IntersectionObserver(entries=>{visible=entries[0].isIntersecting;sync()});
  const sizing=new ResizeObserver(resize);
  observer.observe(root);sizing.observe(root);
  document.addEventListener("visibilitychange",sync,{signal});
  motion.addEventListener("change",()=>{pointerX=pointerY=0;sync();apply()},{signal});
  mobile.addEventListener("change",()=>{resize();sync();apply()},{signal});
  root.addEventListener("pointerdown",event=>{
    if(event.button!==0)return;
    dragging=true;startX=event.clientX;startY=event.clientY;
    if(event.pointerType!=="touch")root.setPointerCapture(event.pointerId);
  },{signal});
  root.addEventListener("pointermove",event=>{
    if(dragging){
      targetY+=(event.clientX-startX)*.007;
      targetX=clamp(targetX+(event.clientY-startY)*.006,-1.1,1.1);
      startX=event.clientX;startY=event.clientY;apply();
    }else if(fine.matches&&!motion.matches){
      const rect=root.getBoundingClientRect();
      pointerX=((event.clientX-rect.left)/rect.width-.5)*.22;
      pointerY=((event.clientY-rect.top)/rect.height-.5)*.14;
    }
  },{signal});
  const end=()=>{dragging=false;pointerX=pointerY=0};
  for(const type of ["pointerup","pointercancel","pointerleave","lostpointercapture"])root.addEventListener(type,end,{signal});
  root.addEventListener("wheel",event=>{
    if(!event.ctrlKey)return;
    event.preventDefault();distance=clamp(distance+event.deltaY*.003,2.75,4.5);apply();
  },{signal,passive:false});
  figures.querySelector(".network-controls").hidden=false;
  figures.querySelector("figcaption").hidden=false;
  figures.addEventListener("click",event=>{
    const action=event.target.closest("button[data-network-action]")?.dataset.networkAction;
    if(!action)return;
    if(action==="reset")reset();
    if(action==="left")targetY-=.29;
    if(action==="right")targetY+=.29;
    if(action==="in")distance=clamp(distance-.28,2.75,4.5);
    if(action==="out")distance=clamp(distance+.28,2.75,4.5);
    apply();
  },{signal});
  canvas.addEventListener("webglcontextlost",event=>{
    event.preventDefault();delete root.dataset.ready;figures.querySelector(".network-controls").hidden=true;
    visible=false;sync();
  },{signal});
  resize();root.dataset.ready="";
  signal.addEventListener("abort",()=>{
    observer.disconnect();sizing.disconnect();cancelAnimationFrame(frame);
    const disposed=new Set();
    scene.traverse(object=>{
      for(const item of [object.geometry,object.material]){
        if(item&&!disposed.has(item)){disposed.add(item);item.dispose()}
      }
    });
    renderer.dispose();
  },{once:true});
}


