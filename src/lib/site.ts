// Loads everything in content/ and checks it, so pages can just use it.
import * as yaml from 'js-yaml';
import bib from '../../content/publications.bib?raw';
import profileRaw from '../../content/profile.yaml?raw';
import talksRaw from '../../content/talks.yaml?raw';
import { parseBibliography } from './bibtex.mjs';

export const profile: any = yaml.load(profileRaw);
export const talks: any[] = yaml.load(talksRaw) as any[];

for (const t of talks) {
  for (const f of ['title', 'date', 'event', 'type'])
    if (!t[f]) throw new Error(`talks.yaml: "${t.title ?? 'untitled talk'}" is missing "${f}".`);
  if (!/^\d{4}-\d{2}$/.test(t.date)) throw new Error(`talks.yaml: "${t.title}" needs a date like "2026-04" (in quotes).`);
  if (!['talk', 'conference'].includes(t.type)) throw new Error(`talks.yaml: "${t.title}" type should be talk or conference.`);
}
talks.sort((a, b) => b.date.localeCompare(a.date));

// Newest year first. Within a year, the order in the .bib file is kept.
export const publications = parseBibliography(bib).sort((a, b) => b.year - a.year);

export function findPublication(key: string, where: string) {
  const p = publications.find((p) => p.key === key);
  if (!p) throw new Error(`${where}: no entry called "${key}" in publications.bib.`);
  return p;
}
export type Publication = (typeof publications)[number];
export const isMe = (n: { given: string; family: string }) =>
  n.family === profile.citation.family && n.given.startsWith(profile.citation.given);
export const link = (p: Publication) => (p.doi ? `https://doi.org/${p.doi}` : p.url);
// A ready-to-send email asking for a copy of a paper.
export function requestLink(p: Publication) {
  const first = p.authors[0];
  const who = p.authors.length > 2 ? `${first.family} et al.` : p.authors.map((a) => a.family).join(' & ');
  const body = [
    `Hi ${profile.name.split(' ')[0]},`, '',
    'Could you please send me a copy of this paper?', '',
    `${p.title}`, `${who} (${p.year}), ${p.venue}`, ...(link(p) ? [link(p)] : []), '',
    'Thank you,', '',
  ].join('\r\n');
  return `mailto:${profile.email}?subject=${encodeURIComponent(`Paper request: ${who} (${p.year}), ${p.venue}`)}&body=${encodeURIComponent(body)}`;
}
export const month = (d: string) =>
  new Date(`${d}-15T12:00:00Z`).toLocaleDateString('en-US', { month: 'long', year: 'numeric', timeZone: 'UTC' });
