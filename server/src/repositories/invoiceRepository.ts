import Invoice from '../models/Invoice';
import { saveChanges } from '../lib/saveChanges';

type Changes = Record<string, unknown>;

export const isInvoiceNumberTaken = async (invoiceNumber: string, exceptId?: string) =>
    Boolean(await Invoice.exists(exceptId ? { invoiceNumber, _id: { $ne: exceptId } } : { invoiceNumber }));

export const createInvoice = (data: Changes) => Invoice.create(data);

export const listInvoices = () => Invoice.find().populate('project', 'name').sort({ createdAt: -1 });

export const findInvoiceById = (id: string) => Invoice.findById(id).populate('project', 'name');

export const findInvoiceForUpdate = (id: string) => Invoice.findById(id);

export const updateInvoice = (invoice: Invoice, changes: Changes) => saveChanges(invoice, changes);

export const deleteInvoice = (id: string) => Invoice.findByIdAndDelete(id);

export const unlinkProject = (projectId: string) => Invoice.updateMany({ project: projectId }, { $unset: { project: 1 } });
