import { Link } from '@tanstack/react-router';
import type { ReactNode } from 'react';
import { ShieldCheck } from 'lucide-react';
import { sellerConfirmed } from '@/lib/seller';

export function PolicyPage({ title, intro, children }: { title: string; intro: string; children: ReactNode }) {
  return <main className="content-section policy-page">
    <Link to="/" className="text-link">← Back to Indian Landlord</Link>
    <header className="policy-heading"><ShieldCheck size={32} aria-hidden="true"/><span className="eyebrow">INDIAN LANDLORD · POLICIES</span><h1>{title}</h1><p>{intro}</p></header>
    {!sellerConfirmed && <aside className="policy-draft" role="note"><strong>Draft — awaiting seller details and review</strong><p>The owner’s legal business name (or full name if selling individually) has not yet been confirmed. These pages are not final and do not complete payment verification.</p></aside>}
    <nav className="policy-nav" aria-label="Policy pages"><Link to="/terms">Terms & Conditions</Link><Link to="/refund-policy">Refund Policy</Link><Link to="/privacy">Privacy Notice</Link></nav>
    <article className="policy-content">{children}</article>
    <section className="policy-contact"><h2>Questions or requests?</h2><p>Contact <a href="mailto:support@indianlandlord.com">support@indianlandlord.com</a>. For payment or refund assistance, you can also visit <a href="https://paddle.net" target="_blank" rel="noopener noreferrer">paddle.net</a>.</p></section>
  </main>;
}