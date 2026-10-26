'use client';
import {useEffect,useRef} from 'react';
import type {CSSProperties} from 'react';

const bubbles=[7,15,24,33,43,53,62,72,82,91,97,38,57,19];

export default function OceanCurrent(){
 const root=useRef<HTMLDivElement>(null);
 useEffect(()=>{
  const element=root.current,hero=element?.closest<HTMLElement>('.ocean-hero,.login-ocean');if(!element||!hero)return;
  const lights=Array.from(element.querySelectorAll<HTMLElement>('.current-light'));
  const particles=Array.from(element.querySelectorAll<HTMLElement>('.current-bubble'));
  const schools=Array.from(element.querySelectorAll<SVGElement>('.current-school'));
  const caustic=element.querySelector<HTMLElement>('.current-caustic');
  const backdrop=hero.querySelector<HTMLElement>('.hero-backdrop,.login-backdrop');
  const ray=hero.querySelector<HTMLElement>('.login-ray');
  const rings=Array.from(hero.querySelectorAll<HTMLElement>('.login-orbit'));
  const waves=Array.from(hero.querySelectorAll<SVGElement>('.ocean-waves path'));
  let frame=0,visible=false,last=0,elapsed=0,width=hero.clientWidth,height=hero.clientHeight;
  function draw(now:number){
   frame=0;if(!last)last=now;
   const delta=now-last;
   if(delta>=32){
    elapsed+=Math.min(delta,100)/1000;last=now;const t=elapsed;
    if(backdrop)backdrop.style.translate=`${Math.sin(t/7)*12}px ${Math.cos(t/9)*8}px`;
    if(ray){ray.style.translate=`${Math.sin(t/6)*12}px ${Math.sin(t/4)*16}px`;ray.style.rotate=`${Math.sin(t/7)*2}deg`;}
    rings.forEach((ring,i)=>{ring.style.rotate=`${t*(i?-1:1)*2}deg`;});
    lights.forEach((light,i)=>{light.style.translate=`${Math.sin(t/6+i*1.7)*width*.045}px ${Math.cos(t/8+i)*12}px`;light.style.opacity=String(.4+Math.sin(t/5+i)*.15);});
    if(caustic){caustic.style.translate=`${Math.sin(t/11)*28}px ${Math.cos(t/8)*17}px`;caustic.style.opacity=String(.15+Math.sin(t/6)*.045);}
    particles.forEach((bubble,i)=>{
     const progress=(t/(14+i%5*3)+i*.137)%1;
     bubble.style.translate=`${Math.sin(t/3+i)*18}px ${-progress*(height+65)}px`;
     bubble.style.opacity=String(Math.min(progress*7,(1-progress)*5,.55));
    });
    schools.forEach((school,i)=>{school.style.translate=`${Math.sin(t/(9+i*3)+i)*45}px ${Math.cos(t/6+i)*13}px`;});
    waves.forEach((wave,i)=>{wave.style.translate=`0 ${Math.sin(t/(4+i)+i)*5}px`;});
   }
   frame=requestAnimationFrame(draw);
  }
  function sync(){
   cancelAnimationFrame(frame);frame=0;last=0;
   if(visible&&!document.hidden&&!document.documentElement.classList.contains('motion-paused'))frame=requestAnimationFrame(draw);
  }
  // The user explicitly requested ambient movement; the visible pause control remains available.
  const intersection=new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;sync();});intersection.observe(hero);
  const resize=new ResizeObserver(()=>{width=hero!.clientWidth;height=hero!.clientHeight;});resize.observe(hero);
  const preference=new MutationObserver(sync);preference.observe(document.documentElement,{attributes:true,attributeFilter:['class']});
  document.addEventListener('visibilitychange',sync);
  return()=>{cancelAnimationFrame(frame);intersection.disconnect();resize.disconnect();preference.disconnect();document.removeEventListener('visibilitychange',sync);if(backdrop)backdrop.style.translate='';waves.forEach(wave=>wave.style.translate='');};
 },[]);
 return <div ref={root} className="ocean-current" aria-hidden="true">
  {[0,1,2].map(i=><span key={i} className={'current-light current-light-'+i}/>)}
  <span className="current-caustic"/>
  {bubbles.map((x,i)=><i key={x} className="current-bubble" style={{left:x+'%',width:5+i%4*3,height:5+i%4*3} as CSSProperties}/>)}
  {[0,1].map(i=><svg key={i} className={'current-school current-school-'+i} viewBox="0 0 180 90" fill="currentColor">{[0,1,2].map(n=><g key={n} transform={`translate(${15+n*44} ${20+n%2*30}) scale(${.55+n*.08})`}><path d="M0 0Q23-16 48 0Q23 16 0 0L-12 10V-10Z"/></g>)}</svg>)}
 </div>;
}
