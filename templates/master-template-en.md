# Bank Integration with {{bankName}}

## Type

{{#if typeItems}}
{{#if (eq typeDisplayMode "list")}}
{{#each typeItems}}

- {{#if url}}[{{label}}]({{url}}){{else}}{{label}}{{/if}}
  {{/each}}
  {{else}}
  {{#each typeItems}}{{#if url}}[{{label}}]({{url}}){{else}}{{label}}{{/if}}{{#unless @last}}, {{/unless}}{{/each}}
  {{/if}}
  {{else}}
  {{#if serviceTypes.supportsInpayments}}- Inpayments{{/if}}
  {{#if serviceTypes.supportsPayments}}- Payments{{/if}}
  {{#if serviceTypes.supportsBoth}}- Accounting-approved payments{{/if}}
  {{#if serviceTypes.supportsBankReconciliation}}- Bank reconciliation{{/if}}
  {{#unless (or serviceTypes.supportsInpayments serviceTypes.supportsPayments serviceTypes.supportsBoth serviceTypes.supportsBankReconciliation)}}
  _No services configured_
  {{/unless}}
  {{/if}}

{{#if typeInfoUrl}}
For more information: [{{#if typeInfoLinkText}}{{typeInfoLinkText}}{{else}}{{typeInfoUrl}}{{/if}}]({{typeInfoUrl}})
{{/if}}

## Activation

{{!-- DIRECT LINK --}}
{{#if (eq activationMethod "direct_link")}}
Bank integration enrollment with {{bankName}} is done by clicking the following link:

{{#if activationUrl}}
[{{#if activationLinkText}}{{activationLinkText}}{{else}}Click here to activate{{/if}}]({{activationUrl}})
{{else}}
_Activation link unavailable — contact [support@aritma.com](mailto:support@aritma.com)_
{{/if}}
{{/if}}

{{!-- FORM SUBMISSION --}}
{{#if (eq activationMethod "form")}}
{{#if hasAttachedForm}}
Bank integration enrollment with {{bankName}} is done by completing the attached form{{#if formAttachmentName}} ({{formAttachmentName}}){{/if}}.

Send the completed and signed form to [support@aritma.com](mailto:support@aritma.com).
{{#if submissionInstructions}}

{{submissionInstructions}}
{{/if}}
{{else}}
Bank integration enrollment with {{bankName}} is done by completing the form:

{{#if conditionalPaths}}
{{conditionalPathsTable conditionalPaths}}
{{else if activationUrl}}
[{{#if activationLinkText}}{{activationLinkText}}{{else}}Open form{{/if}}]({{activationUrl}})
{{else}}
_Form link unavailable — contact [support@aritma.com](mailto:support@aritma.com)_
{{/if}}
{{/if}}
{{/if}}

{{!-- CONTACT ADVISOR --}}
{{#if (eq activationMethod "contact_advisor")}}
Bank integration enrollment with {{bankName}} is done by contacting your customer advisor at {{bankName}} and requesting to be connected to the ERP solution via Aritma.

{{#if activationUrl}}
For more information: [{{#if activationLinkText}}{{activationLinkText}}{{else}}{{activationUrl}}{{/if}}]({{activationUrl}})
{{/if}}
{{/if}}

{{!-- BANKCONNECT --}}
{{#if (eq activationMethod "bankconnect")}}
Bank integration enrollment with {{bankName}} is done by contacting your customer advisor at {{bankName}} and requesting an activation code for BankConnect/Aritma.

{{#if orderItems}}
You should order:
{{#each orderItems}}

- {{this}}
  {{/each}}
  {{/if}}

{{#if supportEmail}}
If the bank has technical questions, they can contact us at [{{supportEmail}}](mailto:{{supportEmail}}).
{{/if}}

{{#if bankconnectInfoUrl}}
For more information: [{{#if bankconnectInfoLinkText}}{{bankconnectInfoLinkText}}{{else}}{{bankconnectInfoUrl}}{{/if}}]({{bankconnectInfoUrl}})
{{/if}}

{{#if requiredInfo}}
To set up the agreement, we need the following information:

{{#each requiredInfo}}

- {{this}}
  {{/each}}

You can find this information in your BankConnect agreement. The activation code will be sent via SMS or letter.
{{/if}}
{{/if}}

{{!-- ONLINE BANKING --}}
{{#if (eq activationMethod "online_banking")}}
Bank integration enrollment with {{bankName}} is completed in online banking.

{{#if activationUrl}}
The form is available here: [{{#if activationLinkText}}{{activationLinkText}}{{else}}Open online banking form{{/if}}]({{activationUrl}})
{{/if}}
{{/if}}

{{!-- DISCLAIMERS --}}
{{#if disclaimers}}
{{#if disclaimers.authorization}}

> **Note:** {{disclaimers.authorization}} > {{/if}} > {{#if disclaimers.ocrReminder}}

> **Important:** {{disclaimers.ocrReminder}} > {{/if}} > {{#if disclaimers.custom}}

> {{disclaimers.custom}} > {{/if}} > {{/if}}

{{!-- ATTACHMENT --}}
{{#if attachment}}

## Attachment

{{#if attachment.url}}
[{{attachment.name}}]({{attachment.url}}){{#if attachment.description}} — {{attachment.description}}{{/if}}
{{else}}
{{attachment.name}}{{#if attachment.description}} — {{attachment.description}}{{/if}} _(file unavailable — contact [support@aritma.com](mailto:support@aritma.com))_
{{/if}}
{{/if}}

{{!-- ADDITIONAL NOTES --}}
{{#if additionalNotes}}

---

{{#each additionalNotes}}
{{this}}

{{/each}}
{{/if}}

{{!-- CONFIRMATION MESSAGE --}}
{{#if confirmationMessage}}

---

{{confirmationMessage}}
{{/if}}

{{!-- FOOTER LINKS --}}
{{#if footerLinks}}

---

{{#each footerLinks}}
[{{linkText}}]({{url}}){{#unless @last}} | {{/unless}}
{{/each}}
{{/if}}
