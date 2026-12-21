import { Request, Response } from 'express';
import Invoice from '../models/Invoice';
import { apiError, apiResponse } from '../lib/respond';
import { clearAnalyticsCache } from '../lib/redis';
import { saveChanges } from '../lib/saveChanges';
import { withTotals } from '../lib/totals';
import logger from '../lib/logger';
import { CREATED, NOT_FOUND, CONFLICT } from '../constants/http';

const assertNumberIsFree = async (invoiceNumber: unknown, exceptId?: string) => {
    if (!invoiceNumber) return;
    const filter = exceptId ? { invoiceNumber, _id: { $ne: exceptId } } : { invoiceNumber };
    if (await Invoice.exists(filter)) throw apiError(CONFLICT, `Invoice number ${invoiceNumber} already exists`);
};

export const createInvoice = async (req: Request, res: Response) => {
    await assertNumberIsFree(req.body.invoiceNumber);
    const saved = await Invoice.create(withTotals(req.body, 'rate'));
    await clearAnalyticsCache();
    logger.info('Invoice created', { invoiceId: saved._id.toString(), invoiceNumber: saved.invoiceNumber });
    apiResponse(res, saved, "Invoice created successfully", CREATED);
};

export const getInvoices = async (req: Request, res: Response) => {
    const invoices = await Invoice.find().populate('project', 'name').sort({ createdAt: -1 });
    logger.debug('Invoices fetched', { count: invoices.length });
    apiResponse(res, invoices, "Invoices fetched successfully");
};

export const getInvoiceById = async (req: Request, res: Response) => {
    const invoice = await Invoice.findById(req.params.id).populate('project', 'name');
    if (!invoice) throw apiError(NOT_FOUND, 'Invoice not found');
    logger.debug('Invoice fetched by id', { invoiceId: req.params.id });
    apiResponse(res, invoice);
};

export const updateInvoice = async (req: Request, res: Response) => {
    const invoice = await Invoice.findById(req.params.id);
    if (!invoice) throw apiError(NOT_FOUND, 'Invoice not found');

    await assertNumberIsFree(req.body.invoiceNumber, invoice.id);
    await saveChanges(invoice, withTotals(req.body, 'rate'));
    await clearAnalyticsCache();
    logger.info('Invoice updated', { invoiceId: req.params.id });
    apiResponse(res, invoice, "Invoice updated successfully");
};

export const deleteInvoice = async (req: Request, res: Response) => {
    const invoice = await Invoice.findByIdAndDelete(req.params.id);
    if (!invoice) throw apiError(NOT_FOUND, 'Invoice not found');
    await clearAnalyticsCache();
    logger.info('Invoice deleted', { invoiceId: req.params.id });
    apiResponse(res, null, 'Invoice deleted successfully');
};
