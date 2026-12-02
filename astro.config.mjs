import { defineConfig, sessionDrivers } from 'astro/config';
import starlight from '@astrojs/starlight';
import tailwindcss from '@tailwindcss/vite';
import node from '@astrojs/node';
const googleAnalyticsMeasurementID = 'G-XFEEFZ85LQ';
import starlightLlmsTxt from 'starlight-llms-txt';
import { sidebar } from './src/sidebar.mjs';
import { fileURLToPath } from 'node:url';

// starlight-llms-txt has no option to leave out one of its routes, so its /llms-full.txt entrypoint is swapped for
// ours (src/llms/llms-full.txt.ts: pages in sidebar order with a Source url each, for the Alixea MCP server)
const llmsFullOverride = () => ({
  name: 'alixea-llms-full-override',
  enforce: 'pre',
  resolveId(source) {
    if (/starlight-llms-txt[\\/]llms-full\.txt\.ts$/.test(source)) {
      return fileURLToPath(new URL('./src/llms/llms-full.txt.ts', import.meta.url));
    }
  },
});

// https://astro.build/config
export default defineConfig({
  site: 'https://docs.alixea.dev',
  // Alixea sets PORT to the port of the component's host in alixea.yaml
  server: { port: Number(process.env.PORT) || 4321 },
  // The adapter would keep sessions in node_modules, which is read-only in staging and production
  session: { driver: sessionDrivers.fsLite({ base: '/tmp/astro-sessions' }) },
  // Astro sees http behind the proxy, so form posts fail its origin check until it trusts the proxy's headers for this host
  security: {
    allowedDomains: process.env.APP_ENDPOINT ? [{ hostname: new URL(process.env.APP_ENDPOINT).hostname, protocol: 'https' }] : [],
  },
  trailingSlash: 'never',
  markdown: {},
  adapter: node({
    mode: 'standalone',
  }),
  vite: {
    plugins: [tailwindcss(), llmsFullOverride()],
  },
  integrations: [
    starlight({
      title: 'Alixea Docs',
      logo: {
        light: './src/assets/logo-text.svg',
        dark: './src/assets/logo-white-text.svg',
        replacesTitle: true,
      },
      social: [{ icon: 'github', label: 'GitHub', href: 'https://github.com/diploi/docs' }],
      components: {
        SiteTitle: './src/components/SiteTitle.astro',
        PageTitle: './src/components/PageTitle.astro',
      },
      routeMiddleware: './src/routeData.ts',
      tableOfContents: { minHeadingLevel: 2, maxHeadingLevel: 5 },
      markdown: {
        // Apply Starlight's Markdown plugins (asides, heading links) to MDX partials imported from outside src/content/docs
        processedDirs: ['src/components'],
      },
      head: [
        {
          tag: 'script',
          attrs: {
            defer: true,
            src: 'https://umami.console.diploi.com/script.js',
            'data-website-id': '0845061e-d7dd-43ea-afa4-3cdf948fe08b',
          },
        },
        {
          tag: 'script',
          attrs: {
            src: `https://www.googletagmanager.com/gtag/js?id=${googleAnalyticsMeasurementID}`,
            async: true,
          },
        },
        {
          tag: 'script',
          content: `
            window.dataLayer = window.dataLayer || [];
            function gtag() {
              dataLayer.push(arguments);
            }
            gtag('js', new Date());
            gtag('config', '${googleAnalyticsMeasurementID}');
          `,
        },
      ],
      sidebar,
      customCss: ['./src/styles/tailwind.css', './src/styles/custom.css'],
      plugins: [
        starlightLlmsTxt({
          // Starlight's heading anchor links ("Section titled …") are navigation, not content
          customSelectors: { all: ['.sl-anchor-link'] },
          customSets: [
            {
              label: 'Platform',
              description: 'Running an Alixea environment: deployments, Odoo, backups, domains, mail, storage and accounts',
              paths: ['platform/**'],
            },
            {
              label: 'Development',
              description: 'Changing an Alixea environment: the development environment, AI, Git, components, alixea.yaml and the alixea command',
              paths: ['development/**'],
            },
          ],
        }),
      ],
    }),
  ],
});
