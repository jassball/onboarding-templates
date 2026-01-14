import { NextRequest, NextResponse } from 'next/server';
import { getBankData } from '@/lib/bank-data';
import { renderTemplate } from '@/lib/template-engine';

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

    const variant = request.nextUrl.searchParams.get('variant');
    const renderedMarkdown = await renderTemplate(bankData, variant || undefined);

    return NextResponse.json({
      bankId,
      bankName: bankData.bankName,
      renderedMarkdown,
    });
  } catch (error) {
    console.error('Error rendering instructions:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

