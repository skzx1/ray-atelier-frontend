'use client';
import {useEffect,useState} from 'react';
import {Pause,Play} from 'lucide-react';

export default function MotionEffects(){
 const [paused,setPaused]=useState(false);
 useEffect(()=>{try{setPaused(localStorage.getItem('ray-motion')==='off');}catch{}},[]);
 useEffect(()=>{document.documentElement.classList.toggle('motion-paused',paused);},[paused]);
 useEffect(()=>{
  const seen=new WeakSet<Element>();let frame=0;
  const observer=new IntersectionObserver(entries=>{for(const entry of entries)if(entry.isIntersecting){entry.target.classList.add('reveal-once');observer.unobserve(entry.target);}},{threshold:.08});
  function scan(){for(const element of document.querySelectorAll('.fish-card:not(.skeleton),.demo-account,.how-step,.metric,.species-card,.panel')){
   if(seen.has(element))continue;seen.add(element);
   const index=element.parentElement?Array.from(element.parentElement.children).indexOf(element):0;
   (element as HTMLElement).style.setProperty('--enter-delay',Math.min(index%4,3)*70+'ms');observer.observe(element);
  }}
  scan();const changes=new MutationObserver(()=>{cancelAnimationFrame(frame);frame=requestAnimationFrame(scan);});changes.observe(document.body,{childList:true,subtree:true});
  return()=>{cancelAnimationFrame(frame);changes.disconnect();observer.disconnect();};
 },[]);
 function toggle(){const next=!paused;setPaused(next);try{localStorage.setItem('ray-motion',next?'off':'on');}catch{}}
 return <button type="button" className="motion-toggle" onClick={toggle} aria-label={paused?'เปิดแอนิเมชัน':'พักแอนิเมชัน'} title={paused?'เปิดแอนิเมชัน':'พักแอนิเมชัน'} aria-pressed={paused}>{paused?<Play size={17} aria-hidden="true"/>:<Pause size={17} aria-hidden="true"/>}<span>{paused?'เปิดเอฟเฟกต์':'พักเอฟเฟกต์'}</span></button>;
}
