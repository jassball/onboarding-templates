import { marked } from 'marked';

export async function renderMarkdownToHTML(markdown: string): Promise<string> {
  // Fix markdown tables: remove blank lines between table header separator and body rows
  // This handles cases where Handlebars loops create blank lines
  // Pattern: separator row (with dashes/colons) followed by blank lines, then a row starting with |
  const fixedMarkdown = markdown.replace(
    /(\|\s*[-:]+\s*\|)\s*\n\s*\n+(\|\s)/gm,
    '$1\n$2'
  );
  
  return marked(fixedMarkdown, {
    gfm: true,
    breaks: false,
  });
}

