import { useState } from 'react';

export type LineItem = { id: number; quantity: number | string; amount: number; [key: string]: any };

export function useLineItems(priceKey: 'rate' | 'price', blank: Record<string, unknown>, initial: LineItem[] = []) {
    const [items, setItems] = useState<LineItem[]>(initial);

    const updateItem = (id: number, field: string, value: unknown) =>
        setItems((prev) =>
            prev.map((item) => {
                if (item.id !== id) return item;
                const updated = { ...item, [field]: value };
                updated.amount = (Number(updated.quantity) || 0) * (Number(updated[priceKey]) || 0);
                return updated;
            })
        );

    const addItem = () =>
        setItems((prev) => [
            ...prev,
            { ...blank, id: prev.reduce((max, item) => Math.max(max, item.id), 0) + 1, quantity: 1, [priceKey]: 0, amount: 0 },
        ]);

    const removeItem = (id: number) => setItems((prev) => prev.filter((item) => item.id !== id));

    const calculateTotal = () => items.reduce((sum, item) => sum + (Number(item.amount) || 0), 0);

    return { items, setItems, updateItem, addItem, removeItem, calculateTotal };
}
