import Invoice from '../models/Invoice';
import { apiError } from '../lib/respond';
import { clearAnalyticsCache } from '../lib/redis';
import { saveChanges } from '../lib/saveChanges';
import { withTotals } from '../lib/totals';
import logger from '../lib/logger';
import { NOT_FOUND, CONFLICT } from '../constants/http';

const assertNumberIsFree = async (invoiceNumber: unknown, exceptId?: string) => {
    if (!invoiceNumber) return;
    const filter = exceptId ? { invoiceNumber, _id: { $ne: exceptId } } : { invoiceNumber };
    if (await Invoice.exists(filter)) throw apiError(CONFLICT, `Invoice number ${invoiceNumber} already exists`);
};

export const createInvoice = async (input: Record<string, unknown>) => {
    await assertNumberIsFree(input.invoiceNumber);
    const invoice = await Invoice.create(withTotals(input, 'rate'));
    await clearAnalyticsCache();
    logger.info('Invoice created', { invoiceId: invoice._id.toString(), invoiceNumber: invoice.invoiceNumber });
    return invoice;
};

export const listInvoices = async () => {
    const invoices = await Invoice.find().populate('project', 'name').sort({ createdAt: -1 });
    logger.debug('Invoices fetched', { count: invoices.length });
    return invoices;
};

export const getInvoice = async (id: string) => {
    const invoice = await Invoice.findById(id).populate('project', 'name');
    if (!invoice) throw apiError(NOT_FOUND, 'Invoice not found');
    logger.debug('Invoice fetched by id', { invoiceId: id });
    return invoice;
};

export const updateInvoice = async (id: string, changes: Record<string, unknown>) => {
    const invoice = await Invoice.findById(id);
    if (!invoice) throw apiError(NOT_FOUND, 'Invoice not found');

    await assertNumberIsFree(changes.invoiceNumber, invoice.id);
    await saveChanges(invoice, withTotals(changes, 'rate'));
    await clearAnalyticsCache();
    logger.info('Invoice updated', { invoiceId: id });
    return invoice;
};

export const deleteInvoice = async (id: string) => {
    const invoice = await Invoice.findByIdAndDelete(id);
    if (!invoice) throw apiError(NOT_FOUND, 'Invoice not found');
    await clearAnalyticsCache();
    logger.info('Invoice deleted', { invoiceId: id });
};
