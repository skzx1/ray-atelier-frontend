import type {Metadata} from 'next';
import AccountForm from '@/components/account-form';
export const metadata:Metadata={title:'สมัครสมาชิก · Ray Atelier'};
export default function RegisterPage(){return <AccountForm register/>;}
