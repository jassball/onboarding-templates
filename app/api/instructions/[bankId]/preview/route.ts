import { NextRequest, NextResponse } from 'next/server';
import { getBankData } from '@/lib/bank-data';
import { renderTemplate } from '@/lib/template-engine';

// Preview endpoint uses the same logic as the main endpoint
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ bankId: string }> }
) {
  try {
    const { bankId } = await params;
    
    const bankData = await getBankData(bankId);
    
    if (!bankData) {
      return NextResponse.json(
        { error: 'Bank not found' },
        { status: 404 }
      );
    }

    const requestedVariant = request.nextUrl.searchParams.get('variant');
    const candidateVariant = requestedVariant || bankData.defaultVariant || null;
    const renderedMarkdown = await renderTemplate(bankData, candidateVariant || undefined);

    const availableVariants = bankData.languageVariants
      ? Object.entries(bankData.languageVariants).map(([code, value]) => ({
          code,
          name: value.name || code,
        }))
      : [];

    return NextResponse.json({
      bankId,
      bankName: bankData.bankName,
      renderedMarkdown,
      availableVariants,
      defaultVariant: bankData.defaultVariant || null,
      selectedVariant: candidateVariant,
    });
  } catch (error) {
    console.error('Error rendering preview:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

