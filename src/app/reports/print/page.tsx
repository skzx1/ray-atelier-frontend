import type {Metadata} from 'next';
import PrintableReport from '@/components/printable-report';

export const metadata:Metadata={title:'รายงานยอดเงินและสต็อก · Ray Atelier'};

export default function PrintReportPage(){return <PrintableReport/>;}
