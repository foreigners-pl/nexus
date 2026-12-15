import { ReviewClient } from './ReviewClient'

export default async function PaymentReviewPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  return <ReviewClient suggestionId={id} />
}
