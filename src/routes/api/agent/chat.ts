import { createFileRoute } from '@tanstack/react-router';
import { z } from 'zod';
import { properties } from '@/lib/properties';
import type { AgentListing } from '@/lib/agent-rules';

export const Route = createFileRoute('/api/agent/chat')({
  staticData: { sitemap: false },
  server: {
    handlers: {
      POST: async ({ request }) => {
        const { authenticateAgentRequest } = await import('@/lib/agent-auth.server');
        const auth = await authenticateAgentRequest(request);
        if (!auth) return new Response('Sign in to use the property agent.', { status: 401 });

        const parsed = z.object({ message: z.string().trim().min(2).max(1200) }).safeParse(await request.json().catch(() => null));
        if (!parsed.success) return new Response('Ask the agent something a little longer.', { status: 400 });

        const { data: rows } = await auth.supabase
          .from('property_listings')
          .select('id,name,city,locality,property_type,purpose,price,beds,area,ready')
          .eq('status', 'published')
          .order('created_at', { ascending: false })
          .limit(32);

        const live: AgentListing[] = (rows ?? []).map((row) => ({
          id: row.id,
          name: row.name,
          city: row.city,
          locality: row.locality,
          type: row.property_type,
          purpose: row.purpose,
          price: Number(row.price),
          beds: row.beds,
          area: row.area,
          ready: row.ready,
          sample: false,
        }));
        const samples: AgentListing[] = properties.map((p) => ({
          id: p.id,
          name: p.name,
          city: p.city,
          locality: p.locality,
          type: p.type,
          purpose: p.purpose,
          price: p.price,
          beds: p.beds,
          area: p.area,
          ready: p.ready,
          sample: true,
        }));

        const encoder = new TextEncoder();
        const body = new ReadableStream<Uint8Array>({
          async start(controller) {
            const send = (payload: unknown) => controller.enqueue(encoder.encode(`data: ${JSON.stringify(payload)}\n\n`));
            try {
              const { runAgentTurn } = await import('@/lib/agent.server');
              const result = await runAgentTurn({
                supabase: auth.supabase,
                userId: auth.userId,
                message: parsed.data.message,
                listings: [...live, ...samples],
                onDelta: (text) => send({ type: 'delta', text }),
              });
              send({ type: 'done', saved: result.saved });
            } catch (error) {
              console.error('Agent request failed', error);
              send({ type: 'error', message: 'The agent could not answer right now. Please try again.' });
            } finally {
              controller.close();
            }
          },
        });

        return new Response(body, {
          headers: {
            'Content-Type': 'text/event-stream',
            'Cache-Control': 'no-store',
            Connection: 'keep-alive',
          },
        });
      },
    },
  },
});
