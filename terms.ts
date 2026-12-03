export function asTerm(value: string): string | null {
  const word = value.normalize('NFKC')
    .replace(/[‘’]/g, "'")
    .replace(/[‐‑–]/g, '-')
    .trim()
    .replace(/^[^A-Za-z]+|[^A-Za-z0-9]+$/g, '')
    .replace(/[\t ]+/g, ' ');
  if (word.length > 70 || word.split(' ').length > 7) return null;
  return /^[A-Za-z][A-Za-z0-9'-]*(?: [A-Za-z][A-Za-z0-9'-]*)*$/.test(word) ? word : null;
}

export function eudicUrl(word: string): string {
  const encoded = encodeURIComponent(word).replace(/[!'()*]/g, char =>
    '%' + char.charCodeAt(0).toString(16).toUpperCase());
  return 'eudic://dict/' + encoded;
}
