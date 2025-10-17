/**
 * Simple file-based AttachmentStore for ChatKit
 * Stores uploaded files temporarily for processing
 */

import { writeFile, readFile, mkdir } from 'fs/promises';
import { existsSync } from 'fs';
import path from 'path';

const UPLOAD_DIR = path.join(process.cwd(), '.uploads');

// Ensure upload directory exists
export async function ensureUploadDir() {
  if (!existsSync(UPLOAD_DIR)) {
    await mkdir(UPLOAD_DIR, { recursive: true });
  }
}

export interface StoredAttachment {
  id: string;
  filename: string;
  mimeType: string;
  size: number;
  uploadedAt: number;
  userId?: string;
}

/**
 * Store an uploaded file
 */
export async function storeAttachment(
  file: Buffer,
  filename: string,
  mimeType: string,
  userId?: string
): Promise<StoredAttachment> {
  await ensureUploadDir();

  // Generate unique ID
  const id = `att_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;

  // Store file
  const filePath = path.join(UPLOAD_DIR, id);
  await writeFile(filePath, file);

  // Store metadata
  const metadata: StoredAttachment = {
    id,
    filename,
    mimeType,
    size: file.length,
    uploadedAt: Date.now(),
    userId,
  };

  const metadataPath = path.join(UPLOAD_DIR, `${id}.json`);
  await writeFile(metadataPath, JSON.stringify(metadata, null, 2));

  console.log('[AttachmentStore] Stored attachment:', id, filename, `${file.length} bytes`);

  return metadata;
}

/**
 * Retrieve an attachment by ID
 */
export async function getAttachment(id: string): Promise<{ file: Buffer; metadata: StoredAttachment } | null> {
  const filePath = path.join(UPLOAD_DIR, id);
  const metadataPath = path.join(UPLOAD_DIR, `${id}.json`);

  if (!existsSync(filePath) || !existsSync(metadataPath)) {
    console.error('[AttachmentStore] Attachment not found:', id);
    return null;
  }

  const file = await readFile(filePath);
  const metadataJson = await readFile(metadataPath, 'utf-8');
  const metadata = JSON.parse(metadataJson) as StoredAttachment;

  console.log('[AttachmentStore] Retrieved attachment:', id, metadata.filename);

  return { file, metadata };
}

/**
 * Get attachment metadata only
 */
export async function getAttachmentMetadata(id: string): Promise<StoredAttachment | null> {
  const metadataPath = path.join(UPLOAD_DIR, `${id}.json`);

  if (!existsSync(metadataPath)) {
    return null;
  }

  const metadataJson = await readFile(metadataPath, 'utf-8');
  return JSON.parse(metadataJson) as StoredAttachment;
}
