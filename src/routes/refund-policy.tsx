import { createFileRoute, Link } from '@tanstack/react-router';
import { PolicyPage } from '@/components/policy-page';
import { pageHead } from '@/lib/marketplace';

export const Route = createFileRoute('/refund-policy')({
  staticData: { sitemap: false },
  head: () => { const head = pageHead('Refund Policy', 'How to request refunds and cancel paid Indian Landlord digital services.'); return { ...head, meta: [...head.meta, { name: 'robots', content: 'noindex' }] }; },
  component: RefundPolicy,
});

function RefundPolicy() {
  return <PolicyPage title="Refund Policy" intro="Clear help for paid digital-service purchases and subscription cancellations.">
    <section><h2>Refunds for digital services</h2><p>Refund requests for the AI Agent subscription and featured listing boosts are handled by our Merchant of Record, Paddle, under <a href="https://www.paddle.com/legal/refund-policy" target="_blank" rel="noopener noreferrer">Paddle’s Refund Policy</a>, including its applicable request periods and your statutory consumer rights. We adopt that policy rather than set a separate money-back guarantee.</p><p>This policy does not cover property purchase prices, rents, deposits or other payments made directly to advertisers. Indian Landlord’s checkout is for digital services only.</p></section>
    <section><h2>How to request a refund</h2><p>Visit <a href="https://paddle.net" target="_blank" rel="noopener noreferrer">paddle.net</a> and use your purchase details to request help or a refund. Alternatively, email <a href="mailto:support@indianlandlord.com">support@indianlandlord.com</a> with your order reference, purchase date and the email used at checkout so we can help locate your purchase. Never send a full card number, password or payment security code.</p><p>Paddle processes refund decisions and returns. The timing of funds reaching your payment method depends on the payment provider. This policy does not limit rights available under applicable consumer law.</p></section>
    <section><h2>Cancelling a subscription</h2><p>Use the subscription controls on the <Link to="/ai-agent">AI Agent page</Link> to request cancellation. Cancellation prevents future renewals and keeps access until the end of the paid monthly period; it is not itself a refund request. For a refund, follow the process above.</p><p>A featured listing boost is a one-time purchase lasting 30 days, with no automatic renewal.</p></section>
    <section><h2>Test purchases</h2><p>Test checkout uses no real money, so test transactions do not require a monetary refund. Real purchases are available only after live payments are approved.</p></section>
  </PolicyPage>;
}