#!/bin/bash

# Script to validate all CSV templates against master template using OpenAI

if [ -z "$OPENAI_API_KEY" ]; then
  echo "Error: OPENAI_API_KEY environment variable is not set"
  echo "Please set it: export OPENAI_API_KEY=your-key-here"
  exit 1
fi

echo "Starting template validation..."
echo "This will analyze all ${140} bank templates from the CSV"
echo ""

# Run the validation script
npx tsx validate-templates.ts









