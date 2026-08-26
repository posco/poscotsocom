import fs from 'node:fs';
import path from 'node:path';
import { parseBibtex, cleanText, parseAuthors, type Person } from './bibtex';
import { site } from '../data/site';
import bibSource from '../content/publications.bib?raw';

export type PubKind = 'journal' | 'conference' | 'chapter' | 'report' | 'thesis' | 'patent' | 'preprint' | 'other';

export interface PubLink {
  label: string;
  href: string;
}

export interface Publication {
  key: string;
  kind: PubKind;
  kindLabel: string;
  title: string;
  authors: Person[];
  venue: string;
  year: number;
  month?: string;
  volume?: string;
  number?: string;
  pages?: string;
  abstract?: string;
  award?: string;
  selected: boolean;
  links: PubLink[];
  bibtex: string;
}

const KIND_LABEL: Record<PubKind, string> = {
  journal: 'Journal article',
  conference: 'Conference paper',
  chapter: 'Book chapter',
  report: 'Technical report',
  thesis: 'Thesis',
  patent: 'Patent',
  preprint: 'Preprint',
  other: 'Other',
};

/** Local PDFs live in public/papers/ (resolved from the project root at build time). */
const PAPERS_DIR = path.resolve(process.cwd(), 'public/papers');

function kindOf(type: string, f: Record<string, string>): PubKind {
  switch (type) {
    case 'article':
      return 'journal';
    case 'inproceedings':
    case 'conference':
    case 'proceedings':
      return 'conference';
    case 'incollection':
    case 'inbook':
    case 'book':
      return 'chapter';
    case 'techreport':
      return 'report';
    case 'phdthesis':
    case 'mastersthesis':
      return 'thesis';
    case 'patent':
      return 'patent';
    case 'misc':
    case 'unpublished':
      return f.eprint || /arxiv|preprint/i.test(f.howpublished ?? '') ? 'preprint' : 'other';
    default:
      return 'other';
  }
}

function truthy(v: string | undefined): boolean {
  return !!v && /^(true|yes|1)$/i.test(v.trim());
}

function doiUrl(doi: string | undefined): string | undefined {
  if (!doi) return undefined;
  const d = doi.trim();
  if (/^https?:\/\//i.test(d)) return d;
  return `https://doi.org/${d.replace(/^doi:\s*/i, '')}`;
}

/**
 * Local PDF: `pdf = {file.pdf}`, or simply a file named `<bibkey>.pdf`, in public/papers/.
 * A link is produced only if the file actually exists (so a missing PDF never 404s).
 * Old `url = {http://www.poscotso.com/wp-content/uploads/.../file.pdf}` entries are
 * treated the same way, using the file name.
 */
const OLD_UPLOADS = /poscotso\.(com|info)\/wp-content/i;
function localPdf(key: string, f: Record<string, string>): string | undefined {
  const candidates = [f.pdf, `${key}.pdf`, f.url && OLD_UPLOADS.test(f.url) ? f.url : undefined];
  for (const name of candidates) {
    if (!name) continue;
    const base = path.basename(name.trim());
    if (fs.existsSync(path.join(PAPERS_DIR, base))) return `/papers/${base}`;
  }
  return undefined;
}

/** Strips leaked publisher copyright prefixes such as "© 2018 IEEE. " from abstracts. */
function cleanAbstract(s: string | undefined): string | undefined {
  if (!s) return undefined;
  return (
    cleanText(s)
      .replace(
        /^©\s*(?:\d{4}(?:[-–]\d{4})?)?\s*(?:[^.]{0,40}?\b(?:IEEE|ACM|Elsevier|Springer|Wiley|Inc|Ltd|B\.V)\b[^.]{0,30}\.\s*)?/u,
        '',
      )
      .trim() || undefined
  );
}

function venueOf(f: Record<string, string>, kind: PubKind): string {
  const first = (s?: string) => cleanText(s).split(';')[0].trim();
  if (kind === 'journal') return cleanText(f.journal);
  if (kind === 'conference') return first(f.booktitle) || first(f.conference) || '';
  if (kind === 'chapter') return cleanText(f.booktitle) || cleanText(f.publisher);
  if (kind === 'report') return cleanText(f.institution) || cleanText(f.publisher) || 'Technical report';
  if (kind === 'thesis') return cleanText(f.school);
  if (kind === 'patent') return `Patent ${cleanText(f.number)}`;
  if (kind === 'preprint') return cleanText(f.howpublished) || 'Preprint';
  return cleanText(f.howpublished) || cleanText(f.publisher) || cleanText(f.journal) || cleanText(f.booktitle);
}

let cache: Publication[] | undefined;

/** All publications, newest first. Parsed once per build. */
export function getPublications(): Publication[] {
  if (cache) return cache;
  const raw = parseBibtex(bibSource);

  const pubs: Publication[] = raw.map((e) => {
    const f = e.fields;
    const kind = kindOf(e.type, f);
    const year = parseInt(f.year ?? '', 10) || 0;

    const links: PubLink[] = [];
    const pdf = localPdf(e.key, f);
    if (pdf) links.push({ label: 'PDF', href: pdf });
    const doi = doiUrl(f.doi);
    if (doi) links.push({ label: 'DOI', href: doi });
    const url = f.url?.trim();
    if (url && url !== doi && !/doi\.org/i.test(url) && !OLD_UPLOADS.test(url)) {
      links.push({ label: 'Link', href: url });
    }
    if (!links.length) {
      const q = encodeURIComponent(`"${cleanText(f.title)}"`);
      links.push({ label: 'Scholar', href: `https://scholar.google.com/scholar?q=${q}` });
    }
    if (f.code) links.push({ label: 'Code', href: f.code.trim() });
    if (f.slides) links.push({ label: 'Slides', href: f.slides.trim() });
    if (f.video) links.push({ label: 'Video', href: f.video.trim() });

    return {
      key: e.key,
      kind,
      kindLabel: KIND_LABEL[kind],
      title: cleanText(f.title),
      authors: parseAuthors(f.author),
      venue: venueOf(f, kind),
      year,
      month: f.month ? cleanText(f.month) : undefined,
      volume: f.volume ? cleanText(f.volume) : undefined,
      number: f.number ? cleanText(f.number) : undefined,
      pages: f.pages ? cleanText(f.pages).replace(/-+/g, '–') : undefined,
      abstract: cleanAbstract(f.abstract),
      award: f.award ? cleanText(f.award) : undefined,
      selected: truthy(f.selected),
      links,
      bibtex: e.raw,
    };
  });

  pubs.sort((a, b) => b.year - a.year || a.title.localeCompare(b.title));
  cache = pubs;
  return pubs;
}

export function getSelectedPublications(): Publication[] {
  return getPublications().filter((p) => p.selected);
}

/** Groups publications by year (descending). */
export function groupByYear(pubs: Publication[]): { year: number; items: Publication[] }[] {
  const map = new Map<number, Publication[]>();
  for (const p of pubs) (map.get(p.year) ?? map.set(p.year, []).get(p.year)!).push(p);
  return [...map.entries()].sort((a, b) => b[0] - a[0]).map(([year, items]) => ({ year, items }));
}

/** Is this author the site owner? Used to highlight the name in author lists. */
export function isSelf(p: Person): boolean {
  const fam = p.family.toLowerCase();
  return site.author.familyNames.some((n) => n.toLowerCase() === fam);
}

/** "Chen, C" → "C. Chen"; "Fung Po Tso" stays "Fung Po Tso". */
export function formatPerson(p: Person): string {
  const given = p.given
    .split(/[\s.-]+/)
    .filter(Boolean)
    .map((g) => (g.length <= 3 && g === g.toUpperCase() ? g.split('').map((c) => `${c}.`).join(' ') : g))
    .join(' ');
  return `${given} ${p.family}`.trim();
}
