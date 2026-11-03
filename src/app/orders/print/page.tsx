import type {Metadata} from 'next';
import PrintableReport from '@/components/printable-report';
export const metadata:Metadata={title:'รายงานคำสั่งซื้อ · Ray Atelier'};
export default async function PrintOrdersPage({searchParams}:{searchParams:Promise<Record<string,string|string[]|undefined>>}){
 const values=await searchParams,query=new URLSearchParams();
 for(const name of ['scope','status','q'])if(typeof values[name]==='string')query.set(name,values[name]);
 return <PrintableReport mode="orders" query={query.toString()}/>;
}
