# Bankintegrasjon med {{bankName}}

## Type

{{#if (eq typeDisplayMode "list")}}
{{#if typeItems}}
{{#each typeItems}}

- {{#if url}}[{{label}}]({{url}}){{else}}{{label}}{{/if}}
  {{/each}}
  {{else}}
  {{#if serviceTypes.supportsInpayments}}- Innbetalinger{{/if}}
  {{#if serviceTypes.supportsPayments}}- Utbetalinger{{/if}}
  {{#if serviceTypes.supportsAccountApprovedPayments}}- Regnskapsgodkjente betalinger {{/if}}
  {{#if serviceTypes.supportsBankReconciliation}}- Bankavstemming{{/if}}
  {{/if}}
  {{else}}
  {{#if typeItems}}
  {{#each typeItems}}{{#if url}}[{{label}}]({{url}}){{else}}{{label}}{{/if}}{{#unless @last}}, {{/unless}}{{/each}}
  {{else}}
  {{#if serviceTypes.supportsInpayments}}Innbetalinger{{/if}}{{#if serviceTypes.supportsPayments}}{{#if serviceTypes.supportsInpayments}}, {{/if}}Utbetalinger{{/if}}{{#if serviceTypes.supportsBoth}}, Innbetalinger og utbetalinger{{/if}}{{#if serviceTypes.supportsBankReconciliation}}, Bankavstemming{{/if}}
  {{/if}}
  {{/if}}
  {{#if typeInfoUrl}}

For mer informasjon: [{{typeInfoLinkText}}]({{typeInfoUrl}})
{{/if}}

## Aktivering

{{#if (eq activationMethod "direct_link")}}
Innmelding av bankintegrasjon med {{bankName}} skjer ved å klikke på lenken nedenfor:

{{#if activationUrl}}
[{{activationLinkText}}]({{activationUrl}})
{{else}}
_Aktiveringslenke utilgjengelig — kontakt [support@aritma.com](mailto:support@aritma.com)_
{{/if}}
{{/if}}

{{#if (eq activationMethod "form")}}
{{#if hasAttachedForm}}
Innmelding av bankintegrasjon med {{bankName}} skjer ved å fylle ut det vedlagte skjemaet{{#if formAttachmentName}} ({{formAttachmentName}}){{/if}}.

Send det utfylte og signerte skjemaet til [support@aritma.com](mailto:support@aritma.com).
{{#if submissionInstructions}}
{{submissionInstructions}}
{{/if}}
{{else if conditionalPaths}}
Innmelding av bankintegrasjon med {{bankName}} skjer ved å fylle inn riktig skjema:

{{conditionalPathsTable conditionalPaths}}
{{else if activationUrl}}
Innmelding av bankintegrasjon med {{bankName}} skjer ved å fylle ut skjemaet: [{{activationLinkText}}]({{activationUrl}})
{{else}}
_Skjemalenke utilgjengelig — kontakt [support@aritma.com](mailto:support@aritma.com)_
{{/if}}
{{/if}}

{{#if (eq activationMethod "contact_advisor")}}
Innmelding av bankintegrasjon med {{bankName}} skjer ved å kontakte kundeansvarlig hos {{bankName}} og be om tilkobling til regnskapssystemet via Aritma.

{{#if activationUrl}}
For mer informasjon: [{{activationUrl}}]({{activationUrl}})
{{/if}}
{{/if}}

{{#if (eq activationMethod "bankconnect")}}
Innmelding av bankintegrasjon med {{bankName}} skjer ved å kontakte kundeansvarlig hos {{bankName}} og be om aktiveringskode for BankConnect/Aritma.

{{#if orderItems}}
Du bør bestille:
{{#each orderItems}}

- {{this}}
  {{/each}}
  {{else}}
  Du bør bestille:
- Betalinger (Pain.001)
- Avstemminger (Camt.54 debit)
- Innbetalinger (Camt.054 credit)
- Avstemmingsfiler (Camt.53)
  {{/if}}

{{#if supportEmail}}
Ved tekniske spørsmål kan banken kontakte oss på [{{supportEmail}}](mailto:{{supportEmail}})
{{/if}}

{{#if bankconnectInfoUrl}}
For mer informasjon: [{{bankconnectInfoLinkText}}]({{bankconnectInfoUrl}})
{{/if}}

{{#if requiredInfo}}
For å sette opp avtalen trenger vi følgende informasjon:

{{#each requiredInfo}}

- {{this}}
  {{/each}}

Du finner denne informasjonen i BankConnect-avtalen. Aktiveringskoden sendes via SMS eller brev.
{{/if}}
{{/if}}

{{#if (eq activationMethod "online_banking")}}
Innmelding av bankintegrasjon med {{bankName}} skjer i nettbank.

{{#if activationUrl}}
Skjemaet bestilles via menyvalget "{{activationLinkText}}" og "{{activationUrl}}"
{{/if}}
{{/if}}

{{#if attachment}}

## Vedlegg

{{#if attachment.url}}
[{{attachment.name}}]({{attachment.url}}){{#if attachment.description}} — {{attachment.description}}{{/if}}
{{else}}
{{attachment.name}}{{#if attachment.description}} — {{attachment.description}}{{/if}} _(fil utilgjengelig — kontakt [support@aritma.com](mailto:support@aritma.com))_
{{/if}}
{{/if}}

{{#if additionalNotes}}
{{#each additionalNotes}}
{{this}}
{{/each}}
{{/if}}

{{#if footerLinks}}
{{#each footerLinks}}
[{{linkText}}]({{url}})
{{/each}}
{{/if}}




