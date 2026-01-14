'use client';

import { useEffect, useState } from 'react';
import MarkdownRenderer from '../MarkdownRenderer';

interface PreviewPanelProps {
  bankId: string | null;
  variant?: string | null;
}

interface PreviewResponse {
  bankId: string;
  bankName: string;
  renderedMarkdown: string;
  availableVariants: Array<{ code: string; name: string }>;
  defaultVariant: string | null;
  selectedVariant: string | null;
}

export default function PreviewPanel({ bankId, variant }: PreviewPanelProps) {
  const [preview, setPreview] = useState<PreviewResponse | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!bankId) {
      setPreview(null);
      return;
    }

    const query = variant ? `?variant=${encodeURIComponent(variant)}` : '';
    const url = `/api/instructions/${bankId}/preview${query}`;

    async function fetchPreview() {
      setLoading(true);
      try {
        const response = await fetch(url);

        if (!response.ok) {
          throw new Error('Failed to fetch preview');
        }

        const data = await response.json();
        setPreview(data);
      } catch (error) {
        console.error('Error fetching preview:', error);
      } finally {
        setLoading(false);
      }
    }

    fetchPreview();
  }, [bankId, variant]);

  if (!bankId) {
    return (
      <div className="p-6 text-gray-500">
        Select a bank to see preview
      </div>
    );
  }

  if (loading) {
    return (
      <div className="p-6">
        <div>Loading preview...</div>
      </div>
    );
  }

  if (!preview) {
    return (
      <div className="p-6 text-red-600">
        Error loading preview
      </div>
    );
  }

  const variantLabel = variant ? variant.toUpperCase() : 'Template';

  return (
    <div className="p-6 border-l border-gray-200 flex h-full flex-col">
      <div className="mb-4 flex items-center justify-between gap-4">
        <h2 className="text-xl font-semibold text-gray-800">Preview</h2>
        <div className="flex flex-col items-end gap-1 text-right">
          <p className="text-[10px] uppercase tracking-[0.4em] text-slate-500">
            Variant
          </p>
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-600">
            {variantLabel}
          </p>
        </div>
      </div>
      <div className="flex-1 overflow-y-auto">
        <div className="bg-white border border-gray-200 rounded-lg p-6">
          <MarkdownRenderer
            markdown={preview.renderedMarkdown}
            className="prose prose-lg max-w-none"
          />
        </div>
      </div>
    </div>
  );
}






