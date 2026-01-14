'use client';

import { useEffect, useState } from 'react';
import { marked } from 'marked';

interface MarkdownRendererProps {
  markdown: string;
  className?: string;
}

export default function MarkdownRenderer({ markdown, className = '' }: MarkdownRendererProps) {
  const [html, setHtml] = useState<string>('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function render() {
      try {
        // Fix markdown tables: remove blank lines between table header separator and body rows
        // This handles cases where Handlebars loops create blank lines
        // Pattern: separator row (with dashes/colons) followed by blank lines, then a row starting with |
        let fixedMarkdown = markdown.replace(
          /(\|\s*[-:]+\s*\|)\s*\n\s*\n+(\|\s)/gm,
          '$1\n$2'
        );
        
        // Also ensure there are no blank lines within table rows
        fixedMarkdown = fixedMarkdown.replace(
          /(\|\s[^|]+\|)\s*\n\s*\n+(\|\s)/gm,
          '$1\n$2'
        );
        
        const rendered = await marked(fixedMarkdown, {
          gfm: true,
          breaks: false,
          headerIds: false,
          mangle: false,
        });
        
        // Debug: log if table is detected
        if (rendered.includes('<table')) {
          console.log('Table detected in rendered HTML');
        }
        
        setHtml(rendered);
      } catch (error) {
        console.error('Error rendering markdown:', error);
        setHtml('<p>Error rendering content</p>');
      } finally {
        setLoading(false);
      }
    }

    render();
  }, [markdown]);

  if (loading) {
    return <div className={className}>Loading...</div>;
  }

  return (
    <div
      className={className}
      dangerouslySetInnerHTML={{ __html: html }}
    />
  );
}

