import { Request, Response } from 'express';
import Invoice from '../models/Invoice';
import { apiError, apiResponse } from '../lib/respond';
import { clearAnalyticsCache } from '../lib/redis';
import logger from '../lib/logger';

export const createInvoice = async (req: Request, res: Response) => {
    const invoice = new Invoice(req.body);
    const saved = await invoice.save();
    await clearAnalyticsCache();
    logger.info('Invoice created', { invoiceId: saved._id.toString(), invoiceNumber: saved.invoiceNumber });
    apiResponse(res, saved, "Invoice created successfully", 201);
};

export const getInvoices = async (req: Request, res: Response) => {
    const invoices = await Invoice.find().populate('project', 'name').sort({ createdAt: -1 });
    logger.debug('Invoices fetched', { count: invoices.length });
    apiResponse(res, invoices, "Invoices fetched successfully");
};

export const getInvoiceById = async (req: Request, res: Response) => {
    const invoice = await Invoice.findById(req.params.id).populate('project', 'name');
    if (!invoice) throw apiError(404, 'Invoice not found');
    logger.debug('Invoice fetched by id', { invoiceId: req.params.id });
    apiResponse(res, invoice);
};

export const updateInvoice = async (req: Request, res: Response) => {
    const invoice = await Invoice.findByIdAndUpdate(req.params.id, req.body, { new: true });
    if (!invoice) throw apiError(404, 'Invoice not found');
    await clearAnalyticsCache();
    logger.info('Invoice updated', { invoiceId: req.params.id });
    apiResponse(res, invoice, "Invoice updated successfully");
};

export const deleteInvoice = async (req: Request, res: Response) => {
    const invoice = await Invoice.findByIdAndDelete(req.params.id);
    if (!invoice) throw apiError(404, 'Invoice not found');
    await clearAnalyticsCache();
    logger.info('Invoice deleted', { invoiceId: req.params.id });
    apiResponse(res, null, 'Invoice deleted successfully');
};
