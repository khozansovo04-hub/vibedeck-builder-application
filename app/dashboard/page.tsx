import DashboardStudio from '@/components/dashboard-studio'

export default async function DashboardPage({ searchParams }: { searchParams: Promise<{ purchase?: string; upgraded?: string }> }) {
  const query = await searchParams
  const purchasePlan: 'pro' | 'agency' | undefined = query.purchase === 'pro' || query.purchase === 'agency' ? query.purchase : undefined
  const purchaseComplete = query.upgraded === 'true'

  return <DashboardStudio purchasePlan={purchasePlan} purchaseComplete={purchaseComplete} />
}
