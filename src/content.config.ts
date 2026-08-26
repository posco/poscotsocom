import { defineCollection, z } from 'astro:content';
import { glob } from 'astro/loaders';

/**
 * Projects: one Markdown file per project in src/content/projects/.
 * The file name becomes the URL (my-project.md → /projects/my-project/).
 */
const projects = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/projects' }),
  schema: z.object({
    title: z.string(),
    /** Short acronym or name shown as the card heading, e.g. "VISION". */
    short: z.string().optional(),
    /** One or two sentences shown on the project list. */
    summary: z.string(),
    funder: z.string().optional(),
    /** Grant reference, e.g. "EP/P004024/1". */
    reference: z.string().optional(),
    amount: z.string().optional(),
    /** Your role, e.g. "PI" or "Co-I". */
    role: z.string().optional(),
    /** YYYY-MM */
    start: z.string().regex(/^\d{4}-\d{2}$/).optional(),
    /** YYYY-MM. Omit for ongoing projects with no fixed end date. */
    end: z.string().regex(/^\d{4}-\d{2}$/).optional(),
    /** Overrides the automatic active/completed status. */
    status: z.enum(['active', 'completed', 'upcoming']).optional(),
    /** Project website. */
    link: z.string().url().optional(),
    /** Image under public/, e.g. "/projects/vision.png". */
    image: z.string().optional(),
    /** Set to true to show on the home page. */
    featured: z.boolean().default(false),
    /** Lower numbers appear first among projects with the same start date. */
    order: z.number().default(0),
  }),
});

export const collections = { projects };
