'use client';

import { useEffect, useState } from 'react';
import MarkdownRenderer from './MarkdownRenderer';

interface ConfirmationPageProps {
  bankId: string;
}

interface InstructionsResponse {
  bankId: string;
  bankName: string;
  renderedMarkdown: string;
}

export default function ConfirmationPage({ bankId }: ConfirmationPageProps) {
  const [instructions, setInstructions] = useState<InstructionsResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function fetchInstructions() {
      try {
        const response = await fetch(`/api/instructions/${bankId}`);
        
        if (!response.ok) {
          throw new Error('Failed to fetch instructions');
        }

        const data = await response.json();
        setInstructions(data);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'An error occurred');
      } finally {
        setLoading(false);
      }
    }

    fetchInstructions();
  }, [bankId]);

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div>Loading instructions...</div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-red-600">Error: {error}</div>
      </div>
    );
  }

  if (!instructions) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div>No instructions found</div>
      </div>
    );
  }

  return (
    <div className="max-w-3xl mx-auto p-6">
      <MarkdownRenderer 
        markdown={instructions.renderedMarkdown}
        className="prose prose-lg max-w-none"
      />
    </div>
  );
}









