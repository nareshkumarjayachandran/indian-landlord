import { createServerFn } from '@tanstack/react-start';
import { requireSupabaseAuth } from '@/integrations/supabase/auth-middleware';
import type { AgentMessage } from './agent-rules';

export const getAgentHistory = createServerFn({ method: 'GET' })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { setResponseHeader } = await import('@tanstack/react-start/server');
    setResponseHeader('Cache-Control', 'private, no-store');
    const { data, error } = await context.supabase
      .from('agent_messages')
      .select('id, role, content, created_at')
      .eq('user_id', context.userId)
      .order('created_at', { ascending: false })
      .limit(200);
    if (error) throw new Error('Your conversation could not be loaded. Please try again.');
    return { messages: ((data ?? []) as AgentMessage[]).reverse() };
  });

export const clearAgentHistory = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { error } = await context.supabase.from('agent_messages').delete().eq('user_id', context.userId);
    if (error) throw new Error('Your conversation could not be cleared. Please try again.');
    const { error: memoryError } = await context.supabase.from('guide_preferences').delete().eq('user_id', context.userId);
    if (memoryError) throw new Error('Your saved preferences could not be cleared. Please try again.');
    return { cleared: true };
  });
