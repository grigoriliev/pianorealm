// Unicode mode treats valid surrogate pairs as a single code point.
const invalidXmlCharacter = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\uD800-\uDFFF\uFFFE\uFFFF]/u;

export function validateXmlText(text: string): void {
  if (invalidXmlCharacter.test(text)) {
    throw new TypeError('SVG text contains an invalid XML character');
  }
}
