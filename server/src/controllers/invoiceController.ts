import { Request, Response } from 'express';
import * as invoiceService from '../services/invoiceService';
import { apiResponse } from '../lib/respond';
import { requestBody } from '../lib/validate';
import { CREATED } from '../constants/http';

export const createInvoice = async (req: Request, res: Response) => {
    apiResponse(res, await invoiceService.createInvoice(requestBody(req.body)), 'Invoice created successfully', CREATED);
};

export const getInvoices = async (req: Request, res: Response) => {
    apiResponse(res, await invoiceService.listInvoices(), 'Invoices fetched successfully');
};

export const getInvoiceById = async (req: Request<{ id: string }>, res: Response) => {
    apiResponse(res, await invoiceService.getInvoice(req.params.id));
};

export const updateInvoice = async (req: Request<{ id: string }>, res: Response) => {
    apiResponse(res, await invoiceService.updateInvoice(req.params.id, requestBody(req.body)), 'Invoice updated successfully');
};

export const deleteInvoice = async (req: Request<{ id: string }>, res: Response) => {
    await invoiceService.deleteInvoice(req.params.id);
    apiResponse(res, null, 'Invoice deleted successfully');
};
