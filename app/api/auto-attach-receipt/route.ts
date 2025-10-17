/**
 * Automatically attaches the most recent uploaded file to a Moneybird receipt
 * This is called after a receipt is created via MCP tools
 */

interface AutoAttachRequest {
  receipt_id: string;
  thread_id?: string;
  file_id?: string;
}

export async function POST(request: Request): Promise<Response> {
  try {
    const apiToken = process.env.MONEYBIRD_API_TOKEN;
    const administrationId = process.env.MONEYBIRD_ADMINISTRATION_ID;
    const openaiApiKey = process.env.OPENAI_API_KEY;

    if (!apiToken || !administrationId || !openaiApiKey) {
      return Response.json(
        { success: false, error: "Missing required environment variables" },
        { status: 500 }
      );
    }

    const body = await request.json() as AutoAttachRequest;
    const { receipt_id, file_id } = body;

    console.log("[auto-attach] Attempting to attach files to receipt:", receipt_id);
    console.log("[auto-attach] File ID from client:", file_id);

    if (!file_id) {
      console.error("[auto-attach] No file ID provided");
      console.error("[auto-attach] User must upload a file using the upload button first");
      return Response.json({
        success: false,
        error: "No file uploaded. Please use the 'Upload Receipt' button to upload a file before creating the receipt.",
      });
    }

    console.log("[auto-attach] Using file ID:", file_id);

    // Get file from local AttachmentStore
    const { getAttachment } = await import('@/lib/attachmentStore');
    const attachment = await getAttachment(file_id);

    if (!attachment) {
      console.error("[auto-attach] File not found in local storage:", file_id);
      return Response.json(
        { success: false, error: `File ${file_id} not found in storage. Please upload the file again.` },
        { status: 404 }
      );
    }

    const fileName = attachment.metadata.filename;
    const mimeType = attachment.metadata.mimeType;
    const fileBuffer = attachment.file;

    console.log("[auto-attach] File name:", fileName);
    console.log("[auto-attach] File size:", fileBuffer.length, "bytes");
    console.log("[auto-attach] MIME type:", mimeType);

    // Upload to Moneybird using multipart/form-data
    const url = `https://moneybird.com/api/v2/${administrationId}/documents/receipts/${receipt_id}/attachments.json`;

    // Use Blob and FormData for Node.js fetch compatibility
    const { Blob } = await import('buffer');
    const { FormData } = await import('formdata-node');

    const blob = new Blob([fileBuffer], { type: mimeType });
    const formData = new FormData();
    formData.append('file', blob, fileName);

    console.log("[auto-attach] Uploading to Moneybird...");
    console.log("[auto-attach] FormData has file:", formData.has('file'));

    const response = await fetch(url, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiToken}`,
      },
      body: formData as any,
    });

    const responseText = await response.text();

    if (!response.ok) {
      console.error("[auto-attach] Moneybird API error:", responseText);
      return Response.json(
        { success: false, error: `Moneybird API error: ${responseText}` },
        { status: response.status }
      );
    }

    const data = JSON.parse(responseText);
    console.log("[auto-attach] Success! Attachment ID:", data.id);

    return Response.json({
      success: true,
      attachment_id: data.id,
      file_name: fileName,
    });

  } catch (error) {
    console.error("[auto-attach] Unexpected error:", error);
    return Response.json(
      {
        success: false,
        error: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 }
    );
  }
}
