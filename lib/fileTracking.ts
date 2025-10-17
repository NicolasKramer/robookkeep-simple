/**
 * Simple file tracking system
 * Maps user IDs to their most recently uploaded file
 * In production, use Redis or a database
 */

interface FileTrack {
  fileId: string;
  uploadedAt: number;
  userId: string;
}

// Global storage (in production, use Redis/database)
const fileTrackingStore = new Map<string, FileTrack>();

/**
 * Track a file upload for a user
 */
export function trackFileForUser(userId: string, fileId: string): void {
  console.log(`[FileTracking] Tracking file ${fileId} for user ${userId}`);
  fileTrackingStore.set(userId, {
    fileId,
    uploadedAt: Date.now(),
    userId,
  });
}

/**
 * Get the most recent file for a user
 */
export function getLatestFileForUser(userId: string): string | null {
  const track = fileTrackingStore.get(userId);
  if (!track) {
    console.log(`[FileTracking] No files found for user ${userId}`);
    return null;
  }

  // Check if file is less than 1 hour old
  const age = Date.now() - track.uploadedAt;
  const maxAge = 60 * 60 * 1000; // 1 hour

  if (age > maxAge) {
    console.log(`[FileTracking] File ${track.fileId} is too old (${Math.round(age / 1000 / 60)} minutes)`);
    fileTrackingStore.delete(userId);
    return null;
  }

  console.log(`[FileTracking] Found file ${track.fileId} for user ${userId}`);
  return track.fileId;
}

/**
 * Clear file tracking for a user
 */
export function clearFileForUser(userId: string): void {
  console.log(`[FileTracking] Clearing files for user ${userId}`);
  fileTrackingStore.delete(userId);
}
