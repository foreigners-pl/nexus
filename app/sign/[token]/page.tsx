import { getSigningPageData } from '@/app/actions/agreements'
import { SigningFlow } from './SigningFlow'

interface SignPageProps {
  params: Promise<{ token: string }>
}

export default async function SignPage({ params }: SignPageProps) {
  const { token } = await params
  const data = await getSigningPageData(token)

  if (!data) {
    return (
      <div className="min-h-screen bg-[#f3f4f1] text-gray-900 flex items-center justify-center px-4">
        <div className="text-center">
          <h1 className="text-xl font-semibold text-gray-900">Link not found</h1>
          <p className="text-sm text-gray-600 mt-2">
            This agreement link is invalid or has expired. Please contact Foreigners.pl for a new one.
          </p>
        </div>
      </div>
    )
  }

  if (!data.templateHtml && !data.customDocumentUrl) {
    return (
      <div className="min-h-screen bg-[#f3f4f1] text-gray-900 flex items-center justify-center px-4">
        <div className="text-center max-w-md">
          <h1 className="text-xl font-semibold text-gray-900">Agreement not ready yet</h1>
          <p className="text-sm text-gray-600 mt-2">
            Foreigners.pl is still preparing this agreement. Please use the newest link you received or contact the team.
          </p>
        </div>
      </div>
    )
  }

  return <SigningFlow token={token} data={data} />
}
