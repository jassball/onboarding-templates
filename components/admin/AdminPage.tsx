'use client';

import { useState } from 'react';
import BankList from './BankList';
import BankEditForm from './BankEditForm';
import PreviewPanel from './PreviewPanel';

export default function AdminPage() {
  const [selectedBankId, setSelectedBankId] = useState<string | null>(null);
  const [refreshKey, setRefreshKey] = useState(0);
  const [previewVariant, setPreviewVariant] = useState<string | null>(null);

  const handleSave = () => {
    setRefreshKey((prev) => prev + 1);
  };

  const handleSelectBank = (bankId: string) => {
    setSelectedBankId(bankId);
    setPreviewVariant(null);
  };

  return (
    <div className="min-h-screen bg-slate-100">
      <div className="flex min-h-screen flex-col">
        <div className="border-b border-gray-200 bg-white shadow-sm">
          <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-3">
            <div className="text-xs uppercase tracking-[0.3em] text-slate-500">Mock topbar</div>
            <div className="text-sm font-semibold text-slate-700">App shell placeholder</div>
            <div className="flex items-center gap-2 text-xs text-slate-500">
              <span className="h-2 w-2 rounded-full bg-emerald-400" />
              Live mock
            </div>
          </div>
        </div>

        <div className="flex flex-1 overflow-hidden">
          <aside className="w-60 flex-shrink-0 border-r border-gray-200 bg-white">
            <div className="px-4 py-5 text-xs uppercase tracking-[0.3em] text-gray-500">Mock sidebar</div>
            <div className="space-y-2 px-4 text-sm text-gray-600">
              <div className="rounded bg-slate-50 px-3 py-2 text-gray-400">Dashboard</div>
              <div className="rounded bg-slate-50 px-3 py-2 text-gray-400">Instructions</div>
              <div className="rounded bg-slate-50 px-3 py-2 text-gray-400">Settings</div>
            </div>
          </aside>

          <main className="flex flex-1 flex-col overflow-hidden">
            <div className="border-b border-gray-200 bg-white px-6 py-5">
              <h1 className="text-2xl font-bold text-gray-800">Bank Onboarding Instructions - Admin</h1>
            </div>

            <div className="flex flex-1 overflow-hidden">
              <BankList
                onSelectBank={handleSelectBank}
                selectedBankId={selectedBankId}
              />

              <div className="flex flex-1 overflow-hidden bg-white">
                <div className="flex-1 overflow-hidden">
                  <BankEditForm
                    bankId={selectedBankId}
                    onSave={handleSave}
                    onVariantChange={setPreviewVariant}
                  />
                </div>
                <div className="w-1/3 min-w-[320px] overflow-hidden bg-white flex flex-col">
                  <PreviewPanel
                    bankId={selectedBankId}
                    key={`${refreshKey}-${previewVariant ?? 'template'}`}
                    variant={previewVariant}
                  />
                </div>
              </div>
            </div>
          </main>
        </div>
      </div>
    </div>
  );
}






