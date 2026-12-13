// A small TypeScript highlighter for the site's code: comments, strings and
// keywords. It runs on the server at build time; the browser gets HTML.

const KEYWORDS = new Set([
  'async',
  'await',
  'const',
  'export',
  'from',
  'function',
  'if',
  'import',
  'let',
  'return',
  'type',
  'true',
  'false',
  'null',
  'new',
]);

const TOKEN =
  /(\/\/[^\n]*)|('(?:[^'\\\n]|\\.)*'|"(?:[^"\\\n]|\\.)*"|`(?:[^`\\]|\\.)*`)|\b([a-z]+)\b|(<\/?[A-Z][A-Za-z.]*)/g;

function escapeHtml(text: string) {
  return text
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;');
}

/** The code as HTML, with spans for comments (c), strings (s) and keywords (k). */
export function highlight(code: string) {
  let html = '';
  let last = 0;
  for (const match of code.matchAll(TOKEN)) {
    const [text, comment, string, word, tag] = match;
    const index = match.index;
    html += escapeHtml(code.slice(last, index));
    last = index + text.length;
    if (comment) html += `<span class="c">${escapeHtml(comment)}</span>`;
    else if (string) html += `<span class="s">${escapeHtml(string)}</span>`;
    else if (tag) html += `<span class="k">${escapeHtml(tag)}</span>`;
    else if (word && KEYWORDS.has(word))
      html += `<span class="k">${word}</span>`;
    else html += escapeHtml(text);
  }
  return html + escapeHtml(code.slice(last));
}
