// The docs navigation, shared by astro.config.mjs (Starlight) and src/llms/llms-full.txt.ts (page order for LLMs)
export const sidebar = [
  {
    label: 'Introduction',
    link: '/',
  },
  {
    label: 'Platform',
    items: [
      'platform/how-alixea-works',
      'platform/deployments',
      'platform/odoo',
      'platform/backups',
      'platform/custom-domains',
      'platform/mail',
      'platform/storage',
      'platform/accounts',
      'platform/troubleshooting',
      'platform/faq',
    ],
  },
  {
    label: 'Development',
    items: [
      'development/environment',
      'development/ai-chat',
      'development/git-and-builds',
      'development/odoo-modules',
      'development/components',
      // Components and add-ons come from the Alixea console (see src/elements)
      {
        label: 'Components supported',
        collapsed: true,
        items: [{ autogenerate: { directory: 'development/components' } }],
      },
      'development/add-ons',
      {
        label: 'Add-ons supported',
        collapsed: true,
        items: [{ autogenerate: { directory: 'development/add-ons' } }],
      },
      'development/alixea-yaml',
      'development/cli',
      'development/ai-gateway',
      'development/glossary',
    ],
  },
  {
    label: 'LLMs',
    collapsed: true,
    items: [
      { label: 'llms.txt', link: '/llms.txt' },
      { label: 'llms-small.txt', link: '/llms-small.txt' },
      { label: 'llms-full.txt', link: '/llms-full.txt' },
    ],
  },
];
