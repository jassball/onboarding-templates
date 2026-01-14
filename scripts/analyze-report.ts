import * as fs from "fs/promises";
import * as path from "path";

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

async function analyzeReport() {
  const reportPath = path.join(
    process.cwd(),
    "template-validation-report.json"
  );

  console.log("📊 Analyzing validation report...\n");

  const reportContent = await fs.readFile(reportPath, "utf-8");
  const report: Report = JSON.parse(reportContent);

  // 1. Summary Statistics
  console.log("=".repeat(80));
  console.log("SUMMARY STATISTICS");
  console.log("=".repeat(80));
  console.log(`Total banks analyzed: ${report.summary.total}`);
  console.log(`✅ Templates that fit: ${report.summary.fits} (${((report.summary.fits / report.summary.total) * 100).toFixed(1)}%)`);
  console.log(`❌ Templates that don't fit: ${report.summary.doesntFit} (${((report.summary.doesntFit / report.summary.total) * 100).toFixed(1)}%)`);
  console.log();

  // 2. Activation Method Distribution
  console.log("=".repeat(80));
  console.log("ACTIVATION METHOD DISTRIBUTION");
  console.log("=".repeat(80));
  const activationMethodCounts = new Map<string, number>();
  report.results.forEach((r) => {
    const method = r.identifiedActivationMethod || "unknown";
    activationMethodCounts.set(
      method,
      (activationMethodCounts.get(method) || 0) + 1
    );
  });

  const sortedMethods = Array.from(activationMethodCounts.entries()).sort(
    (a, b) => b[1] - a[1]
  );
  sortedMethods.forEach(([method, count]) => {
    const percentage = ((count / report.summary.total) * 100).toFixed(1);
    console.log(`  ${method.padEnd(20)} ${count.toString().padStart(3)} (${percentage}%)`);
  });
  console.log();

  // 3. Most Common Missing Features (grouped by theme)
  console.log("=".repeat(80));
  console.log("TOP MISSING FEATURES (grouped by theme)");
  console.log("=".repeat(80));
  
  // Group features by theme
  const featureThemes = new Map<string, { count: number; examples: string[] }>();
  
  report.results.forEach((r) => {
    r.missingFeatures?.forEach((feature) => {
      // Categorize features
      let theme = "Other";
      const lowerFeature = feature.toLowerCase();
      
      if (lowerFeature.includes("service type") || lowerFeature.includes("type section") || lowerFeature.includes("type list")) {
        theme = "Service Type Display";
      } else if (lowerFeature.includes("link") || lowerFeature.includes("url")) {
        theme = "Link/URL Handling";
      } else if (lowerFeature.includes("attachment") || lowerFeature.includes("pdf") || lowerFeature.includes("image")) {
        theme = "Attachments/Media";
      } else if (lowerFeature.includes("email") || lowerFeature.includes("submission")) {
        theme = "Email/Submission";
      } else if (lowerFeature.includes("activation method") || lowerFeature.includes("enrollment")) {
        theme = "Activation Method";
      }
      
      if (!featureThemes.has(theme)) {
        featureThemes.set(theme, { count: 0, examples: [] });
      }
      const themeData = featureThemes.get(theme)!;
      themeData.count++;
      if (themeData.examples.length < 2) {
        themeData.examples.push(feature);
      }
    });
  });

  const sortedThemes = Array.from(featureThemes.entries())
    .sort((a, b) => b[1].count - a[1].count);

  if (sortedThemes.length > 0) {
    sortedThemes.forEach(([theme, data]) => {
      const percentage = ((data.count / report.summary.doesntFit) * 100).toFixed(1);
      console.log(`\n  ${theme.toUpperCase()} (${data.count} occurrences, ${percentage}% of non-fitting)`);
      data.examples.forEach((example) => {
        console.log(`    • ${example.substring(0, 120)}${example.length > 120 ? "..." : ""}`);
      });
    });
  } else {
    console.log("  No missing features identified.");
  }
  console.log();

  // 4. Most Common Suggestions
  console.log("=".repeat(80));
  console.log("TOP SUGGESTIONS FOR MASTER TEMPLATE IMPROVEMENTS");
  console.log("=".repeat(80));
  const suggestionCounts = new Map<string, number>();
  report.results.forEach((r) => {
    r.suggestions?.forEach((suggestion) => {
      // Normalize similar suggestions
      const normalized = suggestion.toLowerCase().trim();
      suggestionCounts.set(
        suggestion,
        (suggestionCounts.get(suggestion) || 0) + 1
      );
    });
  });

  const sortedSuggestions = Array.from(suggestionCounts.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 15); // Top 15

  if (sortedSuggestions.length > 0) {
    sortedSuggestions.forEach(([suggestion, count]) => {
      const percentage = ((count / report.summary.total) * 100).toFixed(1);
      console.log(`  [${count.toString().padStart(2)}x] (${percentage}% of all templates)`);
      console.log(`      ${suggestion}`);
      console.log();
    });
  } else {
    console.log("  No suggestions provided.");
  }
  console.log();

  // 5. Templates that don't fit - grouped by activation method
  console.log("=".repeat(80));
  console.log("TEMPLATES THAT DON'T FIT (by activation method)");
  console.log("=".repeat(80));
  const doesntFit = report.results.filter((r) => !r.fits);
  const groupedByMethod = new Map<string, ValidationResult[]>();

  doesntFit.forEach((result) => {
    const method = result.identifiedActivationMethod || "unknown";
    if (!groupedByMethod.has(method)) {
      groupedByMethod.set(method, []);
    }
    groupedByMethod.get(method)!.push(result);
  });

  const sortedGroups = Array.from(groupedByMethod.entries()).sort(
    (a, b) => b[1].length - a[1].length
  );

  sortedGroups.forEach(([method, results]) => {
    console.log(`\n${method.toUpperCase()} (${results.length} templates):`);
    console.log("-".repeat(80));
    results.slice(0, 3).forEach((result) => {
      console.log(`\n  Bank ID: ${result.bankId.substring(0, 8)}...`);
      if (result.missingFeatures && result.missingFeatures.length > 0) {
        console.log(`  Key Issues:`);
        result.missingFeatures.slice(0, 2).forEach((feature) => {
          console.log(`    - ${feature.substring(0, 100)}${feature.length > 100 ? "..." : ""}`);
        });
      }
    });
    if (results.length > 3) {
      console.log(`  ... and ${results.length - 3} more`);
    }
  });
  console.log();

  // 6. Key Insights Summary
  console.log("=".repeat(80));
  console.log("KEY INSIGHTS");
  console.log("=".repeat(80));

  // Count templates with no missing features but still marked as not fitting
  const noMissingFeaturesButDoesntFit = doesntFit.filter(
    (r) => !r.missingFeatures || r.missingFeatures.length === 0
  ).length;

  // Count templates with multiple missing features
  const multipleMissingFeatures = doesntFit.filter(
    (r) => r.missingFeatures && r.missingFeatures.length > 1
  ).length;

  console.log(`• ${((report.summary.fits / report.summary.total) * 100).toFixed(1)}% of templates fit the master template`);
  console.log(`• ${noMissingFeaturesButDoesntFit} templates don't fit despite having no identified missing features`);
  console.log(`• ${multipleMissingFeatures} templates have multiple missing features`);
  console.log(`• Most common activation method: ${sortedMethods[0]?.[0] || "N/A"} (${sortedMethods[0]?.[1] || 0} templates)`);
  
  if (sortedFeatures.length > 0) {
    console.log(`• Most common missing feature: "${sortedFeatures[0][0].substring(0, 80)}${sortedFeatures[0][0].length > 80 ? "..." : ""}"`);
    console.log(`  (appears in ${sortedFeatures[0][1]} templates)`);
  }

  console.log();

  // 7. Save summary to file
  const summaryPath = path.join(
    process.cwd(),
    "template-validation-summary.txt"
  );
  
  const summaryText = `
VALIDATION REPORT SUMMARY
Generated: ${new Date().toISOString()}

SUMMARY STATISTICS
==================
Total banks analyzed: ${report.summary.total}
Templates that fit: ${report.summary.fits} (${((report.summary.fits / report.summary.total) * 100).toFixed(1)}%)
Templates that don't fit: ${report.summary.doesntFit} (${((report.summary.doesntFit / report.summary.total) * 100).toFixed(1)}%)

ACTIVATION METHOD DISTRIBUTION
===============================
${sortedMethods.map(([method, count]) => {
  const percentage = ((count / report.summary.total) * 100).toFixed(1);
  return `${method}: ${count} (${percentage}%)`;
}).join("\n")}

TOP MISSING FEATURES
====================
${sortedFeatures.map(([feature, count]) => {
  const percentage = ((count / report.summary.doesntFit) * 100).toFixed(1);
  return `[${count}x] ${feature}`;
}).join("\n\n")}

TOP SUGGESTIONS
===============
${sortedSuggestions.map(([suggestion, count]) => {
  const percentage = ((count / report.summary.total) * 100).toFixed(1);
  return `[${count}x] ${suggestion}`;
}).join("\n\n")}
`;

  await fs.writeFile(summaryPath, summaryText, "utf-8");
  console.log(`\n📄 Summary saved to: ${summaryPath}`);
}

analyzeReport().catch(console.error);

