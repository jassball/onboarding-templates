# Template Validation Script

This script uses OpenAI's GPT-5.2 to validate that all bank templates from the CSV can be represented by the master template.

## Setup

1. Install dependencies:
```bash
npm install
```

2. Set your OpenAI API key by creating a `.env` file in the project root:
```bash
cp .env.example .env
```

Then edit `.env` and add your API key:
```
OPENAI_API_KEY=your-actual-api-key-here
```

Alternatively, you can set it as an environment variable:
```bash
export OPENAI_API_KEY=your-key-here
```

**Note:** The script will automatically load from `.env` file if it exists, or fall back to the environment variable.

## Usage

From the project root directory:

```bash
npx tsx scripts/validate-templates.ts
```

Or use the shell script:

```bash
./scripts/validate-templates.sh
```

## Output

The script will:
1. Load all 140 bank templates from the CSV
2. Analyze each template against the master template
3. Generate a console report showing which templates fit and which don't
4. Save a detailed JSON report to `template-validation-report.json`

## Report Format

The report includes:
- Summary statistics (total, fits, doesn't fit)
- For each bank: whether it fits, reasoning, missing features, and suggestions
- Common missing features across all templates
- Suggested improvements to the master template

