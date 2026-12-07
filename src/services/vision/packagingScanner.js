import { formatDateISO, addDays } from '../../core/utils/date';

/**
 * Food packaging & expiration label scanner (mock implementation).
 * Reads a product photo and returns item details plus expiration date.
 * A real implementation would call an OCR/vision API.
 */
export const PackagingScanner = {
  /**
   * @param {string} imageUri - local image URI
   * @returns {Promise<Partial<import('../../core/types').PantryItem>>}
   */
  async scan(imageUri) {
    return new Promise((resolve) => {
      setTimeout(() => {
        resolve(generateMockPackagingResult());
      }, 1000);
    });
  },
};

function generateMockPackagingResult() {
  const today = new Date();
  const products = [
    { name: 'Greek Yogurt', quantity: 500, unit: 'g', storageLocation: 'fridge' },
    { name: 'Whole Wheat Bread', quantity: 1, unit: 'pcs', storageLocation: 'pantry' },
    { name: 'Almond Milk', quantity: 1, unit: 'l', storageLocation: 'fridge' },
    { name: 'Cheddar Cheese', quantity: 200, unit: 'g', storageLocation: 'fridge' },
  ];
  const pick = products[Math.floor(Math.random() * products.length)];
  return {
    ...pick,
    expirationDate: formatDateISO(addDays(today, Math.floor(Math.random() * 10) + 3)),
  };
}
