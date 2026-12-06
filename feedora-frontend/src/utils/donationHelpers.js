export const EDITABLE_DONATION_STATUSES = new Set(['available', 'requested'])

export function isDonationEditable(status) {
  return EDITABLE_DONATION_STATUSES.has(status)
}

export const FOOD_CATEGORIES = [
  'Cooked Meals',
  'Bakery & Bread',
  'Fresh Produce',
  'Dairy & Refrigerated',
  'Packaged & Dry Goods',
  'Beverages',
  'Mixed Surplus',
]

export const QUANTITY_UNITS = ['kg', 'meals', 'portions', 'trays', 'boxes', 'liters']
