type LineItem = Record<string, unknown>;

const round2 = (value: number) => Math.round(value * 100) / 100;

export const withTotals = (body: Record<string, unknown>, priceKey: 'rate' | 'price') => {
    const { totalAmount, ...rest } = body;
    if (!Array.isArray(rest.items)) return rest;

    const items = (rest.items as LineItem[]).map((item) => ({
        ...item,
        amount: round2((Number(item.quantity) || 0) * (Number(item[priceKey]) || 0)),
    }));

    return { ...rest, items, totalAmount: round2(items.reduce((sum, item) => sum + item.amount, 0)) };
};
