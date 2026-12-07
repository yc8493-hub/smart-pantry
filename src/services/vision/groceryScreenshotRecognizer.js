import { formatDateISO, addDays } from '../../core/utils/date';

/**
 * Grocery screenshot recognizer (mock implementation).
 * Extracts pantry items from a receipt or grocery-list screenshot.
 * A real implementation would call an OCR/vision API.
 */
export const GroceryScreenshotRecognizer = {
  /**
   * @param {string} imageUri - local image URI
   * @returns {Promise<Partial<import('../../core/types').PantryItem>[]>}
   */
  async recognize(imageUri) {
    return new Promise((resolve) => {
      setTimeout(() => {
        resolve(generateMockItemsFromScreenshot());
      }, 1200);
    });
  },
};

function generateMockItemsFromScreenshot() {
  const today = new Date();
  return [
    { name: 'Milk', quantity: 1, unit: 'l', storageLocation: 'fridge', expirationDate: formatDateISO(addDays(today, 7)) },
    { name: 'Eggs', quantity: 12, unit: 'pcs', storageLocation: 'fridge', expirationDate: formatDateISO(addDays(today, 14)) },
    { name: 'Spinach', quantity: 200, unit: 'g', storageLocation: 'fridge', expirationDate: formatDateISO(addDays(today, 5)) },
    { name: 'Chicken Breast', quantity: 500, unit: 'g', storageLocation: 'fridge', expirationDate: formatDateISO(addDays(today, 3)) },
    { name: 'Bananas', quantity: 6, unit: 'pcs', storageLocation: 'counter', expirationDate: formatDateISO(addDays(today, 5)) },
  ];
}
