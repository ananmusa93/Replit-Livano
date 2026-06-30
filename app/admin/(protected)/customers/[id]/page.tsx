import { notFound } from 'next/navigation';
import { requireCapability } from '@/lib/auth/admin';
import { hasCapability } from '@/lib/config/permissions';
import { getCustomerForAdmin } from '@/lib/server/admin/customers';
import { getCustomerWishlist } from '@/lib/server/admin/wishlists';
import { CustomerDetail } from '@/components/admin/customer-detail';

export const dynamic = 'force-dynamic';

export default async function CustomerDetailPage({ params }: { params: { id: string } }) {
  const { profile } = await requireCapability('customers.view');
  const canManage = hasCapability(profile.role, 'customers.manage');
  const [customer, wishlist] = await Promise.all([
    getCustomerForAdmin(params.id),
    getCustomerWishlist(params.id),
  ]);
  if (!customer) notFound();
  return <CustomerDetail customer={customer} canManage={canManage} wishlist={wishlist} />;
}
