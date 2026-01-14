import * as fs from "fs/promises";
import * as path from "path";
import { parse } from "csv-parse/sync";
import OpenAI from "openai";
import { config } from "dotenv";

interface CSVRow {
  source: string;
  tag: string;
  path: string;
  text: string;
}

interface BankTemplate {
  bankId: string;
  rows: CSVRow[];
}

async function loadCSV(): Promise<CSVRow[]> {
  const csvPath = path.join(process.cwd(), "templates_extracted.csv");
  const content = await fs.readFile(csvPath, "utf-8");
  const records = parse(content, {
    columns: true,
    skip_empty_lines: true,
  }) as CSVRow[];
  return records;
}

function groupByBank(rows: CSVRow[]): Map<string, BankTemplate> {
  const banks = new Map<string, BankTemplate>();

  for (const row of rows) {
    if (!banks.has(row.source)) {
      banks.set(row.source, {
        bankId: row.source,
        rows: [],
      });
    }
    banks.get(row.source)!.rows.push(row);
  }

  return banks;
}

function extractBankContent(bank: BankTemplate): string {
  // Reconstruct the template structure from CSV rows
  const lines: string[] = [];

  for (const row of bank.rows) {
    const tag = row.tag.toLowerCase();
    const text = row.text.trim();

    if (!text) continue;

    // Handle different HTML elements
    if (tag === "h3") {
      lines.push(`# ${text}`);
    } else if (tag === "p") {
      // Check if it's a link (has corresponding 'a' tag)
      const hasLink = bank.rows.some(
        (r) => r.path === `${row.path} > a` && r.tag === "a"
      );

      if (hasLink) {
        // Find the link
        const linkRow = bank.rows.find(
          (r) => r.path === `${row.path} > a` && r.tag === "a"
        );
        if (linkRow) {
          // Check if text contains URL or is link text
          if (text.startsWith("http")) {
            lines.push(`[${linkRow.text}](${text})`);
          } else {
            lines.push(`${text} [${linkRow.text}](${linkRow.text})`);
          }
        } else {
          lines.push(text);
        }
      } else {
        lines.push(text);
      }
    } else if (tag === "a") {
      // Links are handled with their parent 'p' tags
      continue;
    } else if (tag === "b" || tag === "strong") {
      // Bold text - usually labels, skip or handle specially
      continue;
    }
  }

  return lines.join("\n\n");
}

async function validateTemplateWithAI(
  openai: OpenAI,
  masterTemplate: string,
  bankContent: string,
  bankId: string
): Promise<{
  fits: boolean;
  reasoning: string;
  identifiedActivationMethod?: string;
  missingFeatures?: string[];
  suggestions?: string[];
}> {
  const prompt = `You are analyzing whether a bank onboarding instruction template can be represented by a master template system.

MASTER TEMPLATE STRUCTURE (Handlebars syntax):
\`\`\`markdown
${masterTemplate}
\`\`\`

The master template supports these activation methods:
- direct_link: Single activation URL with link text
- form: Registration form URL (may have conditional paths)
- contact_advisor: Contact bank advisor, optional info URL
- bankconnect: Requires activation code, has required info fields
- online_banking: Activation via online banking portal

BANK TEMPLATE TO VALIDATE (extracted from CSV):
\`\`\`markdown
${bankContent}
\`\`\`

Analyze if the bank template can be fully represented using the master template's Handlebars syntax and conditional logic.

Key questions to answer:
1. Can you identify which activation method this bank uses? (direct_link, form, contact_advisor, bankconnect, online_banking, or something else?)
2. Does the bank template contain any content structures, fields, or patterns that the master template cannot represent?
3. Are there any conditional logic patterns that can't be expressed with Handlebars #if, #each, or #eq helpers?
4. Are there any required data fields that the master template's JSON schema doesn't support?

Respond in JSON format:
{
  "fits": boolean,
  "reasoning": "detailed explanation of why it fits or doesn't fit",
  "identifiedActivationMethod": "the activation method you identified or 'unknown'",
  "missingFeatures": ["list of specific features not supported, empty array if none"],
  "suggestions": ["suggestions for master template improvements if needed, empty array if none"]
}`;

  try {
    const response = await openai.chat.completions.create({
      model: "gpt-5.2",
      messages: [
        {
          role: "system",
          content:
            "You are a template validation expert. Analyze templates and provide structured JSON responses.",
        },
        {
          role: "user",
          content: prompt,
        },
      ],
      response_format: { type: "json_object" },
      temperature: 0.3,
    });

    const result = JSON.parse(response.choices[0].message.content || "{}");
    return result;
  } catch (error) {
    let errorMessage = "Unknown error";

    if (error instanceof OpenAI.APIError) {
      errorMessage = `API Error (${error.status}): ${error.message}`;
      if (error.status === 401) {
        errorMessage +=
          "\nThis usually means your API key is incorrect or invalid.";
        errorMessage +=
          "\nPlease check your .env file and ensure OPENAI_API_KEY is set correctly.";
      }
    } else if (error instanceof Error) {
      errorMessage = error.message;
    }

    console.error(`Error validating bank ${bankId}:`, errorMessage);
    return {
      fits: false,
      reasoning: `Error during validation: ${errorMessage}`,
    };
  }
}

async function main() {
  // Load environment variables from .env file
  const envPath = path.join(process.cwd(), ".env");
  const envLoaded = config({ path: envPath });

  // Check if .env file exists and was loaded
  if (envLoaded.error && !process.env.OPENAI_API_KEY) {
    console.warn(`Warning: Could not load .env file from ${envPath}`);
    console.warn("Falling back to environment variables...\n");
  }

  let apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) {
    console.error("Error: OPENAI_API_KEY not found");
    console.error("Please set it in a .env file in the project root:");
    console.error("  OPENAI_API_KEY=your-key-here");
    console.error("");
    console.error("Or set it as an environment variable:");
    console.error("  export OPENAI_API_KEY=your-key-here");
    process.exit(1);
  }

  // Clean up the API key: remove quotes, trim whitespace, remove BOM and special characters
  apiKey = apiKey
    .trim()
    .replace(/^["']|["']$/g, "")
    .replace(/^\uFEFF/, ""); // Remove BOM if present

  // Fix common issue: if key starts with "k-proj-" instead of "sk-proj-", add the "s"
  if (apiKey.startsWith("k-proj-") && !apiKey.startsWith("sk-proj-")) {
    console.warn('⚠️  Warning: API key appears to be missing leading "s"');
    console.warn("   Attempting to fix automatically...");
    apiKey = "s" + apiKey;
  }

  // Also check for "k-" pattern (missing "s" from "sk-")
  if (
    apiKey.startsWith("k-") &&
    !apiKey.startsWith("sk-") &&
    !apiKey.startsWith("sk-proj-")
  ) {
    console.warn('⚠️  Warning: API key appears to be missing leading "s"');
    console.warn("   Attempting to fix automatically...");
    apiKey = "s" + apiKey;
  }

  // Validate API key format (OpenAI keys typically start with "sk-")
  if (!apiKey.startsWith("sk-") && !apiKey.startsWith("sk-proj-")) {
    console.error("Error: API key does not match expected format");
    console.error('OpenAI API keys should start with "sk-" or "sk-proj-"');
    console.error(
      `Received key starts with: "${apiKey.substring(
        0,
        Math.min(10, apiKey.length)
      )}..."`
    );
    console.error(`Full key length: ${apiKey.length} characters`);
    console.error(`First 20 characters: "${apiKey.substring(0, 20)}"`);
    console.error("");
    console.error("Please check your .env file and ensure the key is correct.");
    console.error('The key should start with "sk-" or "sk-proj-"');
    process.exit(1);
  }

  // Initialize OpenAI client with explicit API key
  const openai = new OpenAI({
    apiKey: apiKey,
  });

  console.log("Loading CSV data...");
  const rows = await loadCSV();
  console.log(`Loaded ${rows.length} rows`);

  console.log("Grouping by bank...");
  const banks = groupByBank(rows);
  console.log(`Found ${banks.size} unique banks`);

  console.log("Loading master template...");
  const masterTemplatePath = path.join(
    process.cwd(),
    "templates",
    "master-template.md"
  );
  const masterTemplate = await fs.readFile(masterTemplatePath, "utf-8");

  console.log("\nValidating templates with AI...\n");

  const results: Array<{
    bankId: string;
    fits: boolean;
    reasoning: string;
    identifiedActivationMethod?: string;
    missingFeatures?: string[];
    suggestions?: string[];
    content: string;
  }> = [];

  let processed = 0;
  for (const [bankId, bank] of banks) {
    processed++;
    console.log(
      `[${processed}/${banks.size}] Validating bank: ${bankId.substring(
        0,
        8
      )}...`
    );

    const content = extractBankContent(bank);
    const validation = await validateTemplateWithAI(
      openai,
      masterTemplate,
      content,
      bankId
    );

    results.push({
      bankId,
      ...validation,
      content: content.substring(0, 200) + "...", // Truncate for report
    });

    // Small delay to avoid rate limits
    await new Promise((resolve) => setTimeout(resolve, 100));
  }

  // Generate report
  console.log("\n" + "=".repeat(80));
  console.log("VALIDATION REPORT");
  console.log("=".repeat(80) + "\n");

  const fits = results.filter((r) => r.fits);
  const doesntFit = results.filter((r) => !r.fits);

  console.log(`Total banks analyzed: ${results.length}`);
  console.log(`✅ Templates that fit: ${fits.length}`);
  console.log(`❌ Templates that don't fit: ${doesntFit.length}\n`);

  if (doesntFit.length > 0) {
    console.log("TEMPLATES THAT DON'T FIT:\n");
    for (const result of doesntFit) {
      console.log(`Bank ID: ${result.bankId}`);
      if (result.identifiedActivationMethod) {
        console.log(
          `Identified Activation Method: ${result.identifiedActivationMethod}`
        );
      }
      console.log(`Reasoning: ${result.reasoning}`);
      if (result.missingFeatures && result.missingFeatures.length > 0) {
        console.log(`Missing Features: ${result.missingFeatures.join(", ")}`);
      }
      if (result.suggestions && result.suggestions.length > 0) {
        console.log(`Suggestions: ${result.suggestions.join(", ")}`);
      }
      console.log(`Content preview: ${result.content}`);
      console.log("-".repeat(80) + "\n");
    }
  }

  // Save detailed report
  const reportPath = path.join(
    process.cwd(),
    "template-validation-report.json"
  );
  await fs.writeFile(
    reportPath,
    JSON.stringify(
      {
        summary: {
          total: results.length,
          fits: fits.length,
          doesntFit: doesntFit.length,
        },
        results,
      },
      null,
      2
    ),
    "utf-8"
  );

  console.log(`\nDetailed report saved to: ${reportPath}`);

  // Summary statistics
  const allMissingFeatures = new Set<string>();
  const allSuggestions = new Set<string>();

  doesntFit.forEach((r) => {
    r.missingFeatures?.forEach((f) => allMissingFeatures.add(f));
    r.suggestions?.forEach((s) => allSuggestions.add(s));
  });

  if (allMissingFeatures.size > 0) {
    console.log("\nCOMMON MISSING FEATURES:");
    allMissingFeatures.forEach((f) => console.log(`  - ${f}`));
  }

  if (allSuggestions.size > 0) {
    console.log("\nSUGGESTED IMPROVEMENTS:");
    allSuggestions.forEach((s) => console.log(`  - ${s}`));
  }

  // Activation method distribution
  const activationMethodCounts = new Map<string, number>();
  results.forEach((r) => {
    const method = r.identifiedActivationMethod || "unknown";
    activationMethodCounts.set(
      method,
      (activationMethodCounts.get(method) || 0) + 1
    );
  });

  if (activationMethodCounts.size > 0) {
    console.log("\nACTIVATION METHOD DISTRIBUTION:");
    const sorted = Array.from(activationMethodCounts.entries()).sort(
      (a, b) => b[1] - a[1]
    );
    sorted.forEach(([method, count]) => {
      const percentage = ((count / results.length) * 100).toFixed(1);
      console.log(`  ${method}: ${count} (${percentage}%)`);
    });
  }
}

main().catch(console.error);
