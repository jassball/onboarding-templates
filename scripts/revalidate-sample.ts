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

interface ValidationResult {
  bankId: string;
  fits: boolean;
  reasoning: string;
  identifiedActivationMethod?: string;
  missingFeatures?: string[];
  suggestions?: string[];
  content: string;
}

interface Report {
  summary: {
    total: number;
    fits: number;
    doesntFit: number;
  };
  results: ValidationResult[];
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
  const lines: string[] = [];

  for (const row of bank.rows) {
    const tag = row.tag.toLowerCase();
    const text = row.text.trim();

    if (!text) continue;

    if (tag === "h3") {
      lines.push(`# ${text}`);
    } else if (tag === "p") {
      const hasLink = bank.rows.some(
        (r) => r.path === `${row.path} > a` && r.tag === "a"
      );

      if (hasLink) {
        const linkRow = bank.rows.find(
          (r) => r.path === `${row.path} > a` && r.tag === "a"
        );
        if (linkRow) {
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
      continue;
    } else if (tag === "b" || tag === "strong") {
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

The master template now supports these NEW features:
- typeDisplayMode: 'single_line' (default) or 'list' for displaying service types
- typeItems: Array of custom type labels with optional URLs
- typeInfoUrl/typeInfoLinkText: Optional informational link after Type section
- hasAttachedForm: Support for attached PDF forms (form activation method)
- submissionEmail/submissionInstructions: For form submission
- orderItems: Customizable order items for bankconnect method
- bankconnectInfoUrl/bankconnectInfoLinkText: Additional info link for bankconnect
- attachments: Array supporting PDF URLs and embedded images (base64 data URI)
- footerLinks: Array of links displayed at the bottom

The master template supports these activation methods:
- direct_link: Single activation URL with link text
- form: Registration form URL (may have conditional paths OR attached form)
- contact_advisor: Contact bank advisor, optional info URL
- bankconnect: Requires activation code, has required info fields, customizable order items
- online_banking: Activation via online banking portal

BANK TEMPLATE TO VALIDATE (extracted from CSV):
\`\`\`markdown
${bankContent}
\`\`\`

Analyze if the bank template can NOW be fully represented using the UPDATED master template with all its new features.

Key questions to answer:
1. Can you identify which activation method this bank uses?
2. With the NEW features added (typeDisplayMode, typeItems, attachments, footerLinks, etc.), can this template now be represented?
3. Are there any remaining content structures or patterns that still cannot be represented?

Respond in JSON format:
{
  "fits": boolean,
  "reasoning": "detailed explanation of why it fits or doesn't fit with the updated template",
  "identifiedActivationMethod": "the activation method you identified or 'unknown'",
  "missingFeatures": ["list of specific features still not supported, empty array if none"],
  "suggestions": ["suggestions if still needed, empty array if none"]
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

function shuffleArray<T>(array: T[]): T[] {
  const shuffled = [...array];
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  return shuffled;
}

async function main() {
  // Load environment variables
  const envPath = path.join(process.cwd(), ".env");
  config({ path: envPath });

  let apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) {
    console.error("Error: OPENAI_API_KEY not found");
    process.exit(1);
  }

  apiKey = apiKey.trim().replace(/^["']|["']$/g, "").replace(/^\uFEFF/, "");

  if (apiKey.startsWith("k-proj-") && !apiKey.startsWith("sk-proj-")) {
    apiKey = "s" + apiKey;
  }

  if (
    apiKey.startsWith("k-") &&
    !apiKey.startsWith("sk-") &&
    !apiKey.startsWith("sk-proj-")
  ) {
    apiKey = "s" + apiKey;
  }

  const openai = new OpenAI({ apiKey: apiKey });

  // Load the original validation report
  console.log("Loading original validation report...");
  const reportPath = path.join(
    process.cwd(),
    "template-validation-report.json"
  );
  const reportContent = await fs.readFile(reportPath, "utf-8");
  const report: Report = JSON.parse(reportContent);

  // Get banks that didn't fit
  const didntFit = report.results.filter((r) => !r.fits);
  console.log(`Found ${didntFit.length} banks that didn't fit originally`);

  // Randomly select 20
  const shuffled = shuffleArray(didntFit);
  const selectedBanks = shuffled.slice(0, 20);
  console.log(`Randomly selected ${selectedBanks.length} banks for re-validation\n`);

  // Load CSV and master template
  console.log("Loading CSV data...");
  const rows = await loadCSV();
  const banks = groupByBank(rows);

  console.log("Loading updated master template...");
  const masterTemplatePath = path.join(
    process.cwd(),
    "templates",
    "master-template.md"
  );
  const masterTemplate = await fs.readFile(masterTemplatePath, "utf-8");

  console.log("\nRe-validating selected banks with updated template...\n");

  const results: Array<{
    bankId: string;
    originalFits: boolean;
    newFits: boolean;
    reasoning: string;
    identifiedActivationMethod?: string;
    missingFeatures?: string[];
    suggestions?: string[];
  }> = [];

  let processed = 0;
  for (const originalResult of selectedBanks) {
    processed++;
    const bank = banks.get(originalResult.bankId);
    if (!bank) {
      console.log(`[${processed}/20] Bank ${originalResult.bankId.substring(0, 8)}... NOT FOUND in CSV`);
      continue;
    }

    console.log(
      `[${processed}/20] Validating bank: ${originalResult.bankId.substring(0, 8)}...`
    );

    const content = extractBankContent(bank);
    const validation = await validateTemplateWithAI(
      openai,
      masterTemplate,
      content,
      originalResult.bankId
    );

    results.push({
      bankId: originalResult.bankId,
      originalFits: false,
      newFits: validation.fits,
      ...validation,
    });

    // Small delay to avoid rate limits
    await new Promise((resolve) => setTimeout(resolve, 100));
  }

  // Generate report
  console.log("\n" + "=".repeat(80));
  console.log("RE-VALIDATION RESULTS");
  console.log("=".repeat(80) + "\n");

  const nowFit = results.filter((r) => r.newFits);
  const stillDontFit = results.filter((r) => !r.newFits);

  console.log(`Total banks re-validated: ${results.length}`);
  console.log(`✅ Now fit: ${nowFit.length} (${((nowFit.length / results.length) * 100).toFixed(1)}%)`);
  console.log(`❌ Still don't fit: ${stillDontFit.length} (${((stillDontFit.length / results.length) * 100).toFixed(1)}%)\n`);

  if (nowFit.length > 0) {
    console.log("BANKS THAT NOW FIT:\n");
    nowFit.forEach((result) => {
      console.log(`Bank ID: ${result.bankId}`);
      if (result.identifiedActivationMethod) {
        console.log(`  Activation Method: ${result.identifiedActivationMethod}`);
      }
      console.log(`  Reasoning: ${result.reasoning.substring(0, 200)}...`);
      console.log();
    });
  }

  if (stillDontFit.length > 0) {
    console.log("BANKS THAT STILL DON'T FIT:\n");
    stillDontFit.forEach((result) => {
      console.log(`Bank ID: ${result.bankId}`);
      if (result.identifiedActivationMethod) {
        console.log(`  Activation Method: ${result.identifiedActivationMethod}`);
      }
      if (result.missingFeatures && result.missingFeatures.length > 0) {
        console.log(`  Missing Features:`);
        result.missingFeatures.forEach((feature) => {
          console.log(`    - ${feature.substring(0, 100)}${feature.length > 100 ? "..." : ""}`);
        });
      }
      console.log(`  Reasoning: ${result.reasoning.substring(0, 200)}...`);
      console.log();
    });
  }

  // Save results
  const outputPath = path.join(
    process.cwd(),
    "revalidation-results.json"
  );
  await fs.writeFile(
    outputPath,
    JSON.stringify(
      {
        summary: {
          totalRevalidated: results.length,
          nowFit: nowFit.length,
          stillDontFit: stillDontFit.length,
          improvement: `${((nowFit.length / results.length) * 100).toFixed(1)}%`,
        },
        results,
      },
      null,
      2
    ),
    "utf-8"
  );

  console.log(`\n📄 Detailed results saved to: ${outputPath}`);
}

main().catch(console.error);









