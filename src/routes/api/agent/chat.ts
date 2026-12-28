import { createFileRoute } from '@tanstack/react-router';
import { z } from 'zod';

export const Route = createFileRoute('/api/agent/chat')({
  staticData: { sitemap: false },
  server: {
    handlers: {
      POST: async ({ request }) => {
        const { authenticateAgentRequest } = await import('@/lib/agent-auth.server');
        const auth = await authenticateAgentRequest(request);
        if (!auth) return new Response('Sign in to use the property guide.', { status: 401 });

        const parsed = z.object({ message: z.string().trim().min(2).max(1200) }).safeParse(await request.json().catch(() => null));
        if (!parsed.success) return new Response('Ask the guide something a little longer.', { status: 400 });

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
                onDelta: (text) => send({ type: 'delta', text }),
              });
              send({ type: 'done', saved: result.saved });
            } catch (error) {
              console.error('Agent request failed', error);
              send({ type: 'error', message: 'The guide could not answer right now. Please try again.' });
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
