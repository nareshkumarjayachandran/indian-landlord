import { describe, it, expect } from 'vitest';
import {
  AGENT_HISTORY_LIMIT,
  agentInstructions,
  catalogueText,
  trimHistory,
  validateAgentMessage,
  type AgentListing,
} from '@/lib/agent-rules';

const rent: AgentListing = {
  id: 'a1',
  name: 'The Urban Retreat',
  city: 'Mumbai',
  locality: 'Powai',
  type: 'Apartment',
  purpose: 'Rent',
  price: 65000,
  beds: 2,
  area: 1150,
  ready: true,
  sample: true,
};
const buy: AgentListing = {
  id: 'b2',
  name: 'Greenwood Estate',
  city: 'Hyderabad',
  locality: 'Gachibowli',
  type: 'Villa',
  purpose: 'Buy',
  price: 22500000,
  beds: 4,
  area: 2900,
  ready: false,
  sample: false,
};

describe('AI property agent rules', () => {
  it('keeps only the most recent turns of the single conversation', () => {
    const history = Array.from({ length: 30 }, (_, i) => ({ n: i }));
    expect(trimHistory(history)).toHaveLength(AGENT_HISTORY_LIMIT);
    expect(trimHistory(history)[0]).toEqual({ n: 30 - AGENT_HISTORY_LIMIT });
    expect(trimHistory(history).at(-1)).toEqual({ n: 29 });
  });

  it('keeps a short conversation untouched', () => {
    expect(trimHistory([{ n: 1 }, { n: 2 }])).toEqual([{ n: 1 }, { n: 2 }]);
  });

  it('rejects empty and oversized questions before saving them', () => {
    expect(() => validateAgentMessage('   ')).toThrow();
    expect(() => validateAgentMessage('a')).toThrow();
    expect(() => validateAgentMessage('x'.repeat(1201))).toThrow();
    expect(validateAgentMessage('  A 2 BHK in Powai under 70000  ')).toBe('A 2 BHK in Powai under 70000');
  });

  it('shows rent prices per month and buying prices without a monthly label', () => {
    expect(catalogueText([rent])).toContain('INR 65000 per month');
    expect(catalogueText([buy])).toContain('INR 22500000 |');
    expect(catalogueText([buy])).not.toContain('per month');
  });

  it('labels sample and owner-supplied sources so the agent cannot present them as verified', () => {
    expect(catalogueText([rent])).toContain('sample listing');
    expect(catalogueText([buy])).toContain('owner-supplied, unverified');
  });

  it('gives the agent the real ids so links point at properties that exist', () => {
    const instructions = agentInstructions([rent, buy]);
    expect(instructions).toContain('a1 | The Urban Retreat');
    expect(instructions).toContain('b2 | Greenwood Estate');
    expect(instructions).toContain('/property/<id>');
    expect(instructions).toContain('Never invent a property');
  });

  it('bounds the catalogue handed to the model', () => {
    const many = Array.from({ length: 60 }, (_, i) => ({ ...rent, id: `id-${i}` }));
    expect(catalogueText(many).split('\n')).toHaveLength(32);
  });

  it('tells the agent there is nothing to recommend when the catalogue is empty', () => {
    expect(agentInstructions([])).toContain('No properties are published right now.');
  });
});
