import { getPaddleEnvironment } from '@/lib/paddle';
export function PaymentTestModeBanner(){return getPaddleEnvironment()==='sandbox'?<p className="review-notice" role="note">Test payments only in preview — no real money is charged. <a href="https://docs.lovable.dev/features/payments#test-and-live-environments" target="_blank" rel="noopener noreferrer">About test payments</a></p>:null;}
