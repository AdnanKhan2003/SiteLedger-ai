import * as invoiceRepository from '../repositories/invoiceRepository';
import { domainError } from '../lib/errors';
import { clearAnalyticsCache } from '../lib/redis';
import { withTotals } from '../lib/totals';
import logger from '../lib/logger';

type InvoiceInput = Record<string, unknown>;

const assertNumberIsFree = async (invoiceNumber: unknown, exceptId?: string) => {
    if (!invoiceNumber) return;
    if (await invoiceRepository.isInvoiceNumberTaken(String(invoiceNumber), exceptId)) {
        throw domainError('conflict', `Invoice number ${invoiceNumber} already exists`);
    }
};

export const createInvoice = async (input: InvoiceInput) => {
    await assertNumberIsFree(input.invoiceNumber);
    const invoice = await invoiceRepository.createInvoice(withTotals(input, 'rate'));
    await clearAnalyticsCache();
    logger.info('Invoice created', { invoiceId: invoice._id.toString(), invoiceNumber: invoice.invoiceNumber });
    return invoice;
};

export const listInvoices = async () => {
    const invoices = await invoiceRepository.listInvoices();
    logger.debug('Invoices fetched', { count: invoices.length });
    return invoices;
};

export const getInvoice = async (id: string) => {
    const invoice = await invoiceRepository.findInvoiceById(id);
    if (!invoice) throw domainError('not_found', 'Invoice not found');
    logger.debug('Invoice fetched by id', { invoiceId: id });
    return invoice;
};

export const updateInvoice = async (id: string, changes: InvoiceInput) => {
    const invoice = await invoiceRepository.findInvoiceForUpdate(id);
    if (!invoice) throw domainError('not_found', 'Invoice not found');

    await assertNumberIsFree(changes.invoiceNumber, invoice.id);
    await invoiceRepository.updateInvoice(invoice, withTotals(changes, 'rate'));
    await clearAnalyticsCache();
    logger.info('Invoice updated', { invoiceId: id });
    return invoice;
};

export const deleteInvoice = async (id: string) => {
    const invoice = await invoiceRepository.deleteInvoice(id);
    if (!invoice) throw domainError('not_found', 'Invoice not found');
    await clearAnalyticsCache();
    logger.info('Invoice deleted', { invoiceId: id });
};
