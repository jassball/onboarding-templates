import Link from 'next/link';

export default function HomePage() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50">
      <div className="max-w-md w-full bg-white rounded-lg shadow-lg p-8">
        <h1 className="text-3xl font-bold mb-6 text-center">
          Bank Onboarding Instructions
        </h1>
        <div className="space-y-4">
          <Link
            href="/admin"
            className="block w-full px-6 py-3 bg-blue-500 text-white rounded-md hover:bg-blue-600 text-center font-medium"
          >
            Admin Interface
          </Link>
          <div className="text-center text-gray-600">or</div>
          <div className="text-sm text-gray-600 text-center">
            Access confirmation page at:{' '}
            <code className="bg-gray-100 px-2 py-1 rounded">
              /confirmation/[bankId]
            </code>
          </div>
          <div className="mt-4 text-xs text-gray-500 text-center">
            Example:{' '}
            <Link
              href="/confirmation/bn-bank"
              className="text-blue-500 hover:underline"
            >
              /confirmation/bn-bank
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}









