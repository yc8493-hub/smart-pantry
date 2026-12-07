/**
 * JSDoc type definitions for the Smart Pantry data models.
 * These types are documented only; the runtime code is JavaScript.
 */

/**
 * @typedef {Object} PantryItem
 * @property {string} id
 * @property {string} name
 * @property {number} quantity
 * @property {string} unit
 * @property {string} storageLocation
 * @property {string} expirationDate - ISO date string YYYY-MM-DD
 * @property {string} addedAt - ISO timestamp
 * @property {string} updatedAt - ISO timestamp
 */

/**
 * @typedef {Object} NutritionEntry
 * @property {string} id
 * @property {string} foodName
 * @property {number} quantity
 * @property {string} unit
 * @property {number} calories
 * @property {number} protein
 * @property {number} carbs
 * @property {number} fat
 * @property {string} loggedAt - ISO timestamp
 * @property {string} dateKey - ISO date string YYYY-MM-DD
 * @property {boolean} confirmed
 */

/**
 * @typedef {Object} MacroGoals
 * @property {number} calories
 * @property {number} protein
 * @property {number} carbs
 * @property {number} fat
 */

/**
 * @typedef {Object} MealRecommendation
 * @property {string} id
 * @property {string} title
 * @property {string[]} ingredients
 * @property {number} calories
 * @property {string} rationale
 */
