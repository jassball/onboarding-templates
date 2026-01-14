'use client';

import { useState } from 'react';
import MarkdownRenderer from '@/components/MarkdownRenderer';

const defaultNotes =
  'Signer must have authorization over the bank accounts.\nUpdate query params as needed.';

export default function MockOnboardingForm() {
  const [form, setForm] = useState({
    bankName: 'DNB',
    bankId: 'dnb-mock',
    activationMethod: 'direct_link',
    activationUrl: 'https://www.dnb.no/bedrift/dagligbank/betaling/tjenestebutikken',
    activationLinkText: 'Innmelding bankintegrasjon',
    supportEmail: 'support@aritma.com',
    serviceTypes: {
      supportsInpayments: true,
      supportsPayments: true,
      supportsBoth: true,
      supportsBankReconciliation: false,
    },
    conditionalPaths: [] as Array<{ condition: string; url: string; linkText: string }>,
    requiredInfo: [] as string[],
    additionalNotes: defaultNotes.split('\n'),
  });

  const [markdown, setMarkdown] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit() {
    setLoading(true);
    setError(null);
    setMarkdown(null);
    try {
      const res = await fetch('/api/mock-render', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      });
      if (!res.ok) throw new Error('Render failed');
      const data = await res.json();
      setMarkdown(data.renderedMarkdown);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to render');
    } finally {
      setLoading(false);
    }
  }

  const updateServiceType = (key: keyof typeof form.serviceTypes, value: boolean) => {
    setForm((f) => ({
      ...f,
      serviceTypes: { ...f.serviceTypes, [key]: value },
    }));
  };

  const updateNoteLines = (value: string) => {
    setForm((f) => ({
      ...f,
      additionalNotes: value.split('\n').filter((l) => l.trim() !== ''),
    }));
  };

  return (
    <div className="p-6 space-y-6 max-w-5xl mx-auto">
      <h1 className="text-2xl font-semibold">Mock Onboarding Form</h1>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium mb-1">Bank Name</label>
            <input
              className="w-full border rounded px-3 py-2"
              value={form.bankName}
              onChange={(e) => setForm({ ...form, bankName: e.target.value })}
            />
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">Bank ID</label>
            <input
              className="w-full border rounded px-3 py-2"
              value={form.bankId}
              onChange={(e) => setForm({ ...form, bankId: e.target.value })}
            />
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">Activation Method</label>
            <select
              className="w-full border rounded px-3 py-2"
              value={form.activationMethod}
              onChange={(e) => setForm({ ...form, activationMethod: e.target.value })}
            >
              <option value="direct_link">direct_link</option>
              <option value="form">form</option>
              <option value="contact_advisor">contact_advisor</option>
              <option value="bankconnect">bankconnect</option>
              <option value="online_banking">online_banking</option>
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">Activation URL</label>
            <input
              className="w-full border rounded px-3 py-2"
              value={form.activationUrl}
              onChange={(e) => setForm({ ...form, activationUrl: e.target.value })}
            />
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">Activation Link Text</label>
            <input
              className="w-full border rounded px-3 py-2"
              value={form.activationLinkText ?? ''}
              onChange={(e) => setForm({ ...form, activationLinkText: e.target.value })}
            />
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">Support Email</label>
            <input
              className="w-full border rounded px-3 py-2"
              value={form.supportEmail ?? ''}
              onChange={(e) => setForm({ ...form, supportEmail: e.target.value })}
            />
          </div>
          <div className="space-y-2">
            <div className="text-sm font-medium">Service Types</div>
            {([
              ['supportsInpayments', 'Inpayments'],
              ['supportsPayments', 'Payments'],
              ['supportsBoth', 'Accounting-approved payments'],
              ['supportsBankReconciliation', 'Bank reconciliation'],
            ] as const).map(([key, label]) => (
              <label key={key} className="flex items-center space-x-2">
                <input
                  type="checkbox"
                  checked={form.serviceTypes[key]}
                  onChange={(e) => updateServiceType(key, e.target.checked)}
                />
                <span>{label}</span>
              </label>
            ))}
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">Additional Notes</label>
            <textarea
              className="w-full border rounded px-3 py-2"
              rows={4}
              value={form.additionalNotes.join('\n')}
              onChange={(e) => updateNoteLines(e.target.value)}
            />
          </div>
          <button
            className="px-4 py-2 bg-blue-600 text-white rounded disabled:bg-gray-400"
            onClick={submit}
            disabled={loading}
          >
            {loading ? 'Rendering…' : 'Render Preview'}
          </button>
          {error && <div className="text-red-600 text-sm">{error}</div>}
        </div>

        <div className="border rounded-lg p-4 bg-white">
          <h2 className="text-lg font-semibold mb-3">Preview</h2>
          {markdown ? (
            <MarkdownRenderer markdown={markdown} className="prose prose-lg max-w-none" />
          ) : (
            <div className="text-gray-500 text-sm">No preview yet</div>
          )}
        </div>
      </div>
    </div>
  );
}

