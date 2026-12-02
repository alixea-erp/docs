import { defineCollection } from 'astro:content';
import { docsSchema } from '@astrojs/starlight/schema';
import { docsElementSchema, docsWithElementsLoader, elementSchema, elementsLoader } from './elements/loaders';

export const collections = {
  // Starlight's docs, plus a generated page for every component and add-on (see src/elements)
  docs: defineCollection({ loader: docsWithElementsLoader(), schema: docsSchema({ extend: docsElementSchema }) }),
  // The components and add-ons listed by the Alixea console
  elements: defineCollection({ loader: elementsLoader(), schema: elementSchema }),
};
