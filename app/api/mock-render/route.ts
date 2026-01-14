import { NextRequest, NextResponse } from 'next/server';
import { renderTemplate, BankData } from '@/lib/template-engine';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();

    const bankData: BankData = {
      bankName: body.bankName || 'Mock Bank',
      serviceTypes: {
        supportsInpayments: !!body.serviceTypes?.supportsInpayments,
        supportsPayments: !!body.serviceTypes?.supportsPayments,
        supportsBoth: !!body.serviceTypes?.supportsBoth,
        supportsBankReconciliation: !!body.serviceTypes?.supportsBankReconciliation,
      },
      typeItems: body.typeItems ?? null,
      typeDisplayMode: body.typeDisplayMode ?? 'single_line',
      typeInfoUrl: body.typeInfoUrl ?? null,
      typeInfoLinkText: body.typeInfoLinkText ?? null,
      activationMethod: body.activationMethod || 'direct_link',
      activationUrl: body.activationUrl ?? null,
      activationLinkText: body.activationLinkText ?? null,
      conditionalPaths: body.conditionalPaths ?? null,
      hasAttachedForm: !!body.hasAttachedForm,
      formAttachmentName: body.formAttachmentName ?? null,
      submissionEmail: body.submissionEmail ?? null,
      submissionInstructions: body.submissionInstructions ?? null,
      orderItems: body.orderItems ?? null,
      bankconnectInfoUrl: body.bankconnectInfoUrl ?? null,
      bankconnectInfoLinkText: body.bankconnectInfoLinkText ?? null,
      requiredInfo: body.requiredInfo ?? null,
      supportEmail: body.supportEmail ?? null,
      additionalNotes: body.additionalNotes ?? [],
      attachments: body.attachments ?? [],
      footerLinks: body.footerLinks ?? [],
    };

    const variant = body.variant || null;
    const renderedMarkdown = await renderTemplate(bankData, variant || undefined);

    return NextResponse.json({
      bankId: body.bankId || 'mock-bank',
      bankName: bankData.bankName,
      renderedMarkdown,
    });
  } catch (error) {
    console.error('Error rendering mock template:', error);
    return NextResponse.json(
      { error: 'Failed to render template' },
      { status: 500 }
    );
  }
}



