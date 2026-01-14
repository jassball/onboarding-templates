"use client";

import { FormEvent, useEffect, useMemo, useState } from "react";
import { BankData } from "@/lib/template-engine";
import { connectorOptions } from "./connectorOptions";

type NewBankDraft = {
  bankName: string;
  bankId: string;
  activationMethod: BankData["activationMethod"];
  serviceTypes: BankData["serviceTypes"];
  connector: string;
  country: string;
  bic: string;
};

const createEmptyDraft = (): NewBankDraft => ({
  bankName: "",
  bankId: "",
  activationMethod: "contact_advisor",
  serviceTypes: {
    supportsInpayments: false,
    supportsPayments: false,
    supportsBoth: false,
    supportsBankReconciliation: false,
  },
  connector: "",
  country: "",
  bic: "",
});

interface BankListProps {
  onSelectBank: (bankId: string) => void;
  selectedBankId: string | null;
  onBankAdded?: (bankId: string) => void;
}

const variantFlagMap: Record<string, string> = {
  en: "🇬🇧",
  no: "🇳🇴",
  se: "🇸🇪",
  da: "🇩🇰",
  fi: "🇫🇮",
  nl: "🇳🇱",
  de: "🇩🇪",
  fr: "🇫🇷",
  es: "🇪🇸",
  it: "🇮🇹",
};

export default function BankList({
  onSelectBank,
  selectedBankId,
  onBankAdded,
}: BankListProps) {
  const [banks, setBanks] = useState<Record<string, BankData>>({});
  const [loading, setLoading] = useState(true);
  const [isAdding, setIsAdding] = useState(false);
  const [creating, setCreating] = useState(false);
  const [createError, setCreateError] = useState<string | null>(null);
  const [createSuccess, setCreateSuccess] = useState<string | null>(null);
  const [newBankDraft, setNewBankDraft] =
    useState<NewBankDraft>(createEmptyDraft);
  const [sortOrder, setSortOrder] = useState<"asc" | "desc">("asc");
  const [searchTerm, setSearchTerm] = useState("");

  useEffect(() => {
    async function fetchBanks() {
      try {
        const response = await fetch("/api/instructions/banks");
        if (response.ok) {
          const data = await response.json();
          setBanks(data.banks || {});
        }
      } catch (error) {
        console.error("Error fetching banks:", error);
      } finally {
        setLoading(false);
      }
    }

    fetchBanks();
  }, []);

  const openCreateForm = () => {
    setIsAdding(true);
    setCreateError(null);
    setCreateSuccess(null);
  };

  const closeCreateForm = () => {
    setIsAdding(false);
    setCreateError(null);
    setCreateSuccess(null);
    setNewBankDraft(createEmptyDraft());
  };

  const bankIds = useMemo(() => {
    const normalizedSearch = searchTerm.trim().toLowerCase();
    return Object.entries(banks)
      .filter(([id, data]) => {
        if (!normalizedSearch) return true;
        const bankName = data.bankName?.toLowerCase() ?? "";
        const connector = data.connector?.toLowerCase() ?? "";
        return (
          bankName.includes(normalizedSearch) ||
          id.toLowerCase().includes(normalizedSearch) ||
          connector.includes(normalizedSearch)
        );
      })
      .sort(([a], [b]) => {
        const nameA = banks[a]?.bankName ?? a;
        const nameB = banks[b]?.bankName ?? b;
        if (nameA < nameB) return sortOrder === "asc" ? -1 : 1;
        if (nameA > nameB) return sortOrder === "asc" ? 1 : -1;
        return 0;
      })
      .map(([id]) => id);
  }, [banks, sortOrder, searchTerm]);

  if (loading) {
    return <div>Loading banks...</div>;
  }

  const toggleServiceType = (field: keyof BankData["serviceTypes"]) => {
    setNewBankDraft((prev) => ({
      ...prev,
      serviceTypes: {
        ...prev.serviceTypes,
        [field]: !prev.serviceTypes[field],
      },
    }));
  };

  const handleCreateBank = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (!newBankDraft.bankName.trim()) {
      setCreateError("Bank name is required");
      return;
    }

    setCreating(true);
    setCreateError(null);
    setCreateSuccess(null);

    try {
      const response = await fetch("/api/instructions/banks", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          bankName: newBankDraft.bankName,
          bankId: newBankDraft.bankId || undefined,
          activationMethod: newBankDraft.activationMethod,
          serviceTypes: newBankDraft.serviceTypes,
          connector: newBankDraft.connector || undefined,
          country: newBankDraft.country || undefined,
          bic: newBankDraft.bic || undefined,
          languageVariants: null,
          defaultVariant: null,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Failed to add bank");
      }

      setBanks((prev) => ({
        ...prev,
        [data.bankId]: data.bankData,
      }));
      setCreateSuccess("New bank created");
      setNewBankDraft(createEmptyDraft());
      onSelectBank(data.bankId);
      onBankAdded?.(data.bankId);
    } catch (error) {
      setCreateError(
        error instanceof Error ? error.message : "Failed to add bank"
      );
    } finally {
      setCreating(false);
    }
  };

  return (
    <>
      <div className="w-72 max-w-xs flex-shrink-0 border-r border-gray-200 bg-white p-4 flex flex-col">
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-semibold mb-2">Banks</h2>
            <div className="text-xs text-gray-500">
              Sort:
              <button
                type="button"
                onClick={() =>
                  setSortOrder((prev) => (prev === "asc" ? "desc" : "asc"))
                }
                className="ml-2 rounded border border-gray-300 px-2 py-1 text-[10px] uppercase tracking-wide"
              >
                {sortOrder === "asc" ? "A → Z" : "Z → A"}
              </button>
            </div>
          </div>
          <div>
            <label className="sr-only" htmlFor="bank-search">
              Search banks
            </label>
            <input
              id="bank-search"
              type="search"
              value={searchTerm}
              onChange={(event) => setSearchTerm(event.target.value)}
              placeholder="Search by name or ID"
              className="w-full rounded border border-gray-300 px-3 py-2 text-sm placeholder:text-gray-400"
            />
          </div>
        </div>
        <ul className="space-y-2 overflow-y-auto">
          {bankIds.map((bankId) => (
            <li key={bankId}>
              <button
                onClick={() => onSelectBank(bankId)}
                className={`w-full text-left px-4 py-2 rounded ${
                  selectedBankId === bankId
                    ? "bg-blue-500 text-white"
                    : "bg-gray-50 hover:bg-gray-100"
                }`}
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span>{banks[bankId].bankName}</span>
                    {banks[bankId].languageVariants &&
                      Object.keys(banks[bankId].languageVariants!).length >
                        0 && (
                        <span className="text-sm">
                          {Object.keys(banks[bankId].languageVariants!).map(
                            (code) => variantFlagMap[code] || "🌐"
                          )}
                        </span>
                      )}
                  </div>
                  {banks[bankId].connector && (
                    <span className="rounded-full bg-slate-200 px-2 py-0.5 text-xs font-semibold uppercase tracking-wider text-slate-600">
                      {banks[bankId].connector}
                    </span>
                  )}
                </div>
                <div className="text-xs text-slate-500">
                  {banks[bankId].country ?? "Country unknown"} ·{" "}
                  {banks[bankId].bic ?? "BIC unknown"}
                </div>
              </button>
            </li>
          ))}
        </ul>

        <div className="mt-6 border-t border-gray-200 pt-4">
          <div className="flex items-center justify-between">
            <p className="text-sm font-semibold text-gray-600">Add new bank</p>
            <button
              type="button"
              onClick={openCreateForm}
              className="text-sm font-semibold text-blue-600 hover:text-blue-800"
            >
              Open
            </button>
          </div>
        </div>
      </div>

      {isAdding && (
        <div className="fixed inset-0 z-10 flex items-center justify-center bg-black/40 px-4 py-6">
          <div className="w-full max-w-md rounded-2xl border border-gray-200 bg-white p-6 shadow-[0_24px_64px_rgba(15,23,42,0.25)]">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-semibold">Create new bank</h3>
              <button
                type="button"
                onClick={closeCreateForm}
                className="text-sm font-semibold text-gray-500 hover:text-gray-700"
              >
                Cancel
              </button>
            </div>
            <form
              onSubmit={handleCreateBank}
              className="mt-4 space-y-3 text-sm"
            >
              <div>
                <label className="block text-gray-700">Bank name</label>
                <input
                  value={newBankDraft.bankName}
                  onChange={(event) =>
                    setNewBankDraft((prev) => ({
                      ...prev,
                      bankName: event.target.value,
                    }))
                  }
                  className="mt-1 w-full rounded border border-gray-300 px-3 py-2 text-sm"
                />
              </div>

              <div>
                <label className="block text-gray-700">
                  Bank ID (optional)
                </label>
                <input
                  value={newBankDraft.bankId}
                  onChange={(event) =>
                    setNewBankDraft((prev) => ({
                      ...prev,
                      bankId: event.target.value,
                    }))
                  }
                  className="mt-1 w-full rounded border border-gray-300 px-3 py-2 text-sm"
                  placeholder="auto-generated if blank"
                />
              </div>

              <div>
                <label className="block text-gray-700">Activation method</label>
                <select
                  value={newBankDraft.activationMethod}
                  onChange={(event) =>
                    setNewBankDraft((prev) => ({
                      ...prev,
                      activationMethod: event.target
                        .value as BankData["activationMethod"],
                    }))
                  }
                  className="mt-1 w-full rounded border border-gray-300 px-3 py-2 text-sm"
                >
                  <option value="direct_link">Direct Link</option>
                  <option value="form">Form</option>
                  <option value="contact_advisor">Contact Advisor</option>
                  <option value="bankconnect">BankConnect</option>
                  <option value="online_banking">Online Banking</option>
                </select>
              </div>

              <div>
                <p className="text-gray-700">Service types</p>
                <div className="space-y-1">
                  <label className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      checked={newBankDraft.serviceTypes.supportsInpayments}
                      onChange={() => toggleServiceType("supportsInpayments")}
                      className="h-4 w-4"
                    />
                    Inpayments
                  </label>
                  <label className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      checked={newBankDraft.serviceTypes.supportsPayments}
                      onChange={() => toggleServiceType("supportsPayments")}
                      className="h-4 w-4"
                    />
                    Payments
                  </label>
                  <label className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      checked={newBankDraft.serviceTypes.supportsBoth}
                      onChange={() => toggleServiceType("supportsBoth")}
                      className="h-4 w-4"
                    />
                    Accounting-approved payments
                  </label>
                  <label className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      checked={
                        newBankDraft.serviceTypes.supportsBankReconciliation
                      }
                      onChange={() =>
                        toggleServiceType("supportsBankReconciliation")
                      }
                      className="h-4 w-4"
                    />
                    Bank reconciliation
                  </label>
                </div>
              </div>

              <div className="grid gap-3 md:grid-cols-3">
                <div>
                  <label className="block text-gray-700">Connector</label>
                  <select
                    value={newBankDraft.connector}
                    onChange={(event) =>
                      setNewBankDraft((prev) => ({
                        ...prev,
                        connector: event.target.value,
                      }))
                    }
                    className="mt-1 w-full rounded border border-gray-300 px-3 py-2 text-sm"
                  >
                    {connectorOptions.map((connector) => (
                      <option key={connector || "none"} value={connector}>
                        {connector ? connector : "Unassigned"}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-gray-700">Country</label>
                  <input
                    value={newBankDraft.country}
                    onChange={(event) =>
                      setNewBankDraft((prev) => ({
                        ...prev,
                        country: event.target.value,
                      }))
                    }
                    className="mt-1 w-full rounded border border-gray-300 px-3 py-2 text-sm"
                    placeholder="e.g., Norway"
                  />
                </div>

                <div>
                  <label className="block text-gray-700">BIC</label>
                  <input
                    value={newBankDraft.bic}
                    onChange={(event) =>
                      setNewBankDraft((prev) => ({
                        ...prev,
                        bic: event.target.value,
                      }))
                    }
                    className="mt-1 w-full rounded border border-gray-300 px-3 py-2 text-sm"
                    placeholder="E.g. DNBANOKKXXX"
                  />
                </div>
              </div>

              {createError && (
                <p className="text-xs text-red-600">{createError}</p>
              )}

              {createSuccess && (
                <p className="text-xs text-green-600">{createSuccess}</p>
              )}

              <div className="flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={closeCreateForm}
                  className="rounded border border-gray-300 px-3 py-2 text-xs font-semibold uppercase tracking-wide text-gray-600"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={creating}
                  className="rounded bg-blue-500 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-600 disabled:bg-blue-300"
                >
                  {creating ? "Creating…" : "Create bank"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
