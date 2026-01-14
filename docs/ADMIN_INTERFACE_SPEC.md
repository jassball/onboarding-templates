# Bank Onboarding Templates — Admin Interface Specification

## 1. Background & Problem Statement

Currently, all bank onboarding template updates require:

1. Creating html-templates from scratch for any edits
2. Developer intervention for every change
3. No preview capability before deployment

This process is slow, error-prone, and blocks non-technical staff from making routine updates.

## 2. Solution Overview

Create an admin interface at `/admin` that allows custops-staff to:

- View all configured banks
- Edit bank-specific onboarding settings
- Preview rendered markdown in real-time
- Save changes without code deployment

---

## 3. UI Layout — Three-Column Design

The admin page uses a three-column layout. Each column scrolls independently.

```
┌─────────────────────────────────────────────────────────────────────┐
│  [1] Bank List        │  [2] Edit Form           │  [3] Preview     │
│  (240px fixed)        │                          │  (flexible)      │
│                       │                          │                  │
│  ○ BN Bank            │  Bank Name: [________]   │  # Bank Int...   │
│  ● DNB (selected)     │                          │                  │
│  ○ Flekkefjord        │  Service Types:          │  ## Type         │
│  ○ Nordea             │  ☑ Inpayments            │  Inpayments,     │
│  ○ SpareBank 1        │  ☑ Payments              │  Payments        │
│  ○ Vekselbanken       │  ☐ Accounting-approved   │                  │
│                       │  ☐ Bank Reconciliation   │  ## Activation   │
│                       │                          │                  │
│                       │  Activation Method:      │  Click the link: │
│                       │  [direct_link ▼]         │  [Activate →]    │
│                       │                          │                  │
│                       │  Activation URL:         │                  │
│                       │  [https://dnb.no/...]    │                  │
│                       │                          │                  │
│                       │  [Save Changes]          │                  │
└─────────────────────────────────────────────────────────────────────┘
```

---

## 4. UI Elements — Detailed Descriptions

### [1] Bank List Panel

**Purpose:** Display all configured banks; allow selection for editing.

| Element         | Description                                        |
| --------------- | -------------------------------------------------- |
| Bank items      | Clickable list of bank names from `bank-data.json` |
| Selected state  | Highlighted background for currently selected bank |
| Scroll behavior | Vertical scroll if list exceeds panel height       |

**Behavior:**

- On page load, no bank is selected; center and right panels show "Select a bank to edit"
- Clicking a bank loads its data into the Edit Form and triggers a preview render

---

### [2] Edit Form Panel

**Purpose:** Edit all configurable fields for the selected bank.

#### 2.1 Bank Name

| Field     | Type       | Required | Description                             |
| --------- | ---------- | -------- | --------------------------------------- |
| Bank Name | Text input | Yes      | Display name shown in rendered template |

#### 2.2 Service Types

Checkboxes controlling what services appear in the "Type" section of the template.

| Checkbox                     | Field Key                    | Rendered Text                  |
| ---------------------------- | ---------------------------- | ------------------------------ |
| Inpayments                   | `supportsInpayments`         | "Inpayments"                   |
| Payments                     | `supportsPayments`           | "Payments"                     |
| Accounting-approved payments | `supportsRGB`                | "Accounting-approved payments" |
| Bank Reconciliation          | `supportsBankReconciliation` | "Bank reconciliation"          |

**Behavior:**

- Multiple can be selected
- If none selected, template shows "_No services configured_"

#### 2.3 Activation Method (Critical Field)

Dropdown selector that determines which form fields are shown and how the template renders the Activation section.

| Value             | Label           | Description                                   |
| ----------------- | --------------- | --------------------------------------------- |
| `direct_link`     | Direct Link     | Customer clicks a link to activate            |
| `form`            | Form Submission | Customer fills out and submits a form         |
| `contact_advisor` | Contact Advisor | Customer contacts their bank advisor          |
| `bankconnect`     | BankConnect     | Customer requests BankConnect activation code |
| `online_banking`  | Online Banking  | Customer activates via online banking portal  |

**Conditional Field Visibility:**

```
┌─────────────────────────────────────────────────────────────────────┐
│ Activation Method   │ Visible Fields                               │
├─────────────────────┼──────────────────────────────────────────────┤
│ direct_link         │ • Activation URL (required)                  │
│                     │ • Activation Link Text (required)            │
├─────────────────────┼──────────────────────────────────────────────┤
│ form                │ • Has Attached Form (checkbox)               │
│                     │   └─ If checked:                             │
│                     │      • Form Attachment Name                  │
│                     │      • Submission Email                      │
│                     │      • Submission Instructions               │
│                     │   └─ If unchecked:                           │
│                     │      • Conditional Paths (table editor)      │
│                     │        OR Activation URL + Link Text         │
├─────────────────────┼──────────────────────────────────────────────┤
│ contact_advisor     │ • Activation URL (optional, for info link)   │
│                     │ • Activation Link Text (optional)            │
│                     │                                              │
│                     │ Template shows: "Contact your advisor at     │
│                     │ {bankName} and request to be connected to    │
│                     │ the ERP solution via Aritma."                │
├─────────────────────┼──────────────────────────────────────────────┤
│ bankconnect         │ • Order Items (list editor)                  │
│                     │ • Support Email                              │
│                     │ • Required Info (list editor)                │
│                     │ • Info URL + Link Text (optional)            │
│                     │                                              │
│                     │ Template shows: "Contact your advisor at     │
│                     │ {bankName} and request an activation code    │
│                     │ for BankConnect/Aritma."                     │
├─────────────────────┼──────────────────────────────────────────────┤
│ online_banking      │ • Activation URL (optional)                  │
│                     │ • Activation Link Text (optional)            │
│                     │                                              │
│                     │ Template shows: "Bank integration enrollment │
│                     │ is completed in online banking."             │
└─────────────────────┴──────────────────────────────────────────────┘
```

#### 2.4 Conditional Paths (for `form` method)

When `activationMethod === "form"` and `hasAttachedForm === false`, show a table editor for multiple form links:

| Column    | Description            | Example                                        |
| --------- | ---------------------- | ---------------------------------------------- |
| Condition | When this path applies | "For businesses with online banking agreement" |
| URL       | Form link              | "https://bank.no/form-with-agreement"          |
| Link Text | Clickable text         | "Bank integration with online banking"         |

**UI:** Add/Remove row buttons; renders as HTML table in preview.

#### 2.5 Additional Notes

Multi-line textarea where each line becomes a separate note in the rendered template.

#### 2.6 Support Email

Email address shown for technical support inquiries (primarily used with `bankconnect`).

#### 2.7 Save Button

- Calls `PUT /api/instructions/banks/{bankId}` with form data
- Shows success/error message
- Triggers preview refresh on success

---

### [3] Preview Panel

**Purpose:** Show real-time rendered markdown as the customer will see it.

| Element | Description                                                            |
| ------- | ---------------------------------------------------------------------- |
| Header  | "Preview" label                                                        |
| Content | Rendered markdown from master template + current bank data             |
| Refresh | Automatically updates when Save is clicked; optionally on field change |

**Technical:** Calls `GET /api/instructions/{bankId}/preview` and renders markdown to HTML using the `marked` library.

---

## 5. Data Schema

### BankData Interface

```typescript
interface BankData {
  // Required
  bankName: string;
  serviceTypes: {
    supportsInpayments: boolean;
    supportsPayments: boolean;
    supportsBoth: boolean; // "Accounting-approved payments"
    supportsBankReconciliation: boolean;
  };
  activationMethod:
    | "direct_link"
    | "form"
    | "contact_advisor"
    | "bankconnect"
    | "online_banking";

  // Activation fields (usage depends on activationMethod)
  activationUrl: string | null;
  activationLinkText: string | null;

  // Form method fields
  conditionalPaths: Array<{
    condition: string;
    url: string;
    linkText: string;
  }> | null;
  hasAttachedForm?: boolean;
  formAttachmentName?: string | null;
  submissionEmail?: string | null;
  submissionInstructions?: string | null;

  // BankConnect method fields
  orderItems?: string[] | null;
  requiredInfo: string[] | null;

  // Common
  supportEmail: string | null;
  additionalNotes: string[];
  attachments?: Array<{
    name: string;
    url?: string;
    dataUri?: string;
    description?: string;
  }>;
  footerLinks?: Array<{
    linkText: string;
    url: string;
  }>;
}
```

---

## 6. Template Engine — Why Handlebars?

### What is Handlebars?

Handlebars is a widely-used templating library that separates content (JSON data) from presentation (template). It's the industry standard for logic-light templates.

### Why we use it:

1. **Separation of concerns:** Template authors can work in markdown; data is pure JSON
2. **Safe:** No arbitrary code execution; only predefined helpers
3. **Readable:** `{{bankName}}` is clearer than string concatenation
4. **Conditional rendering:** `{{#if}}`, `{{#each}}`, `{{#eq}}` handle all our use cases
5. **Battle-tested:** Used by Ember.js, Ghost CMS, many email systems

### Existing Usage

We already use Handlebars in this project (`lib/template-engine.ts`). This is not a new dependency.

### Template Example

```handlebars
# Bank Integration with
{{bankName}}

## Type
{{#if serviceTypes.supportsInpayments}}- Inpayments{{/if}}
{{#if serviceTypes.supportsPayments}}- Payments{{/if}}

## Activation
{{#if (eq activationMethod "direct_link")}}
  Click the link: [{{activationLinkText}}]({{activationUrl}})
{{/if}}
```

---

## 7. Complete Use Case Example

### Scenario: Add "Danske Bank" with contact_advisor activation

**User has:**

- Bank name: "Danske Bank"
- Services: Inpayments, Payments
- Activation: Customer should contact their bank advisor
- Info link: https://danskebank.no/bedrift/skjemaer/bankintegrasjon
- Note: "If you don't have remittance agreement, contact the bank"

**Steps:**

1. **Open admin interface** at `/admin`

2. **Click "Add Bank"** (or edit existing entry)

3. **Fill in Edit Form:**

   - Bank Name: `Danske Bank`
   - Service Types: ☑ Inpayments, ☑ Payments
   - Activation Method: `contact_advisor` (from dropdown)
   - Activation URL: `https://danskebank.no/bedrift/skjemaer/bankintegrasjon`
   - Activation Link Text: `More information`
   - Additional Notes: `If you don't have remittance agreement, contact the bank`

4. **Preview updates** (right panel) showing:

   ```
   # Bank Integration with Danske Bank

   ## Type
   Inpayments, Payments

   ## Activation
   Bank integration enrollment with Danske Bank is done by
   contacting your customer advisor at Danske Bank and
   requesting to be connected to the ERP solution via Aritma.

   For more information: [More information](https://danskebank.no/...)

   ---
   If you don't have remittance agreement, contact the bank
   ```

5. **Click "Save Changes"**

   - Success message appears
   - `bank-data.json` now contains "danske-bank" entry

6. **Customer-facing page** at `/confirmation/danske-bank` renders same output

---

## 8. API Endpoints

| Method | Endpoint                             | Description                           |
| ------ | ------------------------------------ | ------------------------------------- |
| GET    | `/api/instructions/banks`            | List all banks                        |
| GET    | `/api/instructions/banks/{bankId}`   | Get bank data for editing             |
| PUT    | `/api/instructions/banks/{bankId}`   | Update bank data                      |
| GET    | `/api/instructions/{bankId}`         | Get rendered markdown                 |
| GET    | `/api/instructions/{bankId}/preview` | Get rendered markdown (admin preview) |

---

## 9. Acceptance Criteria

- [ ] Three-column layout renders correctly on 1024px+ screens
- [ ] Bank list shows all entries from `bank-data.json`
- [ ] Selecting a bank loads its data into the edit form
- [ ] Activation method dropdown shows/hides correct fields
- [ ] Preview panel updates after Save
- [ ] Save persists changes to `bank-data.json`
- [ ] All five activation methods render correctly in preview
- [ ] Conditional paths table renders as HTML table in preview
