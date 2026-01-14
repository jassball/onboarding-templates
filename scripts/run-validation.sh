#!/bin/bash

# Quick script to run template validation
# Make sure OPENAI_API_KEY is set in your environment

cd "$(dirname "$0")/.."

# Check if .env file exists
if [ ! -f .env ]; then
  echo "⚠️  Warning: .env file not found"
  echo ""
  echo "Creating .env.example file..."
  echo "OPENAI_API_KEY=your-key-here" > .env.example
  echo ""
  echo "Please create a .env file in the project root with:"
  echo "  OPENAI_API_KEY=your-key-here"
  echo ""
  echo "Or copy from example:"
  echo "  cp .env.example .env"
  echo "  # Then edit .env and add your API key"
  echo ""
  
  # Check if API key is set as environment variable as fallback
  if [ -z "$OPENAI_API_KEY" ]; then
    echo "❌ Error: No API key found in .env file or environment variable"
    exit 1
  else
    echo "✅ Using OPENAI_API_KEY from environment variable"
  fi
fi

echo "🚀 Starting template validation..."
echo "📊 This will analyze all bank templates from templates_extracted.csv"
echo "🤖 Using OpenAI GPT-5.2 for analysis"
echo ""

npx tsx scripts/validate-templates.ts

