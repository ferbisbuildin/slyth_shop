import TrackingView from '@/components/TrackingView';

export const metadata = {
  title: 'Track Your Order | Slyth',
  description: 'Track a Slyth order with your tracking number.',
};

export default async function TrackPage({ searchParams }) {
  const params = await searchParams;
  return <TrackingView initialTrackingNum={params?.id ?? ''} />;
}
