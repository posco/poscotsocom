import { getCollection, type CollectionEntry } from 'astro:content';

export type Project = CollectionEntry<'projects'>;

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export function fmtMonth(ym?: string): string {
  if (!ym) return '';
  const [y, m] = ym.split('-').map(Number);
  return `${MONTHS[m - 1]} ${y}`;
}

export function period(p: Project): string {
  const { start, end } = p.data;
  if (!start && !end) return '';
  if (start && !end) return `${fmtMonth(start)} – present`;
  return `${fmtMonth(start)} – ${fmtMonth(end)}`;
}

export function statusOf(p: Project, now = new Date()): 'active' | 'completed' | 'upcoming' {
  if (p.data.status) return p.data.status;
  const ym = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
  if (p.data.start && p.data.start > ym) return 'upcoming';
  if (p.data.end && p.data.end < ym) return 'completed';
  return 'active';
}

/** All projects, newest start date first. */
export async function getProjects(): Promise<Project[]> {
  const all = await getCollection('projects');
  return all.sort(
    (a, b) => (b.data.start ?? '').localeCompare(a.data.start ?? '') || a.data.order - b.data.order,
  );
}
