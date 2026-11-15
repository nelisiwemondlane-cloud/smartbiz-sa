import { db } from '../drizzle';
import the invoices from '../drizzle/schema';

export async function getInvoiceSummary() {
  try {
    return await db.select().from(invoices);
  } catch (error) {
    console.error('Error fetching invoices', error);
    return [];
  }
}
