'use client';
import {useEffect,useLayoutEffect,useRef,useState} from 'react';
import {ArrowDown,ArrowLeft,ArrowRight,ShieldCheck,Waves} from 'lucide-react';
import OceanCurrent from './ocean-current';
import Link from 'next/link';

const scenes=[
 {name:'Black Diamond',label:'เสน่ห์ของลายจุดบนพื้นเข้ม',image:'/theme/ocean-ray.svg'},
 {name:'Pearl',label:'ลวดลายอ่อนละมุน ดูโดดเด่นทุกมุม',image:'/theme/ocean-ray-pearl.svg'},
 {name:'Motoro',label:'ลายวงกลมอบอุ่น มีเอกลักษณ์เฉพาะตัว',image:'/theme/ocean-ray-motoro.svg'},
 {name:'Henlei',label:'ลายจุดสีอ่อน ตัดกับพื้นเข้มอย่างลงตัว',image:'/theme/ocean-ray-henlei.svg'},
 {name:'Orbignyi',label:'ลวดลายร่างแห โดดเด่นในทุกการเคลื่อนไหว',image:'/theme/ocean-ray-orbignyi.svg'},
];

export default function OceanHero({description}:{description:string}){
 const [slide,setSlide]=useState<{index:number;previous:number|null;direction:1|-1;revision:number}>({index:0,previous:null,direction:1,revision:0});
 const selected=slide.index;const root=useRef<HTMLElement>(null),scrollFrame=useRef(0);
 function selectScene(index:number,direction?:1|-1){setSlide(current=>index===current.index?current:{index,previous:current.index,direction:direction??(index>current.index?1:-1),revision:current.revision+1});}
 useLayoutEffect(()=>{
  const element=root.current;if(!element||!slide.revision)return;
  const incoming=Array.from(element.querySelectorAll<HTMLElement>('.scene-slide-in,.scene-title-in,.scene-caption-in'));
  const outgoing=Array.from(element.querySelectorAll<HTMLElement>('.scene-slide-out,.scene-title-out,.scene-caption-out'));
  let frame=0;const direction=slide.direction,started=performance.now();
  function apply(progress:number){const eased=1-(1-progress)**3;
   for(const item of incoming){const distance=item.classList.contains('scene-slide-in')?element!.clientWidth:150;item.style.translate=direction*distance*(1-eased)+'px 0';item.style.opacity=String(Math.min(1,progress*6));}
   for(const item of outgoing){const distance=item.classList.contains('scene-slide-out')?element!.clientWidth:150;item.style.translate=-direction*distance*eased+'px 0';item.style.opacity=String(1-progress);}
  }
  function tick(now:number){const progress=Math.min((now-started)/900,1);apply(progress);frame=progress<1?requestAnimationFrame(tick):0;}
  function pause(){if(document.documentElement.classList.contains('motion-paused')){cancelAnimationFrame(frame);frame=0;apply(1);}}
  apply(0);if(document.documentElement.classList.contains('motion-paused'))apply(1);else frame=requestAnimationFrame(tick);
  const preference=new MutationObserver(pause);preference.observe(document.documentElement,{attributes:true,attributeFilter:['class']});
  return()=>{cancelAnimationFrame(frame);preference.disconnect();};
 },[slide.revision,slide.direction]);
 useEffect(()=>{if(!slide.revision)return;const timer=setTimeout(()=>setSlide(current=>({...current,previous:null})),1000);return()=>clearTimeout(timer);},[slide.revision]);
 useEffect(()=>{
  function cancel(){cancelAnimationFrame(scrollFrame.current);scrollFrame.current=0;}
  function key(event:KeyboardEvent){if(['ArrowUp','ArrowDown','PageUp','PageDown','Home','End',' '].includes(event.key))cancel();}
  window.addEventListener('wheel',cancel,{passive:true});window.addEventListener('touchstart',cancel,{passive:true});window.addEventListener('pointerdown',cancel,{passive:true});window.addEventListener('keydown',key);
  return()=>{cancel();window.removeEventListener('wheel',cancel);window.removeEventListener('touchstart',cancel);window.removeEventListener('pointerdown',cancel);window.removeEventListener('keydown',key);};
 },[]);
 useEffect(()=>{
  const element=root.current;if(!element)return;
  let timer:ReturnType<typeof setTimeout>|undefined,visible=false;
  function schedule(){
   clearTimeout(timer);
   if(visible&&!document.hidden&&!document.documentElement.classList.contains('motion-paused'))timer=setTimeout(()=>setSlide(current=>({index:(current.index+1)%scenes.length,previous:current.index,direction:1,revision:current.revision+1})),10000);
  }
  const intersection=new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;schedule();},{threshold:.25});intersection.observe(element);
  const preference=new MutationObserver(schedule);preference.observe(document.documentElement,{attributes:true,attributeFilter:['class']});
  document.addEventListener('visibilitychange',schedule);
  return()=>{clearTimeout(timer);intersection.disconnect();preference.disconnect();document.removeEventListener('visibilitychange',schedule);};
 },[selected]);
 useEffect(()=>{
  const element=root.current;if(!element)return;
  const reduced=matchMedia('(prefers-reduced-motion: reduce)'),pointer=matchMedia('(hover: hover) and (pointer: fine)');
  let frame=0,visible=true,enabled=true;const target={x:0,y:0,scroll:0},current={...target};
  function draw(){
   frame=0;if(!enabled||!visible)return;
   let moving=false;
   for(const key of ['x','y','scroll'] as const){current[key]+=(target[key]-current[key])*.085;if(Math.abs(target[key]-current[key])>.001)moving=true;}
   element!.style.setProperty('--scene-x',current.x.toFixed(4));element!.style.setProperty('--scene-y',current.y.toFixed(4));element!.style.setProperty('--scene-scroll',current.scroll.toFixed(4));
   if(moving)frame=requestAnimationFrame(draw);
  }
  function queue(){if(enabled&&visible&&!frame)frame=requestAnimationFrame(draw);}
  function sync(){
   enabled=!reduced.matches&&!document.documentElement.classList.contains('motion-paused');
   if(!enabled){cancelAnimationFrame(frame);frame=0;for(const key of ['x','y','scroll'] as const){target[key]=current[key]=0;element!.style.setProperty('--scene-'+key,'0');}}
   else scroll();
  }
  function move(event:PointerEvent){if(!pointer.matches||!enabled)return;const bounds=element!.getBoundingClientRect();target.x=(event.clientX-bounds.left)/bounds.width-.5;target.y=(event.clientY-bounds.top)/bounds.height-.5;queue();}
  function leave(){target.x=target.y=0;queue();}
  function scroll(){const bounds=element!.getBoundingClientRect();target.scroll=Math.min(1,Math.max(0,-bounds.top/bounds.height));queue();}
  const intersection=new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;if(visible)scroll();else{cancelAnimationFrame(frame);frame=0;}});intersection.observe(element);
  const preference=new MutationObserver(sync);preference.observe(document.documentElement,{attributes:true,attributeFilter:['class']});
  element.addEventListener('pointermove',move,{passive:true});element.addEventListener('pointerleave',leave);window.addEventListener('scroll',scroll,{passive:true});reduced.addEventListener('change',sync);sync();
  return()=>{cancelAnimationFrame(frame);intersection.disconnect();preference.disconnect();element.removeEventListener('pointermove',move);element.removeEventListener('pointerleave',leave);window.removeEventListener('scroll',scroll);reduced.removeEventListener('change',sync);};
 },[]);
 function collection(){
  const collection=document.getElementById('collection');if(!collection)return;
  cancelAnimationFrame(scrollFrame.current);scrollFrame.current=0;
  const start=window.scrollY,end=Math.min(start+collection.getBoundingClientRect().top,document.documentElement.scrollHeight-window.innerHeight);
  // Explicit navigation always scrolls smoothly, including reduced-motion browsers.
  const started=performance.now();
  function step(now:number){const progress=Math.min((now-started)/1100,1),ease=progress<.5?4*progress**3:1-(-2*progress+2)**3/2;window.scrollTo({top:start+(end-start)*ease,behavior:'instant'});scrollFrame.current=progress<1?requestAnimationFrame(step):0;}
  scrollFrame.current=requestAnimationFrame(step);
 }
 const scene=scenes[selected];
 return <section ref={root} className={"hero ocean-hero relative isolate flex items-center overflow-hidden cinematic-hero scene-"+selected+(slide.direction===-1?' slide-backwards':'')} aria-label="สำรวจโลกปลากระเบน">
  <div className="hero-world" aria-hidden="true"><div className="hero-backdrop"><img className="ocean-scene" src="/theme/ocean-background.svg" alt=""/></div><div className="hero-orbit"/><div className="hero-ray-parallax">{slide.previous!==null&&<div className="hero-ray-arrival scene-slide-out" key={'out-'+slide.revision}><img className="ocean-scene ocean-ray" src={scenes[slide.previous].image} alt=""/></div>}<div className={'hero-ray-arrival scene-current-ray'+(slide.revision?' scene-slide-in':'')} key={'in-'+selected}><img className="ocean-scene ocean-ray" src={scene.image} alt=""/></div></div></div>
  {slide.previous!==null&&<div className="hero-type scene-title-out" key={'title-out-'+slide.revision} aria-hidden="true">{scenes[slide.previous].name}</div>}<div className={'hero-type'+(slide.revision?' scene-title-in':'')} key={'type-'+selected} aria-hidden="true">{scene.name}</div><OceanCurrent/><div className="hero-curtain" aria-hidden="true"/>
  <div className="hero-copy"><div className="eyebrow flex items-center gap-2.5"><Waves size={20} aria-hidden="true"/> SELECTED WITH CARE</div><h1><span className="title-mask"><span>ปลากระเบนตัวที่ใช่</span></span><span className="title-mask"><em>เริ่มต้นที่นี่</em></span></h1><p>{description}</p><button className="primary inline-flex items-center justify-center gap-2.5" onClick={collection}>เลือกชมปลาของเรา <ArrowRight size={18}/></button><div className="hero-assurance flex items-center gap-3"><ShieldCheck size={20}/><span>เลือกรายตัว · ตรวจสุขภาพก่อนแพ็ค<br/><small>ดูแลการส่งมอบในทุกขั้นตอน</small></span></div></div>
  <div className="scene-caption">{slide.previous!==null&&<div className="scene-caption-out" key={'caption-out-'+slide.revision} aria-hidden="true"><span className="scene-number">0{slide.previous+1}<small> / 0{scenes.length}</small></span><strong>{scenes[slide.previous].name}</strong><p>{scenes[slide.previous].label}</p><small>ภาพประกอบสายพันธุ์</small></div>}<div className={'scene-current-caption'+(slide.revision?' scene-caption-in':'')} key={selected}><span className="scene-number">0{selected+1}<small> / 0{scenes.length}</small></span><strong>{scene.name}</strong><p>{scene.label}</p><small>ภาพประกอบสายพันธุ์</small></div></div>
  <div className="scene-controls" role="group" aria-label="เลือกภาพสายพันธุ์"><button className="scene-arrow" aria-label="สายพันธุ์ก่อนหน้า" onClick={()=>selectScene((selected+scenes.length-1)%scenes.length,-1)}><ArrowLeft size={18}/></button>{scenes.map((item,index)=><button key={item.name} aria-label={'แสดง '+item.name} className={'scene-choice'+(selected===index?' selected':'')} aria-pressed={selected===index} onClick={()=>selectScene(index)}><span>0{index+1}</span></button>)}<button className="scene-arrow" aria-label="สายพันธุ์ถัดไป" onClick={()=>selectScene((selected+1)%scenes.length,1)}><ArrowRight size={18}/></button></div>
  <Link href="/water-ripple" className="absolute right-6 top-6 z-10 inline-flex min-h-11 items-center gap-2 rounded-full border border-white/25 bg-[#17233e]/60 px-4 text-xs text-white no-underline backdrop-blur-sm hover:bg-[#17233e]/80 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"><Waves size={16} aria-hidden="true"/>ลองภาพระลอกน้ำ<ArrowRight size={14} aria-hidden="true"/></Link>
  <button className="scene-scroll" onClick={collection}><span className="scroll-line" aria-hidden="true"/><span>สำรวจคอลเลกชัน</span><ArrowDown size={16}/></button>
  <svg className="ocean-waves" viewBox="0 0 1600 110" preserveAspectRatio="none" aria-hidden="true"><path d="M0 17Q460 145 950 56T1600 39V110H0Z" fill="#dfe6ff"/><path d="M0 32Q480 149 960 78T1600 52V110H0Z" fill="white"/></svg>
 </section>;
}
