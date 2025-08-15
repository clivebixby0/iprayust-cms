/**
 * Utility functions for generating clean, readable document IDs in Firebase
 * for the iPrayUST app collections
 */

/**
 * Converts a string to a clean document ID format
 * - Lowercase only
 * - Replace spaces with hyphens
 * - Remove special characters
 * - Keep descriptive but concise
 */
export function sanitizeForDocumentId(text: string): string {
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
export function generatePrayerDocumentId(title: string, category?: string): string {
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
 * Format: category-name (same as title)
 */
export function generateCategoryDocumentId(title: string): string {
  const cleanTitle = sanitizeForDocumentId(title)
  
  // Return the clean title as-is, without any suffix
  return cleanTitle
}

/**
 * Generate a clean document ID for suggested prayers
 * Format: timecontext-prayer-title or prayer-title-suggestion
 */
export function generateSuggestedPrayerDocumentId(title: string, timeContext?: string): string {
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
export function generateUserDocumentId(userId: string, type: 'recent' | 'bookmarks' | 'stats'): string {
  const cleanUserId = sanitizeForDocumentId(userId)
  return `user-${type}-${cleanUserId}`
}

/**
 * Check if a document ID follows the clean naming convention
 */
export function isCleanDocumentId(id: string): boolean {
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
export function cleanExistingDocumentId(jumbledId: string, fallbackName: string): string {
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
export function generateUniqueDocumentId(baseId: string, existingIds: string[]): string {
  let uniqueId = baseId
  let counter = 1
  
  while (existingIds.includes(uniqueId)) {
    uniqueId = `${baseId}-${counter}`
    counter++
  }
  
  return uniqueId
}

/**
 * Batch generate clean IDs for multiple documents
 * Returns a map of old ID to new ID
 */
export function batchGenerateCleanIds(
  documents: Array<{ id: string; title: string; category?: string }>,
  type: 'prayer' | 'category' | 'suggested'
): Map<string, string> {
  const idMap = new Map<string, string>()
  const usedIds = new Set<string>()
  
  documents.forEach(doc => {
    let newId: string
    
    switch (type) {
      case 'prayer':
        newId = generatePrayerDocumentId(doc.title, doc.category)
        break
      case 'category':
        newId = generateCategoryDocumentId(doc.title)
        break
      case 'suggested':
        newId = generateSuggestedPrayerDocumentId(doc.title)
        break
      default:
        newId = sanitizeForDocumentId(doc.title)
    }
    
    // Ensure uniqueness
    const uniqueId = generateUniqueDocumentId(newId, Array.from(usedIds))
    usedIds.add(uniqueId)
    idMap.set(doc.id, uniqueId)
  })
  
  return idMap
}

/**
 * Validate document ID according to Firebase rules
 * Firebase document IDs must be valid UTF-8 characters
 * Cannot contain forward slashes
 * Cannot be solely composed of periods
 * Cannot exceed 1500 bytes
 */
export function validateFirebaseDocumentId(id: string): { valid: boolean; error?: string } {
  if (!id || id.trim().length === 0) {
    return { valid: false, error: 'Document ID cannot be empty' }
  }
  
  if (id.includes('/')) {
    return { valid: false, error: 'Document ID cannot contain forward slashes' }
  }
  
  if (/^\.+$/.test(id)) {
    return { valid: false, error: 'Document ID cannot be solely composed of periods' }
  }
  
  if (new Blob([id]).size > 1500) {
    return { valid: false, error: 'Document ID cannot exceed 1500 bytes' }
  }
  
  return { valid: true }
}

/**
 * Get suggested clean ID based on document data
 * This is a helper function for the CMS interface
 */
export function suggestCleanId(data: {
  title: string
  category?: string
  type: 'prayer' | 'category' | 'suggested'
  timeContext?: string
}): string {
  const { title, category, type, timeContext } = data
  
  switch (type) {
    case 'prayer':
      return generatePrayerDocumentId(title, category)
    case 'category':
      return generateCategoryDocumentId(title)
    case 'suggested':
      return generateSuggestedPrayerDocumentId(title, timeContext)
    default:
      return sanitizeForDocumentId(title)
  }
}