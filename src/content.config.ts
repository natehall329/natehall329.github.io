import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

const research = defineCollection({
  loader: glob({ pattern: '*.md', base: './content/research' }),
  schema: z.object({
    title: z.string(),
    summary: z.string(),
    figure: z.enum(['learning', 'expressions', 'diffusion', 'amygdala']).optional(),
    caption: z.string().optional(),
    papers: z.array(z.string()).default([]),
  }),
});
const about = defineCollection({ loader: glob({ pattern: 'about.md', base: './content' }) });
const writing = defineCollection({
  loader: glob({ pattern: '*.md', base: './content/writing' }),
  schema: z.object({ title: z.string(), date: z.coerce.date(), summary: z.string(), draft: z.boolean().default(false) }),
});
export const collections = { research, about, writing };
