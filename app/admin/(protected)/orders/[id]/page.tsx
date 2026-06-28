import { notFound } from 'next/navigation';
import { requireCapability } from '@/lib/auth/admin';
import { hasCapability } from '@/lib/config/permissions';
import { getOrderForAdmin } from '@/lib/server/admin/orders';
import { OrderDetail } from '@/components/admin/order-detail';

export const dynamic = 'force-dynamic';

export default async function OrderDetailPage({ params }: { params: { id: string } }) {
  const { profile } = await requireCapability('orders.view');
  const canManage = hasCapability(profile.role, 'orders.manage');
  const order = await getOrderForAdmin(params.id);
  if (!order) notFound();
  return <OrderDetail order={order} canManage={canManage} />;
}
