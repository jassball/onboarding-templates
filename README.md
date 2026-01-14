# Bank Onboarding Instructions System

A templating system for bank-specific activation instructions with a master markdown template, bank-specific JSON data, API endpoints, and shared components for customer and admin interfaces.

## Architecture

### Data Structure
- `/templates/master-template.md` - Single template with Handlebars variable placeholders
- `/templates/banks/bank-data.json` - All bank configs in one JSON file

### API Endpoints

- `GET /api/instructions/:bankId` - Returns rendered markdown for specific bank
- `GET /api/instructions/:bankId/preview` - Same endpoint used by admin preview
- `GET /api/instructions/banks` - Returns all banks
- `GET /api/instructions/banks/:bankId` - Returns bank-specific JSON data
- `PUT /api/instructions/banks/:bankId` - Updates bank-specific JSON data

### Components

- **ConfirmationPage**: Fetches and renders markdown from API (customer-facing)
- **AdminPage**: 
  - List of banks with edit capability
  - Form to edit bank JSON fields
  - Live preview panel (calls same API)
- **MarkdownRenderer**: Shared component for displaying markdown output

## Setup

1. Install dependencies:
```bash
npm install
```

2. Run development server:
```bash
npm run dev
```

3. Access:
- Customer confirmation: `http://localhost:3000/confirmation/[bankId]`
- Admin interface: `http://localhost:3000/admin`

## Template Syntax

The master template uses Handlebars syntax:
- `{{variable}}` - Variable substitution
- `{{#if condition}}...{{/if}}` - Conditional blocks
- `{{#each array}}...{{/each}}` - Array iteration
- `{{#eq a b}}...{{/eq}}` - Equality comparison

## Bank Data Schema

Each bank entry includes:
- `bankName`: Bank name
- `serviceTypes`: Supported service types (inpayments, payments, both, bank reconciliation)
- `activationMethod`: One of: direct_link, form, contact_advisor, bankconnect, online_banking
- `activationUrl`: URL for activation (if applicable)
- `activationLinkText`: Link text (if applicable)
- `conditionalPaths`: Array of conditional activation paths (for form method)
- `requiredInfo`: Array of required information fields (for bankconnect method)
- `supportEmail`: Support email address
- `additionalNotes`: Array of additional notes









