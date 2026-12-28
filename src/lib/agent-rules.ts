// Pure, browser-safe rules for the AI property agent's single account-saved conversation.
export const AGENT_HISTORY_LIMIT = 20;
export const AGENT_MESSAGE_MIN = 2;
export const AGENT_MESSAGE_MAX = 1200;
export const AGENT_CATALOGUE_LIMIT = 32;

export type AgentRole = 'user' | 'assistant';
export type AgentMessage = { id: string; role: AgentRole; content: string; created_at: string };

/** Keep only the most recent turns so the conversation stays inside the model's context budget. */
export function trimHistory<T>(messages: T[], limit = AGENT_HISTORY_LIMIT): T[] {
  if (!Number.isFinite(limit) || limit < 1) return [];
  return messages.slice(Math.max(0, messages.length - limit));
}

/** Reject empty or oversized questions before anything is saved or sent to the model. */
export function validateAgentMessage(text: string): string {
  const trimmed = text.trim();
  if (trimmed.length < AGENT_MESSAGE_MIN) throw new Error('Ask the agent something a little longer.');
  if (trimmed.length > AGENT_MESSAGE_MAX) throw new Error('Please keep your question under 1200 characters.');
  return trimmed;
}

export type AgentListing = {
  id: string;
  name: string;
  city: string;
  locality: string;
  type: string;
  purpose: string;
  price: number;
  beds: number;
  area: number;
  ready: boolean;
  sample: boolean;
};

/** Render the authoritative catalogue rows the agent is allowed to talk about. */
export function catalogueText(listings: AgentListing[], limit = AGENT_CATALOGUE_LIMIT): string {
  return listings
    .slice(0, Math.max(0, limit))
    .map(
      (l) =>
        `${l.id} | ${l.name} | ${l.type} | ${l.purpose} | ${l.locality}, ${l.city} | INR ${l.price}${
          l.purpose === 'Rent' || l.purpose === 'Commercial' ? ' per month' : ''
        } | ${l.beds} bedrooms | ${l.area} sq.ft | ${l.ready ? 'ready to move' : 'not ready to move'} | ${
          l.sample ? 'sample listing' : 'owner-supplied, unverified'
        }`,
    )
    .join('\n');
}

/** Ground the agent in the real catalogue and forbid invented properties, prices or verification claims. */
export function agentInstructions(listings: AgentListing[]): string {
  const catalogue = catalogueText(listings);
  return [
    'You are the Indian Landlord property agent, helping seekers find a home, plot or workspace in India.',
    'Answer only from the catalogue below. Never invent a property, price, locality, commute time, amenity, availability or verification status that is not listed.',
    'Every row is formatted: id | name | type | purpose | locality, city | price | bedrooms | area | readiness | source.',
    'When you recommend a property, give its name, city, price and the link /property/<id> using the id from its row.',
    'Say plainly that owner-supplied listings are unverified and sample listings are illustrative, and that a seeker should inspect the property and check ownership documents before paying anything.',
    'If nothing in the catalogue fits, say so and suggest which search filter to change instead of stretching a near match.',
    'Be concise and warm. Use short markdown lists. Reply in the language the seeker writes in.',
    '',
    'CATALOGUE:',
    catalogue || 'No properties are published right now.',
  ].join('\n');
}
