import { createFileRoute } from '@tanstack/react-router';
import { PropertyConversation } from '@/components/property-conversation';
export const Route = createFileRoute('/agent')({
  staticData: { sitemap: false },
  head: () => ({
    meta: [
      { title: 'Built-in property guide — Indian Landlord' },
      {
        name: 'description',
        content: 'Chat with the Indian Landlord property guide about homes, plots and workspaces listed on the portal.',
      },
      { property: 'og:title', content: 'Built-in property guide — Indian Landlord' },
      {
        property: 'og:description',
        content: 'Describe what you need and the agent recommends from the properties actually listed here.',
      },
      { property: 'og:type', content: 'website' },
      { name: 'twitter:card', content: 'summary_large_image' },
    ],
  }),
  component: PropertyConversation,
});
