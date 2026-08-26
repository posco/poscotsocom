/**
 * Small, dependency-free BibTeX parser + normaliser.
 *
 * Handles the common shapes exported by Google Scholar, IEEE Xplore, ACM DL,
 * ScienceDirect, Zotero and Figshare:  `@type{key, field = {value}, field = "value", field = 123}`.
 * Repeated fields (e.g. several `keyword = {...}` lines) are collected.
 */

export interface RawEntry {
  type: string;
  key: string;
  fields: Record<string, string>;
  /** Repeated-field values (e.g. `keyword`) are gathered here. */
  multi: Record<string, string[]>;
  /** The original BibTeX text of the entry, for the "BibTeX" button. */
  raw: string;
}

export function parseBibtex(src: string): RawEntry[] {
  const entries: RawEntry[] = [];
  let i = 0;
  const n = src.length;

  while (i < n) {
    const at = src.indexOf('@', i);
    if (at < 0) break;
    // entry type
    let j = at + 1;
    while (j < n && /[A-Za-z]/.test(src[j])) j++;
    const type = src.slice(at + 1, j).toLowerCase();
    // skip whitespace to opening brace/paren
    while (j < n && /\s/.test(src[j])) j++;
    if (src[j] !== '{' && src[j] !== '(') {
      i = j;
      continue;
    }
    const open = src[j];
    const close = open === '{' ? '}' : ')';
    j++;
    if (type === 'comment' || type === 'preamble' || type === 'string') {
      // skip balanced block
      j = skipBalanced(src, j, open, close);
      i = j;
      continue;
    }
    // key
    const keyStart = j;
    while (j < n && src[j] !== ',' && src[j] !== close) j++;
    const key = src.slice(keyStart, j).trim();
    if (src[j] === ',') j++;

    const fields: Record<string, string> = {};
    const multi: Record<string, string[]> = {};

    // fields
    while (j < n) {
      while (j < n && /[\s,]/.test(src[j])) j++;
      if (j >= n || src[j] === close) {
        j++;
        break;
      }
      const nameStart = j;
      while (j < n && src[j] !== '=' && src[j] !== close) j++;
      if (src[j] !== '=') {
        j++;
        break;
      }
      const name = src.slice(nameStart, j).trim().toLowerCase();
      j++;
      while (j < n && /\s/.test(src[j])) j++;
      const [value, next] = readValue(src, j);
      j = next;
      if (name in fields) {
        (multi[name] ??= [fields[name]]).push(value);
      } else {
        fields[name] = value;
      }
    }
    entries.push({ type, key, fields, multi, raw: src.slice(at, j).trim() });
    i = j;
  }
  return entries;
}

function skipBalanced(src: string, j: number, open: string, close: string): number {
  let depth = 1;
  while (j < src.length && depth > 0) {
    if (src[j] === open) depth++;
    else if (src[j] === close) depth--;
    j++;
  }
  return j;
}

/** Reads a field value (brace-delimited, quoted, bare number/macro, with `#` concatenation). */
function readValue(src: string, j: number): [string, number] {
  const parts: string[] = [];
  const n = src.length;
  for (;;) {
    while (j < n && /\s/.test(src[j])) j++;
    if (src[j] === '{') {
      let depth = 1;
      let k = j + 1;
      while (k < n && depth > 0) {
        if (src[k] === '\\') k++;
        else if (src[k] === '{') depth++;
        else if (src[k] === '}') depth--;
        k++;
      }
      parts.push(src.slice(j + 1, k - 1));
      j = k;
    } else if (src[j] === '"') {
      let k = j + 1;
      let depth = 0;
      while (k < n) {
        if (src[k] === '\\') k += 2;
        else if (src[k] === '{') { depth++; k++; }
        else if (src[k] === '}') { depth--; k++; }
        else if (src[k] === '"' && depth === 0) break;
        else k++;
      }
      parts.push(src.slice(j + 1, k));
      j = k + 1;
    } else {
      let k = j;
      while (k < n && !/[,#}\s)]/.test(src[k])) k++;
      parts.push(src.slice(j, k));
      j = k;
    }
    while (j < n && /\s/.test(src[j])) j++;
    if (src[j] === '#') {
      j++;
      continue;
    }
    break;
  }
  return [parts.join('').replace(/\s+/g, ' ').trim(), j];
}

/* ------------------------------------------------------------------ */
/* Text clean-up                                                       */
/* ------------------------------------------------------------------ */

const ACCENTS: Record<string, string> = {
  "'": '́', '`': '̀', '^': '̂', '"': '̈', '~': '̃',
  '=': '̄', '.': '̇', 'u': '̆', 'v': '̌', 'c': '̧',
};

/** Turns LaTeX-flavoured BibTeX text into plain Unicode text. */
export function cleanText(s: string | undefined): string {
  if (!s) return '';
  let t = s;
  // strip XML/HTML tags that some publishers leak in (e.g. <jats:p>)
  t = t.replace(/<\/?[a-z][^>]*>/gi, '');
  // HTML entities, possibly double-encoded (&amp;amp;)
  for (let k = 0; k < 3; k++) t = t.replace(/&amp;/g, '&');
  t = t.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'");
  // accents: \'{e} \'e \"{o}
  t = t.replace(/\\([`'^"~=.uvc])\{?([A-Za-z])\}?/g, (_, acc, ch) =>
    (ch + ACCENTS[acc]).normalize('NFC'),
  );
  // common commands
  t = t
    .replace(/\\(textit|emph|textbf|textsc|mathrm|text)\{([^}]*)\}/g, '$2')
    .replace(/\\(ss)\b/g, 'ß')
    .replace(/\\(ae)\b/g, 'æ')
    .replace(/\\(oe)\b/g, 'œ')
    .replace(/\\(o)\b/g, 'ø')
    .replace(/\\(&|%|\$|#|_|\{|\})/g, '$1')
    .replace(/---/g, '—')
    .replace(/--/g, '–')
    .replace(/``|''/g, '"')
    .replace(/\$([^$]*)\$/g, '$1')
    .replace(/[{}]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
  return t;
}

export interface Person {
  given: string;
  family: string;
}

/** Splits a BibTeX author field into people. */
export function parseAuthors(field: string | undefined): Person[] {
  if (!field) return [];
  return splitTopLevel(field, ' and ')
    .map((raw) => raw.trim())
    .filter(Boolean)
    .map((raw) => {
      const name = cleanText(raw);
      if (name.includes(',')) {
        const [family, given = ''] = name.split(',').map((x) => x.trim());
        return { family, given };
      }
      const bits = name.split(' ');
      const family = bits.pop() ?? '';
      return { family, given: bits.join(' ') };
    });
}

/** Splits on a separator only when not inside braces. */
function splitTopLevel(s: string, sep: string): string[] {
  const out: string[] = [];
  let depth = 0;
  let cur = '';
  for (let i = 0; i < s.length; i++) {
    const ch = s[i];
    if (ch === '{') depth++;
    else if (ch === '}') depth--;
    if (depth === 0 && s.slice(i, i + sep.length).toLowerCase() === sep) {
      out.push(cur);
      cur = '';
      i += sep.length - 1;
    } else {
      cur += ch;
    }
  }
  out.push(cur);
  return out;
}
