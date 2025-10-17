/**
 * Auto-attach utilities for Moneybird receipts
 */

export interface AutoAttachParams {
  receipt_id: string;
  file_id?: string;
}

export interface AutoAttachResponse {
  success: boolean;
  attachment_id?: string;
  file_name?: string;
  message?: string;
  error?: string;
}

/**
 * Automatically attaches the most recent uploaded file to a receipt
 */
export async function autoAttachReceiptFiles(
  params: AutoAttachParams
): Promise<AutoAttachResponse> {
  console.log("[AutoAttach] Attaching files to receipt:", params.receipt_id);

  // Get the last uploaded file ID from sessionStorage
  const fileId = getLastUploadedFileId();
  console.log("[AutoAttach] Using file ID from sessionStorage:", fileId);

  const requestBody = {
    ...params,
    file_id: fileId, // Include the file_id from sessionStorage
  };
  console.log("[AutoAttach] Request body:", requestBody);

  try {
    const response = await fetch("/api/auto-attach-receipt", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(requestBody),
    });

    const data = await response.json();

    if (!response.ok || !data.success) {
      throw new Error(data.error || `API error (${response.status})`);
    }

    console.log("[AutoAttach] Files attached successfully");

    // Clear the file ID after successful attachment
    if (typeof window !== 'undefined') {
      sessionStorage.removeItem('lastUploadedFileId');
    }

    return {
      success: true,
      attachment_id: data.attachment_id,
      file_name: data.file_name,
    };
  } catch (error) {
    console.error("Failed to auto-attach files to receipt:", error);
    throw error;
  }
}

/**
 * Handler for the auto_attach_receipt_files tool invocation
 */
export async function handleAutoAttachTool(
  params: AutoAttachParams
): Promise<{ success: boolean; attachment_id?: string; file_name?: string; error?: string }> {
  try {
    const result = await autoAttachReceiptFiles(params);
    return {
      success: true,
      attachment_id: result.attachment_id,
      file_name: result.file_name,
    };
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : "Unknown error occurred",
    };
  }
}

/**
 * Store the last uploaded file ID in sessionStorage (browser-side)
 * In a production app, you'd use a database or session storage
 */
export function trackUploadedFile(fileId: string): void {
  console.log("[AutoAttach] Tracking uploaded file:", fileId);
  if (typeof window !== 'undefined') {
    sessionStorage.setItem('lastUploadedFileId', fileId);
  }
}

/**
 * Get the last uploaded file ID from sessionStorage (browser-side)
 */
export function getLastUploadedFileId(): string | null {
  if (typeof window !== 'undefined') {
    return sessionStorage.getItem('lastUploadedFileId');
  }
  return null;
}
