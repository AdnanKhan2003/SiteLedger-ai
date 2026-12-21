import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';

export const COMPANY = {
    name: 'SideLedger Construction',
    address: '123 Business Park, Mumbai, India',
    email: 'accounts@sideledger.com',
    phone: '+91 98765 43210',
};

type Line = string | number | false | null | undefined;

type PdfSpec = {
    title: string;
    fromName: string;
    fromLines: Line[];
    meta: Line[];
    billToName: string;
    billToLines: Line[];
    columns: string[];
    rows: (string | number)[][];
    total: number;
    fileName: string;
};

export type InvoicePdfData = {
    companyName: string;
    companyAddress?: string;
    companyEmail?: string;
    companyPhone?: string;
    invoiceNumber: string;
    date: string;
    dueDate?: string;
    clientName: string;
    clientAddress?: string;
    clientEmail?: string;
    items: { description: string; quantity: number | string; rate: number | string; amount: number }[];
    totalAmount: number;
};

export type ExpensePdfData = {
    vendor?: string;
    vendorAddress?: string;
    invoiceNumber?: string;
    invoiceDate?: string;
    category?: string;
    items?: { name?: string; quantity: number | string; price: number | string; amount: number }[];
    totalAmount: number;
};

const money = (value: unknown) => `₹${(Number(value) || 0).toFixed(2)}`;
const formatDate = (value?: string) => (value ? new Date(value).toLocaleDateString() : '');
const present = (lines: Line[]) => lines.filter((line): line is string | number => Boolean(line)).map(String);

const renderPdf = (spec: PdfSpec) => {
    const doc = new jsPDF();

    doc.setFontSize(22);
    doc.text(spec.fromName, 20, 20);
    doc.setFontSize(10);
    present(spec.fromLines).forEach((line, i) => doc.text(line, 20, 30 + i * 5));

    doc.setFontSize(16);
    doc.text(spec.title, 140, 20);
    doc.setFontSize(10);
    present(spec.meta).forEach((line, i) => doc.text(line, 140, 30 + i * 5));

    doc.text('Bill To:', 20, 50);
    doc.setFontSize(12);
    doc.text(spec.billToName, 20, 55);
    doc.setFontSize(10);
    present(spec.billToLines).forEach((line, i) => doc.text(line, 20, 60 + i * 5));

    autoTable(doc, {
        head: [spec.columns],
        body: spec.rows,
        startY: 75,
        theme: 'grid',
        headStyles: { fillColor: [66, 66, 66] },
    });

    const finalY = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 10;
    doc.setFontSize(12);
    doc.text(`Total: ${money(spec.total)}`, 140, finalY);

    doc.save(spec.fileName);
};

export const downloadInvoicePdf = (invoice: InvoicePdfData) =>
    renderPdf({
        title: 'INVOICE',
        fromName: invoice.companyName,
        fromLines: [invoice.companyAddress, present([invoice.companyEmail, invoice.companyPhone]).join(' | ')],
        meta: [
            `Invoice #: ${invoice.invoiceNumber}`,
            `Date: ${formatDate(invoice.date)}`,
            invoice.dueDate && `Due Date: ${formatDate(invoice.dueDate)}`,
        ],
        billToName: invoice.clientName,
        billToLines: [invoice.clientAddress, invoice.clientEmail],
        columns: ['Description', 'Quantity', 'Rate', 'Amount'],
        rows: invoice.items.map((item) => [item.description, item.quantity, money(item.rate), money(item.amount)]),
        total: invoice.totalAmount,
        fileName: `${invoice.invoiceNumber || 'invoice'}.pdf`,
    });

export const downloadExpensePdf = (expense: ExpensePdfData, billTo = { name: COMPANY.name, address: COMPANY.address }) => {
    const items = expense.items?.length
        ? expense.items
        : [{ name: expense.category, quantity: 1, price: expense.totalAmount, amount: expense.totalAmount }];

    renderPdf({
        title: 'INVOICE (RECEIVED)',
        fromName: expense.vendor || 'Vendor',
        fromLines: [expense.vendorAddress],
        meta: [
            `Invoice #: ${expense.invoiceNumber || 'N/A'}`,
            `Date: ${formatDate(expense.invoiceDate)}`,
            expense.category && `Category: ${expense.category}`,
        ],
        billToName: billTo.name,
        billToLines: [billTo.address],
        columns: ['Item', 'Quantity', 'Price', 'Amount'],
        rows: items.map((item) => [item.name || 'Item', item.quantity, money(item.price), money(item.amount)]),
        total: expense.totalAmount,
        fileName: `Expense_${expense.invoiceNumber || 'draft'}.pdf`,
    });
};
