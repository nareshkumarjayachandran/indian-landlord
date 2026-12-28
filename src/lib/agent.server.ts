import { GatewayError, streamResponse } from '@lovable.dev/ai-gateway';
import type { SupabaseClient } from '@supabase/supabase-js';
import { AGENT_HISTORY_LIMIT, agentInstructions, trimHistory, type AgentListing } from './agent-rules';

const AGENT_MODEL = 'openai/gpt-6.1-sol';

type HistoryRow = { role: 'user' | 'assistant'; content: string };

export type AgentTurnResult = { reply: string; saved: boolean };

/**
 * One turn of the seeker's single account-saved conversation: load the recent
 * turns, save the question, stream the model's reply, then save the reply once.
 */
export async function runAgentTurn({
  supabase,
  userId,
  message,
  listings,
  onDelta,
}: {
  supabase: SupabaseClient;
  userId: string;
  message: string;
  listings: AgentListing[];
  onDelta: (text: string) => void;
}): Promise<AgentTurnResult> {
  const { data: rows, error: historyError } = await supabase
    .from('agent_messages')
    .select('role, content')
    .eq('user_id', userId)
    .order('created_at', { ascending: false })
    .limit(AGENT_HISTORY_LIMIT);
  if (historyError) throw new Error('Your conversation could not be loaded. Please try again.');

  const history = trimHistory((rows ?? []) as HistoryRow[]).reverse();

  const { error: questionError } = await supabase
    .from('agent_messages')
    .insert({ user_id: userId, role: 'user', content: message });
  if (questionError) throw new Error('Your question could not be saved. Please try again.');

  const input = [
    ...history.map((row) => ({ role: row.role, content: row.content })),
    { role: 'user' as const, content: message },
  ];

  let reply = '';
  try {
    const stream = await streamResponse({
      model: AGENT_MODEL,
      instructions: agentInstructions(listings),
      input,
    });
    for await (const event of stream) {
      if (event.type === 'response.output_text.delta') {
        reply += event.delta;
        onDelta(event.delta);
      }
    }
  } catch (error) {
    if (error instanceof GatewayError) {
      console.error('Agent generation failed', { code: error.code, outcome: error.outcome, ids: error.ids });
      // A filtered result is discarded, never retried or rephrased automatically.
      if (error.remote?.code === 'content_filter') return { reply: '', saved: false };
    } else {
      console.error('Agent generation failed', error);
    }
    throw error;
  }

  if (!reply.trim()) return { reply: '', saved: false };

  const { error: replyError } = await supabase
    .from('agent_messages')
    .insert({ user_id: userId, role: 'assistant', content: reply });
  if (replyError) {
    console.error('Agent reply could not be saved', replyError.message);
    return { reply, saved: false };
  }
  return { reply, saved: true };
}
