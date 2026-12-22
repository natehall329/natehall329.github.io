// A small, strict BibTeX reader. Anything it does not understand stops the
// build with a message naming the entry, so mistakes never reach the live site.

const ACCENTS = { "'": '\u0301', '`': '\u0300', '^': '\u0302', '"': '\u0308', '~': '\u0303', '=': '\u0304', '.': '\u0307', c: '\u0327', v: '\u030C', u: '\u0306', H: '\u030B', r: '\u030A', k: '\u0328' };
const SYMBOLS = { ss: 'ß', o: 'ø', O: 'Ø', l: 'ł', L: 'Ł', ae: 'æ', AE: 'Æ', oe: 'œ', OE: 'Œ', aa: 'å', AA: 'Å', i: 'ı', textendash: '–', textemdash: '—', alpha: 'α', beta: 'β', gamma: 'γ', delta: 'δ' };

export const TYPES = {
  article: { group: 'article', venue: 'journal' },
  incollection: { group: 'chapter', venue: 'booktitle' },
  inbook: { group: 'chapter', venue: 'booktitle' },
  unpublished: { group: 'preprint', venue: 'journal' },
  misc: { group: 'preprint', venue: 'journal' },
};

// Fields the website uses but that do not belong in a citation.
const SITE_FIELDS = ['selected', 'pmcid', 'preprint', 'pdf', 'code', 'data'];
const URL_FIELDS = ['url', 'preprint', 'pdf', 'code', 'data'];

export function latexToText(input) {
  let s = input.replace(/\s+/g, ' ').trim();
  s = s.replace(/\\(?:emph|textit|textbf|textsc|textrm)\s*(?=\{)/g, '');
  // Accents: \'e  \'{e}  {\'e}  \c{c}  \v{s}
  s = s.replace(/\\(['`^"~=.])\s*\{?\\?([A-Za-z])\}?/g, (_, a, ch) => (ch + ACCENTS[a]).normalize('NFC'));
  s = s.replace(/\\([cvuHrk])(?:\s*\{([A-Za-z])\}|\s+([A-Za-z]))/g, (_, a, x, y) => ((x ?? y) + ACCENTS[a]).normalize('NFC'));
  s = s.replace(/\\([A-Za-z]+)(?:\{\}|\s+|(?![A-Za-z]))/g, (m, name) => {
    if (name in SYMBOLS) return SYMBOLS[name];
    throw new Error(`uses LaTeX command "\\${name}", which the site cannot display. Type the character itself instead`);
  });
  s = s.replace(/\\([&%$#_{}])/g, (_, ch) => (ch === '{' ? '\uE000' : ch === '}' ? '\uE001' : ch));
  s = s.replace(/---/g, '—').replace(/--/g, '–').replace(/~/g, ' ');
  return s.replace(/[{}]/g, '').replace(/\uE000/g, '{').replace(/\uE001/g, '}').trim();
}

export function parseName(raw) {
  if (/^\{.*\}$/.test(raw.trim())) return { given: '', family: latexToText(raw), suffix: '' };
  const parts = raw.split(',').map((p) => latexToText(p));
  let given = '', family = '', suffix = '';
  if (parts.length === 1) {
    const words = parts[0].split(' ');
    family = words.pop();
    given = words.join(' ');
  } else if (parts.length === 2) [family, given] = parts;
  else [family, suffix, given] = parts;
  // "Parr III, Daniel F." and "Daniel F. Parr III"
  const m = /^(.*\S)\s+(Jr\.?|Sr\.?|I{2,3}|IV)$/.exec(family);
  if (m) [, family, suffix] = m;
  else if (/^(Jr\.?|Sr\.?|I{2,3}|IV)$/.test(family) && parts.length === 1) {
    suffix = family;
    const words = given.split(' ');
    family = words.pop();
    given = words.join(' ');
  }
  return { given, family, suffix };
}

export const fullName = (n) => [n.given, n.family, n.suffix].filter(Boolean).join(' ');

function readEntries(src) {
  const entries = [];
  const lineAt = (i) => src.slice(0, i).split('\n').length;
  // Blank out comment lines, keeping positions the same.
  const text = src.replace(/^[ \t]*%.*$/gm, (l) => ' '.repeat(l.length));
  let i = 0;
  while (true) {
    const between = /[^@]*/y;
    between.lastIndex = i;
    const gap = between.exec(text)[0];
    if (gap.trim()) throw new Error(`publications.bib line ${lineAt(i + gap.search(/\S/))}: unexpected text "${gap.trim().slice(0, 40)}". The entry just above it may have an extra closing brace.`);
    i += gap.length;
    if (i >= text.length) break;
    const head = /@\s*([A-Za-z]+)\s*\{\s*([^\s,{}]*)\s*,/y;
    head.lastIndex = i;
    const h = head.exec(text);
    if (!h) throw new Error(`publications.bib line ${lineAt(i)}: could not read the start of this entry. It should look like @article{hall2027example,`);
    const [, type, key] = h;
    const fail = (msg) => {
      throw new Error(`publications.bib, entry "${key || '(no key)'}" (line ${lineAt(i)}): ${msg}.`);
    };
    if (!key) fail('has no citation key after the opening brace');
    const fields = {};
    let p = head.lastIndex;
    while (true) {
      while (/[\s,]/.test(text[p] ?? '')) p++;
      if (p >= text.length) fail('is never closed. Check for a missing } or quotation mark');
      if (text[p] === '}') { p++; break; }
      const nameRe = /([A-Za-z][\w-]*)\s*=\s*/y;
      nameRe.lastIndex = p;
      const n = nameRe.exec(text);
      if (!n) fail(`has a problem near "${text.slice(p, p + 30).trim().split('\n')[0]}". Check for a missing comma, brace or = sign`);
      const name = n[1].toLowerCase();
      p = nameRe.lastIndex;
      const start = p;
      let value;
      if (text[p] === '{' || text[p] === '"') {
        const quote = text[p] === '"';
        let depth = quote ? 0 : 1;
        for (p++; ; p++) {
          if (p >= text.length || /^\n@/.test(text.slice(p, p + 2))) fail(`field "${name}" is never closed. Check for a missing } or quotation mark`);
          const ch = text[p];
          if (ch === '\\') { p++; continue; }
          if (ch === '{') depth++;
          else if (ch === '}') { depth--; if (!quote && depth === 0) break; if (depth < 0) fail(`field "${name}" has unbalanced braces`); }
          else if (quote && ch === '"' && depth === 0) break;
        }
        value = text.slice(start + 1, p);
        p++;
      } else {
        const bare = /[A-Za-z0-9]+/y;
        bare.lastIndex = p;
        const b = bare.exec(text);
        if (!b) fail(`field "${name}" has no value`);
        value = b[0];
        p = bare.lastIndex;
      }
      const after = /\s*(\S)/y;
      after.lastIndex = p;
      const next = after.exec(text)?.[1];
      if (next && next !== ',' && next !== '}') fail(`is missing a comma after field "${name}"`);
      if (name in fields) fail(`lists "${name}" twice`);
      fields[name] = value;
    }
    entries.push({ type: type.toLowerCase(), key, fields, fail });
    i = p;
  }
  return entries;
}

export function parseBibliography(src) {
  const seen = new Set();
  return readEntries(src).map(({ type, key, fields, fail }) => {
    if (seen.has(key)) fail('has the same key as another entry');
    seen.add(key);
    if (!/^[\w:.+-]+$/.test(key)) fail('key may only contain letters, numbers, and - _ : . +');
    const kind = TYPES[type];
    if (!kind) fail(`type "@${type}" is not supported. Use ${Object.keys(TYPES).map((t) => '@' + t).join(', ')}`);
    for (const f of ['title', 'author', 'year', kind.venue]) if (!fields[f]?.trim()) fail(`is missing "${f}"`);
    if (!/^\d{4}$/.test(fields.year.trim())) fail(`year "${fields.year}" should be four digits`);
    if (fields.doi && !/^10\.\d{4,9}\/\S+$/.test(fields.doi.trim())) fail(`doi "${fields.doi}" should start with 10. and not include https://doi.org/`);
    if (fields.pmcid && !/^PMC\d+$/.test(fields.pmcid)) fail(`pmcid "${fields.pmcid}" should look like PMC1234567`);
    if (fields.selected && !/^(true|false)$/.test(fields.selected)) fail('selected should be {true} or {false}');
    for (const f of URL_FIELDS) if (fields[f] && !/^(https?:\/\/|\/)\S+$/.test(fields[f])) fail(`${f} should be a full link starting with https:// (or / for a file in public/)`);

    const text = (f) => {
      if (!fields[f]) return '';
      try { return latexToText(fields[f]); } catch (e) { return fail(`${f} ${e.message}`); }
    };
    const names = (f) => {
      if (!fields[f]) return [];
      try { return fields[f].trim().split(/\s+and\s+/).map(parseName); } catch (e) { return fail(`${f} ${e.message}`); }
    };
    const width = Math.max(...Object.keys(fields).filter((f) => !SITE_FIELDS.includes(f)).map((f) => f.length));
    const bibtex = `@${type}{${key},\n` + Object.entries(fields)
      .filter(([f]) => !SITE_FIELDS.includes(f))
      .map(([f, v]) => `  ${f.padEnd(width)} = {${v.replace(/\s+/g, ' ').trim()}}`)
      .join(',\n') + '\n}\n';

    return {
      key, type, group: kind.group, bibtex,
      title: text('title'), venue: text(kind.venue), year: Number(fields.year),
      authors: names('author'), editors: names('editor'),
      volume: text('volume'), number: text('number'), pages: text('pages'), publisher: text('publisher'),
      doi: fields.doi?.trim(), url: fields.url, pmcid: fields.pmcid,
      preprint: fields.preprint, pdf: fields.pdf, code: fields.code, data: fields.data,
      selected: fields.selected === 'true',
    };
  });
}
