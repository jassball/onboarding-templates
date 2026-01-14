"use client";

import { useEffect, useState } from "react";
import { BankData } from "@/lib/template-engine";
import { connectorOptions } from "./connectorOptions";

type LanguageVariant = NonNullable<BankData["languageVariants"]>[string];
type VariantOverrides = NonNullable<LanguageVariant["overrides"]>;

interface BankEditFormProps {
  bankId: string | null;
  onSave: () => void;
  onVariantChange?: (variant: string | null) => void;
}
export default function BankEditForm({
  bankId,
  onSave,
  onVariantChange,
}: BankEditFormProps) {
  const [formData, setFormData] = useState<BankData | null>(null);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saveMessage, setSaveMessage] = useState<string | null>(null);
  const [variantName, setVariantName] = useState("");
  const [variantError, setVariantError] = useState<string | null>(null);
  const [showVariantForm, setShowVariantForm] = useState(false);
  const [activeVariantCode, setActiveVariantCode] = useState("template");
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

  useEffect(() => {
    if (!bankId) {
      setFormData(null);
      return;
    }

    async function loadBankData() {
      setLoading(true);
      try {
        const response = await fetch(`/api/instructions/banks/${bankId}`);
        if (response.ok) {
          const bankData = (await response.json()) as BankData;
          const normalizedVariants: NonNullable<
            BankData["languageVariants"]
          > | null = bankData.languageVariants
            ? (Object.fromEntries(
                Object.entries(bankData.languageVariants).map<
                  [string, LanguageVariant]
                >(([code, data]) => [
                  code,
                  {
                    name: data.name ?? undefined,
                    markdown: data.markdown,
                    overrides: {
                      ...(data.overrides || {}),
                      additionalNotes:
                        data.overrides?.additionalNotes ?? undefined,
                    },
                  },
                ])
              ) as NonNullable<BankData["languageVariants"]>)
            : null;
          setFormData({
            ...bankData,
            languageVariants: normalizedVariants,
            defaultVariant: bankData.defaultVariant || null,
          });
        } else {
          console.error("Failed to load bank data");
        }
      } catch (error) {
        console.error("Error loading bank data:", error);
      } finally {
        setLoading(false);
      }
    }

    loadBankData();
  }, [bankId]);

  useEffect(() => {
    if (!formData) {
      setActiveVariantCode("template");
      return;
    }
    setActiveVariantCode(formData.defaultVariant || "template");
  }, [formData?.defaultVariant]);

  useEffect(() => {
    if (onVariantChange) {
      onVariantChange(
        activeVariantCode === "template" ? null : activeVariantCode
      );
    }
  }, [activeVariantCode, onVariantChange]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!bankId || !formData) return;

    setSaving(true);
    setSaveMessage(null);

    try {
      const payload = {
        ...formData,
        languageVariants:
          formData.languageVariants &&
          Object.keys(formData.languageVariants).length
            ? formData.languageVariants
            : null,
        defaultVariant: formData.defaultVariant || null,
      };

      const response = await fetch(`/api/instructions/banks/${bankId}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(payload),
      });

      if (!response.ok) {
        throw new Error("Failed to save bank data");
      }

      setSaveMessage("Bank data saved successfully!");
      onSave();
    } catch (error) {
      setSaveMessage("Error saving bank data");
      console.error("Error saving:", error);
    } finally {
      setSaving(false);
    }
  };

  const variantFieldNames: Array<keyof VariantOverrides> = [
    "activationUrl",
    "activationLinkText",
    "conditionalPaths",
    "additionalNotes",
  ];

  const isVariantActive = activeVariantCode !== "template";
  const activeVariantEntry =
    formData?.languageVariants?.[activeVariantCode ?? ""] || null;
  const activeOverrides = activeVariantEntry?.overrides ?? null;

  const updateField = (field: keyof BankData, value: any) => {
    if (!formData) return;
    if (
      isVariantActive &&
      variantFieldNames.includes(field as keyof VariantOverrides)
    ) {
      updateVariantOverrides({ [field as keyof VariantOverrides]: value });
      return;
    }
    setFormData({ ...formData, [field]: value });
  };

  const updateVariantOverrides = (changes: Partial<VariantOverrides>) => {
    if (!formData || !isVariantActive) return;
    const variants = formData.languageVariants || {};
    const target = variants[activeVariantCode] || {
      name: activeVariantCode,
      markdown: "",
      overrides: {},
    };
    const nextOverrides = {
      ...(target.overrides || {}),
    };
    const keys = Object.keys(changes) as Array<keyof VariantOverrides>;
    keys.forEach((key) => {
      const value = changes[key];
      if (value === undefined) {
        delete nextOverrides[key];
        return;
      }

      if (key === "activationUrl" || key === "activationLinkText") {
        nextOverrides[key] = value as string | null;
      } else if (key === "conditionalPaths") {
        nextOverrides[key] = value as VariantOverrides["conditionalPaths"];
      } else if (key === "additionalNotes") {
        nextOverrides[key] = value as string[];
      }
    });

    const nextVariants = {
      ...variants,
      [activeVariantCode]: {
        ...target,
        overrides: nextOverrides,
      },
    } as NonNullable<BankData["languageVariants"]>;

    setFormData({ ...formData, languageVariants: nextVariants });
  };

  const updateServiceType = (
    field: keyof BankData["serviceTypes"],
    value: boolean
  ) => {
    if (!formData) return;
    setFormData({
      ...formData,
      serviceTypes: {
        ...formData.serviceTypes,
        [field]: value,
      },
    });
  };

  const getVariantFieldValue = <K extends keyof VariantOverrides>(
    field: K,
    baseValue: VariantOverrides[K] | null | undefined
  ) => {
    if (isVariantActive && activeOverrides && field in activeOverrides) {
      return activeOverrides[field] as VariantOverrides[K] | null;
    }
    return baseValue;
  };

  const getConditionalPathsList = () => {
    const currentForm = formData;
    if (!currentForm) return [];
    const base = currentForm.conditionalPaths || [];
    if (isVariantActive && activeOverrides?.conditionalPaths !== undefined) {
      return activeOverrides.conditionalPaths ?? [];
    }
    return base;
  };

  const setConditionalPathsList = (
    paths: Array<{ condition: string; url: string; linkText: string }> | null
  ) => {
    const currentForm = formData;
    if (!currentForm) return;
    if (isVariantActive) {
      updateVariantOverrides({ conditionalPaths: paths });
    } else {
      setFormData({ ...currentForm, conditionalPaths: paths });
    }
  };

  const getAdditionalNotesList = () => {
    const currentForm = formData;
    if (!currentForm) return [];
    if (isVariantActive && activeOverrides?.additionalNotes !== undefined) {
      return activeOverrides.additionalNotes ?? [];
    }
    return currentForm.additionalNotes;
  };

  const setAdditionalNotesList = (notes: string[]) => {
    if (!formData) return;
    if (isVariantActive) {
      updateVariantOverrides({ additionalNotes: notes });
    } else {
      setFormData({ ...formData, additionalNotes: notes });
    }
  };

  const addConditionalPath = () => {
    const paths = getConditionalPathsList();
    const nextPaths = [...paths, { condition: "", url: "", linkText: "" }];
    setConditionalPathsList(nextPaths.length > 0 ? nextPaths : null);
  };

  const updateConditionalPath = (
    index: number,
    field: string,
    value: string
  ) => {
    const paths = getConditionalPathsList();
    if (!paths || index >= paths.length) return;
    const nextPaths = [...paths];
    nextPaths[index] = { ...nextPaths[index], [field]: value };
    setConditionalPathsList(nextPaths.length > 0 ? nextPaths : null);
  };

  const removeConditionalPath = (index: number) => {
    const paths = getConditionalPathsList();
    if (!paths || index >= paths.length) return;
    const nextPaths = paths.filter((_, i) => i !== index);
    setConditionalPathsList(nextPaths.length > 0 ? nextPaths : null);
  };

  const addRequiredInfo = () => {
    if (!formData) return;
    const newInfo = [...(formData.requiredInfo || []), ""];
    setFormData({ ...formData, requiredInfo: newInfo });
  };

  const updateRequiredInfo = (index: number, value: string) => {
    if (!formData || !formData.requiredInfo) return;
    const newInfo = [...formData.requiredInfo];
    newInfo[index] = value;
    setFormData({ ...formData, requiredInfo: newInfo });
  };

  const removeRequiredInfo = (index: number) => {
    if (!formData || !formData.requiredInfo) return;
    const newInfo = formData.requiredInfo.filter((_, i) => i !== index);
    setFormData({
      ...formData,
      requiredInfo: newInfo.length > 0 ? newInfo : null,
    });
  };

  const addAdditionalNote = () => {
    const notes = getAdditionalNotesList();
    setAdditionalNotesList([...notes, ""]);
  };

  const updateAdditionalNote = (index: number, value: string) => {
    const notes = getAdditionalNotesList();
    if (index >= notes.length) return;
    const nextNotes = [...notes];
    nextNotes[index] = value;
    setAdditionalNotesList(nextNotes);
  };

  const removeAdditionalNote = (index: number) => {
    const notes = getAdditionalNotesList();
    if (index >= notes.length) return;
    const nextNotes = notes.filter((_, i) => i !== index);
    setAdditionalNotesList(nextNotes);
  };

  const handleAddVariant = () => {
    if (!formData) return;
    const code = "no";

    setFormData((prev) => {
      if (!prev) return prev;
      const currentVariants = prev.languageVariants || {};
      const existing = currentVariants[code];
      const nextVariants = {
        ...currentVariants,
        [code]: {
          name: variantName.trim() || existing?.name || "Norwegian",
          markdown: "",
          overrides: existing?.overrides || {},
        },
      };

      return {
        ...prev,
        languageVariants: nextVariants,
        defaultVariant: code,
      };
    });

    setVariantName("");
    setVariantError(null);
    setActiveVariantCode(code);
    setShowVariantForm(false);
  };

  if (!bankId) {
    return <div className="p-6 text-gray-500">Select a bank to edit</div>;
  }

  if (loading) {
    return <div className="p-6">Loading bank data...</div>;
  }

  if (!formData) {
    return <div className="p-6 text-red-600">Bank not found</div>;
  }

  const conditionalPaths = getConditionalPathsList();
  const additionalNotes = getAdditionalNotesList();
  const hasNorVariant = Boolean(formData.languageVariants?.no);
  const variantOptions = [
    { code: "template", label: "Template (default)" },
    ...(hasNorVariant ? [{ code: "no", label: "Norwegian" }] : []),
  ];
  const currentLangSlug = activeVariantCode;
  const currentVariant = formData.languageVariants?.[currentLangSlug] ?? null;
  const currentFlag = variantFlagMap[currentLangSlug] ?? "🌐";
  const activationUrlValue =
    getVariantFieldValue("activationUrl", formData.activationUrl ?? null) ?? "";
  const activationLinkTextValue =
    getVariantFieldValue(
      "activationLinkText",
      formData.activationLinkText ?? null
    ) ?? "";

  return (
    <div className="p-6 flex-1 overflow-y-auto">
      <h2 className="text-xl font-semibold mb-4">
        Edit Bank: {formData.bankName}
      </h2>

      <div className="mb-5 flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <span className="text-2xl">{currentFlag}</span>
        <div>
          <p className="text-[10px] uppercase tracking-[0.4em] text-slate-500">
            Editing variant
          </p>
          <p className="text-lg font-semibold text-slate-800">
            {currentLangSlug === "template"
              ? "Template (default)"
              : currentLangSlug.toUpperCase()}
          </p>
          {currentVariant?.name && currentVariant.name !== currentLangSlug && (
            <p className="text-xs text-slate-500">“{currentVariant.name}”</p>
          )}
        </div>
        <div className="flex flex-col items-start gap-1 md:items-end">
          <label className="text-[10px] uppercase tracking-[0.4em] text-slate-500">
            Select language
          </label>
          <select
            value={currentLangSlug}
            onChange={(event) => setActiveVariantCode(event.target.value)}
            className="rounded border border-slate-300 bg-white px-2 py-1 text-sm text-slate-700"
          >
            {variantOptions.map((option) => (
              <option key={option.code} value={option.code}>
                {option.label}
              </option>
            ))}
          </select>
        </div>
        {formData?.defaultVariant === currentLangSlug &&
          currentLangSlug !== "template" && (
            <span className="rounded-full border border-slate-300 px-2 py-0.5 text-xs font-semibold uppercase tracking-wider text-slate-600">
              Default
            </span>
          )}
      </div>

      <div className="mb-4 space-y-3">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs uppercase tracking-[0.5em] text-slate-500">
            Norwegian variant
          </span>
          <button
            type="button"
            onClick={() => {
              const norVariant = formData.languageVariants?.no;
              setVariantName(norVariant?.name ?? "");
              setShowVariantForm((prev) => !prev);
            }}
            className="rounded border border-slate-300 px-3 py-1 text-xs font-semibold uppercase tracking-wide text-slate-600"
          >
            {showVariantForm
              ? "Hide variant editor"
              : hasNorVariant
              ? "Edit Norwegian variant"
              : "Add Norwegian variant"}
          </button>
          {hasNorVariant && (
            <button
              type="button"
              onClick={() => setActiveVariantCode("no")}
              className="rounded border border-slate-300 px-3 py-1 text-xs font-semibold uppercase tracking-wide text-slate-600"
            >
              Switch to Norwegian
            </button>
          )}
        </div>
        {showVariantForm && (
          <div className="rounded border border-slate-200 bg-slate-50 p-3">
            <p className="mb-3 text-xs text-slate-600">
              Create a Norwegian language variant. You'll be able to edit the
              activation fields and notes for this variant after creation.
            </p>
            {variantError && (
              <p className="mb-2 text-xs text-red-600">{variantError}</p>
            )}
            <input
              value={variantName}
              onChange={(event) => setVariantName(event.target.value)}
              placeholder="Display name (optional, defaults to 'Norwegian')"
              className="mb-3 w-full rounded border border-slate-300 px-3 py-2 text-sm"
            />
            <button
              type="button"
              onClick={handleAddVariant}
              className="w-full rounded bg-blue-500 px-3 py-2 text-sm font-semibold text-white hover:bg-blue-600"
            >
              Create Norwegian variant
            </button>
          </div>
        )}
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        <div className="grid gap-4 md:grid-cols-3">
          <div>
            <label className="block text-sm font-medium mb-2">Connector</label>
            <select
              value={formData.connector || ""}
              onChange={(event) =>
                updateField("connector", event.target.value || null)
              }
              className="w-full rounded border border-gray-300 px-3 py-2"
            >
              {connectorOptions.map((connector) => (
                <option key={connector || "none"} value={connector}>
                  {connector ? connector : "Unassigned"}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium mb-2">Country</label>
            <input
              type="text"
              value={formData.country || ""}
              onChange={(event) =>
                updateField("country", event.target.value || null)
              }
              className="w-full rounded border border-gray-300 px-3 py-2"
            />
          </div>
          <div>
            <label className="block text-sm font-medium mb-2">BIC</label>
            <input
              type="text"
              value={formData.bic || ""}
              onChange={(event) =>
                updateField("bic", event.target.value || null)
              }
              className="w-full rounded border border-gray-300 px-3 py-2"
            />
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium mb-2">Bank Name</label>
          <input
            type="text"
            value={formData.bankName}
            onChange={(e) => updateField("bankName", e.target.value)}
            className="w-full px-3 py-2 border border-gray-300 rounded-md"
            required
          />
        </div>

        <div>
          <label className="block text-sm font-medium mb-2">
            Service Types
          </label>
          <div className="space-y-2">
            <label className="flex items-center">
              <input
                type="checkbox"
                checked={formData.serviceTypes.supportsInpayments}
                onChange={(e) =>
                  updateServiceType("supportsInpayments", e.target.checked)
                }
                className="mr-2"
              />
              Inpayments
            </label>
            <label className="flex items-center">
              <input
                type="checkbox"
                checked={formData.serviceTypes.supportsPayments}
                onChange={(e) =>
                  updateServiceType("supportsPayments", e.target.checked)
                }
                className="mr-2"
              />
              Payments
            </label>
            <label className="flex items-center">
              <input
                type="checkbox"
                checked={formData.serviceTypes.supportsBoth}
                onChange={(e) =>
                  updateServiceType("supportsBoth", e.target.checked)
                }
                className="mr-2"
              />
              Accounting-approved payments
            </label>
            <label className="flex items-center">
              <input
                type="checkbox"
                checked={formData.serviceTypes.supportsBankReconciliation}
                onChange={(e) =>
                  updateServiceType(
                    "supportsBankReconciliation",
                    e.target.checked
                  )
                }
                className="mr-2"
              />
              Bank reconciliation
            </label>
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium mb-2">
            Activation Method
          </label>
          <select
            value={formData.activationMethod}
            onChange={(e) => updateField("activationMethod", e.target.value)}
            className="w-full px-3 py-2 border border-gray-300 rounded-md"
            required
          >
            <option value="direct_link">Direct Link</option>
            <option value="form">Form</option>
            <option value="contact_advisor">Contact Advisor</option>
            <option value="bankconnect">BankConnect</option>
            <option value="online_banking">Online Banking</option>
          </select>
        </div>

        {formData.activationMethod !== "bankconnect" && (
          <>
            <div>
              <label className="block text-sm font-medium mb-2">
                Activation URL
              </label>
              <input
                type="url"
                value={activationUrlValue}
                onChange={(e) =>
                  updateField("activationUrl", e.target.value || null)
                }
                className="w-full px-3 py-2 border border-gray-300 rounded-md"
              />
            </div>

            <div>
              <label className="block text-sm font-medium mb-2">
                Activation Link Text
              </label>
              <input
                type="text"
                value={activationLinkTextValue}
                onChange={(e) =>
                  updateField("activationLinkText", e.target.value || null)
                }
                className="w-full px-3 py-2 border border-gray-300 rounded-md"
              />
            </div>
          </>
        )}

        {formData.activationMethod === "form" && (
          <div>
            <label className="block text-sm font-medium mb-2">
              Conditional Paths
            </label>
            <button
              type="button"
              onClick={addConditionalPath}
              className="mb-2 px-4 py-2 bg-gray-200 rounded-md hover:bg-gray-300"
            >
              Add Conditional Path
            </button>
            {conditionalPaths.map((path, index) => (
              <div
                key={index}
                className="mb-4 p-4 border border-gray-200 rounded-md"
              >
                <div className="mb-2">
                  <label className="block text-sm font-medium mb-1">
                    Condition
                  </label>
                  <input
                    type="text"
                    value={path.condition}
                    onChange={(e) =>
                      updateConditionalPath(index, "condition", e.target.value)
                    }
                    className="w-full px-3 py-2 border border-gray-300 rounded-md"
                  />
                </div>
                <div className="mb-2">
                  <label className="block text-sm font-medium mb-1">URL</label>
                  <input
                    type="url"
                    value={path.url}
                    onChange={(e) =>
                      updateConditionalPath(index, "url", e.target.value)
                    }
                    className="w-full px-3 py-2 border border-gray-300 rounded-md"
                  />
                </div>
                <div className="mb-2">
                  <label className="block text-sm font-medium mb-1">
                    Link Text
                  </label>
                  <input
                    type="text"
                    value={path.linkText}
                    onChange={(e) =>
                      updateConditionalPath(index, "linkText", e.target.value)
                    }
                    className="w-full px-3 py-2 border border-gray-300 rounded-md"
                  />
                </div>
                <button
                  type="button"
                  onClick={() => removeConditionalPath(index)}
                  className="px-3 py-1 bg-red-500 text-white rounded-md hover:bg-red-600"
                >
                  Remove
                </button>
              </div>
            ))}
          </div>
        )}

        {formData.activationMethod === "bankconnect" && (
          <>
            <div>
              <label className="block text-sm font-medium mb-2">
                Support Email
              </label>
              <input
                type="email"
                value={formData.supportEmail || ""}
                onChange={(e) =>
                  updateField("supportEmail", e.target.value || null)
                }
                className="w-full px-3 py-2 border border-gray-300 rounded-md"
              />
            </div>

            <div>
              <label className="block text-sm font-medium mb-2">
                Required Information
              </label>
              <button
                type="button"
                onClick={addRequiredInfo}
                className="mb-2 px-4 py-2 bg-gray-200 rounded-md hover:bg-gray-300"
              >
                Add Required Info
              </button>
              {formData.requiredInfo?.map((info, index) => (
                <div key={index} className="mb-2 flex gap-2">
                  <input
                    type="text"
                    value={info}
                    onChange={(e) => updateRequiredInfo(index, e.target.value)}
                    className="flex-1 px-3 py-2 border border-gray-300 rounded-md"
                  />
                  <button
                    type="button"
                    onClick={() => removeRequiredInfo(index)}
                    className="px-3 py-1 bg-red-500 text-white rounded-md hover:bg-red-600"
                  >
                    Remove
                  </button>
                </div>
              ))}
            </div>
          </>
        )}

        <div>
          <label className="block text-sm font-medium mb-2">
            Additional Notes
          </label>
          <button
            type="button"
            onClick={addAdditionalNote}
            className="mb-2 px-4 py-2 bg-gray-200 rounded-md hover:bg-gray-300"
          >
            Add Note
          </button>
          {additionalNotes.map((note, index) => (
            <div key={index} className="mb-2 flex gap-2">
              <textarea
                value={note}
                onChange={(e) => updateAdditionalNote(index, e.target.value)}
                className="flex-1 px-3 py-2 border border-gray-300 rounded-md"
                rows={2}
              />
              <button
                type="button"
                onClick={() => removeAdditionalNote(index)}
                className="px-3 py-1 bg-red-500 text-white rounded-md hover:bg-red-600"
              >
                Remove
              </button>
            </div>
          ))}
        </div>

        {saveMessage && (
          <div
            className={`p-3 rounded-md ${
              saveMessage.includes("Error")
                ? "bg-red-100 text-red-700"
                : "bg-green-100 text-green-700"
            }`}
          >
            {saveMessage}
          </div>
        )}

        <button
          type="submit"
          disabled={saving}
          className="px-6 py-2 bg-blue-500 text-white rounded-md hover:bg-blue-600 disabled:bg-gray-400"
        >
          {saving ? "Saving..." : "Save Changes"}
        </button>
      </form>
    </div>
  );
}
