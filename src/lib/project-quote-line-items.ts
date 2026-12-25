export type ProjectQuoteLineItemInput = {
  description: string;
  quantity: number | string;
  unitPrice: number | string;
};

export type ProjectQuoteLineItem = {
  description: string;
  quantity: number;
  unit_price: number;
};

export function normalizeProjectQuoteLineItems(input: ProjectQuoteLineItemInput[]): {
  items: ProjectQuoteLineItem[];
  total: number;
} {
  if (!Array.isArray(input) || input.length < 1 || input.length > 30) {
    throw new Error("Add between 1 and 30 quote items.");
  }

  const items = input.map((item, index) => {
    const description = item.description.trim();
    const quantity = Number(item.quantity);
    const unit_price = Number(item.unitPrice);
    if (!description || description.length > 180) {
      throw new Error(`Quote item ${index + 1} needs a description of 1–180 characters.`);
    }
    if (!Number.isSafeInteger(quantity) || quantity < 1 || quantity > 100000) {
      throw new Error(`Quote item ${index + 1} needs a whole-number quantity between 1 and 100,000.`);
    }
    if (!Number.isSafeInteger(unit_price) || unit_price < 1 || unit_price > 100000000) {
      throw new Error(`Quote item ${index + 1} needs a whole-number rate greater than zero.`);
    }
    return { description, quantity, unit_price };
  });

  const total = items.reduce((sum, item) => sum + item.quantity * item.unit_price, 0);
  if (!Number.isSafeInteger(total) || total <= 0 || total > 1000000000) {
    throw new Error("The quote total is outside the supported range.");
  }
  return { items, total };
}
