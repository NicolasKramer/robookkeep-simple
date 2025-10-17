import { getAttachment } from '@/lib/attachmentStore';

interface UploadAttachmentRequest {
  receipt_id: string;
  attachment_id: string;
}

export async function POST(request: Request): Promise<Response> {
  try {
    const apiToken = process.env.MONEYBIRD_API_TOKEN;
    const administrationId = process.env.MONEYBIRD_ADMINISTRATION_ID;
    const openaiApiKey = process.env.OPENAI_API_KEY;

    if (!apiToken) {
      console.error("[moneybird-attachment] Missing MONEYBIRD_API_TOKEN");
      return Response.json(
        { success: false, error: "MONEYBIRD_API_TOKEN environment variable is not set" },
        { status: 500 }
      );
    }

    if (!administrationId) {
      console.error("[moneybird-attachment] Missing MONEYBIRD_ADMINISTRATION_ID");
      return Response.json(
        { success: false, error: "MONEYBIRD_ADMINISTRATION_ID environment variable is not set" },
        { status: 500 }
      );
    }

    if (!openaiApiKey) {
      console.error("[moneybird-attachment] Missing OPENAI_API_KEY");
      return Response.json(
        { success: false, error: "OPENAI_API_KEY environment variable is not set" },
        { status: 500 }
      );
    }

    const body = await request.json() as UploadAttachmentRequest;
    const { receipt_id, attachment_id } = body;

    console.log("[moneybird-attachment] Uploading attachment to receipt:", receipt_id);
    console.log("[moneybird-attachment] Attachment ID:", attachment_id);

    let fileBuffer: Buffer;
    let fileName: string;
    let mimeType: string;

    // Check if this is an OpenAI file ID (starts with 'file-') or local attachment ID (starts with 'att_')
    if (attachment_id.startsWith('file-')) {
      console.log("[moneybird-attachment] Detected OpenAI file ID, fetching from OpenAI API");

      // Fetch file content from OpenAI
      const fileResponse = await fetch(`https://api.openai.com/v1/files/${attachment_id}/content`, {
        headers: {
          'Authorization': `Bearer ${openaiApiKey}`,
        },
      });

      if (!fileResponse.ok) {
        const errorText = await fileResponse.text();
        console.error("[moneybird-attachment] Failed to fetch file from OpenAI:", fileResponse.status, errorText);
        return Response.json(
          { success: false, error: `Failed to fetch file from OpenAI: ${errorText}` },
          { status: fileResponse.status }
        );
      }

      // Get file metadata from OpenAI
      const fileMetaResponse = await fetch(`https://api.openai.com/v1/files/${attachment_id}`, {
        headers: {
          'Authorization': `Bearer ${openaiApiKey}`,
        },
      });

      let fileMetadata: { filename?: string } = {};
      if (fileMetaResponse.ok) {
        fileMetadata = await fileMetaResponse.json();
      }

      // Convert response to buffer
      const arrayBuffer = await fileResponse.arrayBuffer();
      fileBuffer = Buffer.from(arrayBuffer);
      fileName = fileMetadata.filename || 'receipt.pdf';

      // Detect MIME type from content or filename
      if (fileName.toLowerCase().endsWith('.pdf')) {
        mimeType = 'application/pdf';
      } else if (fileName.toLowerCase().match(/\.(jpg|jpeg)$/)) {
        mimeType = 'image/jpeg';
      } else if (fileName.toLowerCase().endsWith('.png')) {
        mimeType = 'image/png';
      } else {
        mimeType = 'application/octet-stream';
      }

      console.log("[moneybird-attachment] Downloaded from OpenAI - File name:", fileName);
      console.log("[moneybird-attachment] File size:", fileBuffer.length, "bytes");
      console.log("[moneybird-attachment] MIME type:", mimeType);
    } else {
      console.log("[moneybird-attachment] Detected local attachment ID, fetching from AttachmentStore");

      // Retrieve the attachment from local storage
      const attachment = await getAttachment(attachment_id);

      if (!attachment) {
        console.error("[moneybird-attachment] Attachment not found:", attachment_id);
        return Response.json(
          { success: false, error: `Attachment ${attachment_id} not found` },
          { status: 404 }
        );
      }

      fileBuffer = attachment.file;
      fileName = attachment.metadata.filename;
      mimeType = attachment.metadata.mimeType;

      console.log("[moneybird-attachment] File name:", fileName);
      console.log("[moneybird-attachment] MIME type:", mimeType);
      console.log("[moneybird-attachment] File size:", attachment.metadata.size, "bytes");
    }

    // Convert buffer to base64
    const base64Content = fileBuffer.toString('base64');

    const url = `https://moneybird.com/api/v2/${administrationId}/documents/receipts/${receipt_id}/attachments.json`;

    // Moneybird expects a data URI string in the 'file' field
    const dataUri = `data:${mimeType};base64,${base64Content}`;

    const payload = {
      file: dataUri,
    };

    console.log("[moneybird-attachment] API URL:", url);
    console.log("[moneybird-attachment] Data URI length:", dataUri.length);

    const response = await fetch(url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiToken}`,
      },
      body: JSON.stringify(payload),
    });

    const responseText = await response.text();
    console.log("[moneybird-attachment] Response status:", response.status);
    console.log("[moneybird-attachment] Response body preview:", responseText.slice(0, 200));

    if (!response.ok) {
      let errorMessage = `Moneybird API error (${response.status})`;
      try {
        const errorData = JSON.parse(responseText);
        errorMessage = errorData.error || errorMessage;
      } catch {
        errorMessage = responseText || errorMessage;
      }

      console.error("[moneybird-attachment] API error:", errorMessage);
      return Response.json(
        { success: false, error: errorMessage },
        { status: response.status }
      );
    }

    const data = JSON.parse(responseText);
    const attachmentId = data.id;

    console.log("[moneybird-attachment] Success! Attachment ID:", attachmentId);

    return Response.json({
      success: true,
      attachment_id: attachmentId,
    });
  } catch (error) {
    console.error("[moneybird-attachment] Unexpected error:", error);
    return Response.json(
      {
        success: false,
        error: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 }
    );
  }
}
