import { Model } from 'mongoose';

export type AmountTotal = { _id: unknown; total: number };

export const sumTotalAmount = (model: Model<any>, match: Record<string, unknown>, groupBy: string | null) =>
    model.aggregate<AmountTotal>([
        { $match: match },
        { $group: { _id: groupBy, total: { $sum: '$totalAmount' } } },
    ]);
