# Master Template Features

This document describes all available features in the master template for bank onboarding instructions.

## Core Fields

### Bank Information
- `bankName` (string, required): The name of the bank

### Service Types
- `serviceTypes` (object, required): Boolean flags indicating supported services
  - `supportsInpayments` (boolean)
  - `supportsPayments` (boolean)
  - `supportsBoth` (boolean)
  - `supportsBankReconciliation` (boolean)

## Type Section Display Options

### typeDisplayMode
Controls how service types are displayed:
- `'single_line'` (default): Displays types as a comma-separated line
- `'list'`: Displays types as a bulleted list

### typeItems
Optional array to override default type display with custom labels and links:
```json
"typeItems": [
  { "label": "Inpayments", "url": "https://example.com/inpayments", "linkText": "Learn more" },
  { "label": "Payments", "url": "https://example.com/payments" }
]
```

### typeInfoUrl & typeInfoLinkText
Optional informational link displayed after the Type section.

## Activation Methods

### direct_link
Single activation URL:
- `activationUrl` (string, required)
- `activationLinkText` (string, required)

### form
Form-based enrollment with three variants:

**1. Online Form (default):**
- `activationUrl` (string, required)
- `activationLinkText` (string, required)

**2. Conditional Forms:**
- `conditionalPaths` (array): Multiple forms based on conditions
  ```json
  "conditionalPaths": [
    { "condition": "For businesses with online banking", "url": "...", "linkText": "..." },
    { "condition": "For businesses without online banking", "url": "...", "linkText": "..." }
  ]
  ```

**3. Attached Form:**
- `hasAttachedForm` (boolean): Set to `true` for attached forms
- `formAttachmentName` (string, optional): Name of the attachment
- `submissionEmail` (string, optional): Email to send completed form
- `submissionInstructions` (string, optional): Custom submission instructions

### contact_advisor
Contact bank advisor:
- `activationUrl` (string, optional): Information URL

### bankconnect
BankConnect activation with custom order items:
- `orderItems` (array, optional): Custom list of items to order (defaults to standard list)
- `supportEmail` (string, optional): Technical support email
- `bankconnectInfoUrl` (string, optional): Additional information URL
- `bankconnectInfoLinkText` (string, optional): Link text for info URL
- `requiredInfo` (array, optional): List of required information fields

### online_banking
Online banking portal:
- `activationUrl` (string, optional)
- `activationLinkText` (string, optional)

## Additional Features

### Attachments
Support for attachments and embedded media:
```json
"attachments": [
  {
    "name": "Form.pdf",
    "url": "https://example.com/form.pdf",
    "description": "Download and complete this form"
  },
  {
    "name": "Screenshot",
    "dataUri": "data:image/png;base64,...",
    "description": "Example screenshot"
  }
]
```

### Footer Links
Repeated links at the bottom of the template:
```json
"footerLinks": [
  { "linkText": "Bank Integration Info", "url": "https://example.com/info" },
  { "linkText": "Contact Support", "url": "mailto:support@example.com" }
]
```

### Additional Notes
Free-form notes displayed after activation instructions:
```json
"additionalNotes": [
  "The person signing must have authorization over bank accounts.",
  "Contact the bank if you don't have remittance agreement."
]
```

## Example Configuration

```json
{
  "bankName": "Example Bank",
  "serviceTypes": {
    "supportsInpayments": true,
    "supportsPayments": true,
    "supportsBoth": true,
    "supportsBankReconciliation": false
  },
  "typeDisplayMode": "list",
  "typeItems": [
    { "label": "Inpayments", "url": "https://example.com/inpayments" },
    { "label": "Payments", "url": "https://example.com/payments" }
  ],
  "activationMethod": "form",
  "hasAttachedForm": true,
  "formAttachmentName": "Bank_Integration_Form.pdf",
  "submissionEmail": "forms@example.com",
  "submissionInstructions": "Send the completed form via email or post to the address above.",
  "additionalNotes": [
    "Please allow 3-5 business days for processing."
  ],
  "footerLinks": [
    { "linkText": "More Information", "url": "https://example.com/info" }
  ]
}
```









