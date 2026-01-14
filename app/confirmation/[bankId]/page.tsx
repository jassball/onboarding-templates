import ConfirmationPage from '@/components/ConfirmationPage';

export default async function ConfirmationPageRoute({
  params,
}: {
  params: Promise<{ bankId: string }>;
}) {
  const { bankId } = await params;
  return <ConfirmationPage bankId={bankId} />;
}

