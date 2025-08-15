/**
 * Utility functions for generating clean, readable document IDs in Firebase
 * for the iPrayUST app collections (JavaScript version for Node.js scripts)
 */

/**
 * Converts a string to a clean document ID format
 * - Lowercase only
 * - Replace spaces with hyphens
 * - Remove special characters
 * - Keep descriptive but concise
 */
function sanitizeForDocumentId(text) {
  return text
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, '') // Remove special characters except spaces and hyphens
    .replace(/\s+/g, '-') // Replace spaces with hyphens
    .replace(/-+/g, '-') // Replace multiple hyphens with single hyphen
    .replace(/^-|-$/g, '') // Remove leading/trailing hyphens
}

/**
 * Generate a clean document ID for prayers
 * Format: category-prefix-prayer-title or just prayer-title
 */
function generatePrayerDocumentId(title, category) {
  const cleanTitle = sanitizeForDocumentId(title)
  
  if (category) {
    const cleanCategory = sanitizeForDocumentId(category)
    // Only add category prefix if it's not already in the title
    if (!cleanTitle.includes(cleanCategory)) {
      return `${cleanCategory}-${cleanTitle}`
    }
  }
  
  return cleanTitle
}

/**
 * Generate a clean document ID for prayer categories
 * Format: category-name-prayers
 */
function generateCategoryDocumentId(title) {
  const cleanTitle = sanitizeForDocumentId(title)
  
  // Add 'prayers' suffix if not already present
  if (!cleanTitle.includes('prayer')) {
    return `${cleanTitle}-prayers`
  }
  
  return cleanTitle
}

/**
 * Generate a clean document ID for suggested prayers
 * Format: timecontext-prayer-title or prayer-title-suggestion
 */
function generateSuggestedPrayerDocumentId(title, timeContext) {
  const cleanTitle = sanitizeForDocumentId(title)
  
  if (timeContext) {
    const cleanTimeContext = sanitizeForDocumentId(timeContext)
    return `${cleanTimeContext}-${cleanTitle}`
  }
  
  return `${cleanTitle}-suggestion`
}

/**
 * Generate clean document ID for user-related documents
 * Format: user-type-userId
 */
function generateUserDocumentId(userId, type) {
  const cleanUserId = sanitizeForDocumentId(userId)
  return `user-${type}-${cleanUserId}`
}

/**
 * Check if a document ID follows the clean naming convention
 */
function isCleanDocumentId(id) {
  // Clean IDs should only contain lowercase letters, numbers, and hyphens
  // Should not start or end with hyphen
  // Should not have consecutive hyphens
  const cleanIdPattern = /^[a-z0-9]+(-[a-z0-9]+)*$/
  return cleanIdPattern.test(id)
}

/**
 * Convert a jumbled document ID to a clean one using fallback name
 * This is useful for migration purposes
 */
function cleanExistingDocumentId(jumbledId, fallbackName) {
  // If the ID is already clean, return it
  if (isCleanDocumentId(jumbledId)) {
    return jumbledId
  }
  
  // Use the fallback name to generate a clean ID
  return sanitizeForDocumentId(fallbackName)
}

/**
 * Generate a unique document ID by appending a number if needed
 * This helps avoid conflicts during migration
 */
function generateUniqueDocumentId(baseId, existingIds) {
  let uniqueId = baseId
  let counter = 1
  
  while (existingIds.includes(uniqueId)) {
    uniqueId = `${baseId}-${counter}`
    counter++
  }
  
  return uniqueId
}

/**
 * Validate document ID according to Firebase rules
 * Firebase document IDs must be valid UTF-8 characters
 * Cannot contain forward slashes
 * Cannot be solely composed of periods
 * Cannot exceed 1500 bytes
 */
function validateFirebaseDocumentId(id) {
  if (!id || id.trim().length === 0) {
    return { valid: false, error: 'Document ID cannot be empty' }
  }
  
  if (id.includes('/')) {
    return { valid: false, error: 'Document ID cannot contain forward slashes' }
  }
  
  if (/^\.+$/.test(id)) {
    return { valid: false, error: 'Document ID cannot be solely composed of periods' }
  }
  
  if (Buffer.byteLength(id, 'utf8') > 1500) {
    return { valid: false, error: 'Document ID cannot exceed 1500 bytes' }
  }
  
  return { valid: true }
}

module.exports = {
  sanitizeForDocumentId,
  generatePrayerDocumentId,
  generateCategoryDocumentId,
  generateSuggestedPrayerDocumentId,
  generateUserDocumentId,
  isCleanDocumentId,
  cleanExistingDocumentId,
  generateUniqueDocumentId,
  validateFirebaseDocumentId
}