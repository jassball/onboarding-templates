import { NextRequest, NextResponse } from 'next/server';
import { updateBankData, getBankData } from '@/lib/bank-data';
import { BankData } from '@/lib/template-engine';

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

    return NextResponse.json(bankData);
  } catch (error) {
    console.error('Error fetching bank data:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ bankId: string }> }
) {
  try {
    const { bankId } = await params;
    const body = await request.json();

    // Validate required fields
    if (!body.bankName || !body.activationMethod) {
      return NextResponse.json(
        { error: 'Missing required fields: bankName and activationMethod are required' },
        { status: 400 }
      );
    }

    const bankData: BankData = {
      bankName: body.bankName,
      serviceTypes: {
        supportsInpayments: body.serviceTypes?.supportsInpayments ?? false,
        supportsPayments: body.serviceTypes?.supportsPayments ?? false,
        supportsBoth: body.serviceTypes?.supportsBoth ?? false,
        supportsBankReconciliation: body.serviceTypes?.supportsBankReconciliation ?? false,
      },
      activationMethod: body.activationMethod,
      activationUrl: body.activationUrl || null,
      activationLinkText: body.activationLinkText || null,
      conditionalPaths: body.conditionalPaths || null,
      requiredInfo: body.requiredInfo || null,
      supportEmail: body.supportEmail || null,
      additionalNotes: body.additionalNotes || [],
      connector: body.connector || null,
      country: body.country || null,
      bic: body.bic || null,
      languageVariants: body.languageVariants || null,
      defaultVariant: body.defaultVariant || null,
    };

    await updateBankData(bankId, bankData);

    return NextResponse.json({
      success: true,
      bankId,
      message: 'Bank data updated successfully',
    });
  } catch (error) {
    console.error('Error updating bank data:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

