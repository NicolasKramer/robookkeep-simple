/**
 * Moneybird API integration utilities
 */

export interface LinkPaymentParams {
  receipt_id: string;
  payment_date: string;
  price: string;
  financial_account_id: string;
  financial_mutation_id: string;
  payment_description: string;
}

export interface MoneybirdPaymentResponse {
  id: string;
  administration_id: string;
  invoice_id: string;
  financial_account_id: string;
  user_id: string;
  payment_date: string;
  price: string;
  price_base: string;
  created_at: string;
  updated_at: string;
}

/**
 * Links a payment to a receipt in Moneybird via server-side API route
 * (avoids CORS issues by calling our Next.js API route instead of Moneybird directly)
 */
export async function linkMoneybirdPayment(
  params: LinkPaymentParams
): Promise<MoneybirdPaymentResponse> {
  console.log("[Moneybird] Linking payment via API route");

  try {
    const response = await fetch("/api/moneybird-payment", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(params),
    });

    const data = await response.json();

    if (!response.ok || !data.success) {
      throw new Error(data.error || `API error (${response.status})`);
    }

    console.log("[Moneybird] Payment linked successfully. Payment ID:", data.payment_id);

    // Return in the expected format
    return {
      id: data.payment_id,
      // Other fields will be undefined but that's okay for now
    } as MoneybirdPaymentResponse;
  } catch (error) {
    console.error("Failed to link payment to Moneybird receipt:", error);
    throw error;
  }
}

/**
 * Handler for the link_moneybird_payment tool invocation
 */
export async function handleMoneybirdPaymentTool(
  params: LinkPaymentParams
): Promise<{ success: boolean; payment_id?: string; error?: string }> {
  try {
    const payment = await linkMoneybirdPayment(params);
    return {
      success: true,
      payment_id: payment.id,
    };
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : "Unknown error occurred",
    };
  }
}

/**
 * Parameters for uploading an attachment to a receipt
 */
export interface UploadAttachmentParams {
  receipt_id: string;
  file_content: string; // base64 encoded
  file_name: string;
  mime_type: string;
}

export interface MoneybirdAttachmentResponse {
  id: string;
  administration_id: string;
  attachable_id: string;
  attachable_type: string;
  filename: string;
  content_type: string;
  size: number;
  rotation: number;
  created_at: string;
  updated_at: string;
}

/**
 * Uploads an attachment to a receipt in Moneybird via server-side API route
 * (avoids CORS issues by calling our Next.js API route instead of Moneybird directly)
 */
export async function uploadReceiptAttachment(
  params: UploadAttachmentParams
): Promise<MoneybirdAttachmentResponse> {
  console.log("[Moneybird] Uploading attachment via API route");

  try {
    const response = await fetch("/api/moneybird-attachment", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(params),
    });

    const data = await response.json();

    if (!response.ok || !data.success) {
      throw new Error(data.error || `API error (${response.status})`);
    }

    console.log("[Moneybird] Attachment uploaded successfully. Attachment ID:", data.attachment_id);

    // Return in the expected format
    return {
      id: data.attachment_id,
      // Other fields will be undefined but that's okay for now
    } as MoneybirdAttachmentResponse;
  } catch (error) {
    console.error("Failed to upload attachment to Moneybird receipt:", error);
    throw error;
  }
}

/**
 * Handler for the upload_receipt_attachment tool invocation
 */
export async function handleUploadAttachmentTool(
  params: UploadAttachmentParams
): Promise<{ success: boolean; attachment_id?: string; error?: string }> {
  try {
    const attachment = await uploadReceiptAttachment(params);
    return {
      success: true,
      attachment_id: attachment.id,
    };
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : "Unknown error occurred",
    };
  }
}
