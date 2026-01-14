import Handlebars from "handlebars";
import fs from "fs/promises";
import path from "path";

// Register custom helpers
Handlebars.registerHelper("eq", function (a: any, b: any) {
  return a === b;
});

// Logical OR helper for template conditionals
Handlebars.registerHelper("or", function (...args: any[]) {
  const options = args.pop();
  return args.some(Boolean);
});

// Helper to generate HTML table for conditional paths
Handlebars.registerHelper(
  "conditionalPathsTable",
  function (
    conditionalPaths: Array<{
      condition: string;
      url: string;
      linkText: string;
    }>
  ) {
    if (!conditionalPaths || conditionalPaths.length === 0) {
      return "";
    }

    let html =
      "<table>\n<thead>\n<tr>\n<th>Condition</th>\n<th>Form Link</th>\n</tr>\n</thead>\n<tbody>\n";

    conditionalPaths.forEach((path) => {
      html += `<tr>\n<td>${Handlebars.Utils.escapeExpression(
        path.condition
      )}</td>\n<td><a href="${Handlebars.Utils.escapeExpression(
        path.url
      )}">${Handlebars.Utils.escapeExpression(
        path.linkText
      )}</a></td>\n</tr>\n`;
    });

    html += "</tbody>\n</table>";
    return new Handlebars.SafeString(html);
  }
);

export interface BankData {
  bankName: string;
  serviceTypes: {
    supportsInpayments: boolean;
    supportsPayments: boolean;
    supportsBoth: boolean;
    supportsBankReconciliation: boolean;
  };
  connector?: string | null;
  country?: string | null;
  bic?: string | null;
  // Type display options
  typeDisplayMode?: "single_line" | "list"; // Default: 'single_line'
  typeItems?: Array<{
    label: string;
    url?: string;
    linkText?: string;
  }>;
  typeInfoUrl?: string | null;
  typeInfoLinkText?: string | null;
  // Activation method
  activationMethod:
    | "direct_link"
    | "form"
    | "contact_advisor"
    | "bankconnect"
    | "online_banking";
  activationUrl: string | null;
  activationLinkText: string | null;
  conditionalPaths: Array<{
    condition: string;
    url: string;
    linkText: string;
  }> | null;
  // Form-specific fields
  hasAttachedForm?: boolean;
  formAttachmentName?: string | null;
  submissionEmail?: string | null;
  submissionInstructions?: string | null;
  // BankConnect-specific fields
  orderItems?: string[] | null; // Custom order items (defaults to standard list if not provided)
  bankconnectInfoUrl?: string | null;
  bankconnectInfoLinkText?: string | null;
  // Common fields
  requiredInfo: string[] | null;
  supportEmail: string | null;
  additionalNotes: string[];
  // Attachments/media
  attachments?: Array<{
    name: string;
    url?: string;
    dataUri?: string; // For embedded images (base64 data URI)
    description?: string;
  }>;
  // Footer/extra links
  footerLinks?: Array<{
    linkText: string;
    url: string;
  }>;
  languageVariants?: Record<
    string,
    {
      name?: string;
      markdown: string;
      overrides?: {
        activationUrl?: string | null;
        activationLinkText?: string | null;
        conditionalPaths?: Array<{
          condition: string;
          url: string;
          linkText: string;
        }> | null;
        additionalNotes?: string[];
      };
    }
  > | null;
  defaultVariant?: string | null;
}

type LanguageVariant = NonNullable<BankData["languageVariants"]>[string];
type VariantOverrides = NonNullable<LanguageVariant["overrides"]>;

const templatePaths: Record<"default" | "no", string> = {
  default: "master-template-en.md",
  no: "master-template-no.md",
};

const templateCache: Record<
  "default" | "no",
  HandlebarsTemplateDelegate | null
> = {
  default: null,
  no: null,
};

const getTemplateKey = (variantCode?: string) => {
  if (variantCode === "no") {
    return "no";
  }
  return "default";
};

async function loadTemplateForVariant(variantCode?: string) {
  const key = getTemplateKey(variantCode);
  if (templateCache[key]) {
    return templateCache[key]!;
  }

  const templatePath = path.join(
    process.cwd(),
    "templates",
    templatePaths[key]
  );
  const templateContent = await fs.readFile(templatePath, "utf-8");
  templateCache[key] = Handlebars.compile(templateContent);
  return templateCache[key]!;
}

function applyVariantOverrides(
  bankData: BankData,
  overrides: VariantOverrides
): BankData {
  const merged: BankData = {
    ...bankData,
    activationUrl:
      overrides.activationUrl !== undefined
        ? overrides.activationUrl
        : bankData.activationUrl,
    activationLinkText:
      overrides.activationLinkText !== undefined
        ? overrides.activationLinkText
        : bankData.activationLinkText,
    conditionalPaths:
      overrides.conditionalPaths !== undefined
        ? overrides.conditionalPaths
        : bankData.conditionalPaths,
    additionalNotes:
      overrides.additionalNotes !== undefined
        ? overrides.additionalNotes
        : bankData.additionalNotes,
  };

  return merged;
}

export async function renderTemplate(
  bankData: BankData,
  variantCode?: string
): Promise<string> {
  const activeVariant = variantCode || bankData.defaultVariant || undefined;
  const variantData = activeVariant
    ? bankData.languageVariants?.[activeVariant]
    : undefined;
  const template = await loadTemplateForVariant(activeVariant);
  const dataForTemplate =
    variantData && variantData.overrides
      ? applyVariantOverrides(bankData, variantData.overrides)
      : bankData;

  return template(dataForTemplate);
}

let masterTemplate: HandlebarsTemplateDelegate | null = null;

export async function loadMasterTemplate(): Promise<HandlebarsTemplateDelegate> {
  if (masterTemplate) {
    return masterTemplate;
  }

  const templatePath = path.join(
    process.cwd(),
    "templates",
    "master-template-v2.md"
  );
  const templateContent = await fs.readFile(templatePath, "utf-8");
  masterTemplate = Handlebars.compile(templateContent);

  return masterTemplate;
}
