'use server';

import { saveCustomer, type SaveCustomerInput } from '@/lib/server/admin/customers';
import { runWrite, revalidateAdmin, type ActionResult } from '@/lib/server/admin/action-helpers';

/**
 * Server Actions for the Customers admin — gated on `customers.manage` (the
 * service-role data layer bypasses RLS, so authorization lives HERE). Email is the
 * immutable key; only contact + notes are editable.
 */

const LIST = '/admin/customers';

export async function saveCustomerAction(input: SaveCustomerInput): Promise<ActionResult> {
  return runWrite('customers.manage', async () => {
    if (!input.id) throw new Error('Missing customer id.');
    await saveCustomer(input);
    revalidateAdmin(LIST, `${LIST}/${input.id}`);
    return { id: input.id };
  });
}
