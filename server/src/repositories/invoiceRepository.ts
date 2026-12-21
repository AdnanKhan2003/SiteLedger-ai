import Invoice, { REVENUE_STATUSES } from '../models/Invoice';
import { saveChanges } from '../lib/saveChanges';
import { sumTotalAmount } from './sumTotalAmount';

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

export const sumRevenue = ({ since, groupBy }: { since?: Date; groupBy?: 'project' }) =>
    sumTotalAmount(
        Invoice,
        {
            status: { $in: REVENUE_STATUSES },
            ...(since && { date: { $gte: since } }),
            ...(groupBy === 'project' && { project: { $exists: true, $ne: null } }),
        },
        groupBy ? `$${groupBy}` : null
    );

export const listRevenueInvoices = () =>
    Invoice.find({ status: { $in: REVENUE_STATUSES } }, 'totalAmount date project').lean();
