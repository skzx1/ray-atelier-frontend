import type {CSSProperties} from 'react';
const bubbles=[8,17,26,34,44,53,62,71,81,90,96,39];
export default function OceanAtmosphere(){return <div className="ocean-atmosphere" aria-hidden="true"><span className="water-light"/>{bubbles.map((x,i)=><i key={x} className="water-bubble" style={{'--bubble-x':x+'%','--bubble-size':(5+i%4*4)+'px','--bubble-duration':(13+i%5*3)+'s','--bubble-delay':(-i*2.3)+'s'} as CSSProperties}/>)}</div>;}
