import { getCollection } from 'astro:content';
// Checked first so that an empty folder does not print a warning for every page.
const hasFiles = Object.keys(import.meta.glob('../../content/writing/*.md')).length > 0;
export const getPosts = async () =>
  hasFiles ? (await getCollection('writing', (p) => !p.data.draft)).sort((a, b) => +b.data.date - +a.data.date) : [];
