import { NextRequest, NextResponse } from 'next/server';
import { getAllBanks, bankExists, createBankData } from '@/lib/bank-data';
import { BankData } from '@/lib/template-engine';

export async function GET() {
  try {
    const banks = await getAllBanks();
    return NextResponse.json({ banks });
  } catch (error) {
    console.error('Error fetching banks:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

const normalizeBankId = (value: string) => {
  const normalized = value
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^\w\s-]/g, '')
    .trim()
    .toLowerCase()
    .replace(/[\s_]+/g, '-')
    .replace(/-+/g, '-');

  return normalized || `bank-${Date.now()}`;
};

const resolveUniqueBankId = async (baseId: string) => {
  let candidate = baseId;
  let suffix = 1;

  while (await bankExists(candidate)) {
    candidate = `${baseId}-${suffix}`;
    suffix += 1;
  }

  return candidate;
};

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const bankName = (body.bankName || '').trim();
    const activationMethod = body.activationMethod;

    if (!bankName || !activationMethod) {
      return NextResponse.json(
        { error: 'Missing required fields: bankName and activationMethod are required' },
        { status: 400 }
      );
    }

    const requestedId = (body.bankId || '').trim();    if (requestedId && (await bankExists(requestedId))) {
      return NextResponse.json(
        { error: `Bank with id "${requestedId}" already exists` },
        { status: 409 }
      );
    }

    const baseId = requestedId || normalizeBankId(bankName);
    const bankId = requestedId ? requestedId : await resolveUniqueBankId(baseId);

    const bankData: BankData = {
      bankName,
      serviceTypes: {
        supportsInpayments: Boolean(body.serviceTypes?.supportsInpayments),
        supportsPayments: Boolean(body.serviceTypes?.supportsPayments),
        supportsBoth: Boolean(body.serviceTypes?.supportsBoth),
        supportsBankReconciliation: Boolean(body.serviceTypes?.supportsBankReconciliation),
      },
      activationMethod,
      activationUrl: body.activationUrl || null,
      activationLinkText: body.activationLinkText || null,
      conditionalPaths: body.conditionalPaths || null,
      requiredInfo: body.requiredInfo || null,
      supportEmail: body.supportEmail || null,
      additionalNotes: Array.isArray(body.additionalNotes) ? body.additionalNotes : [],
      connector: body.connector || null,
      country: body.country || null,
      bic: body.bic || null,
      languageVariants: body.languageVariants || null,
      defaultVariant: body.defaultVariant || null,
    };

    await createBankData(bankId, bankData);

    return NextResponse.json({
      success: true,
      bankId,
      bankData,
    });
  } catch (error) {
    console.error('Error creating bank:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}