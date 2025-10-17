export const runtime = "edge";

interface UploadAttachmentRequest {
  receipt_id: string;
  file_name: string;
  file_content: string;
  mime_type: string;
}

export async function POST(request: Request): Promise<Response> {
  try {
    const apiToken = process.env.MONEYBIRD_API_TOKEN;
    const administrationId = process.env.MONEYBIRD_ADMINISTRATION_ID;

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

    const body = await request.json() as UploadAttachmentRequest;
    const { receipt_id, file_name, file_content, mime_type } = body;

    console.log("[moneybird-attachment] Uploading attachment to receipt:", receipt_id);
    console.log("[moneybird-attachment] File name:", file_name);
    console.log("[moneybird-attachment] MIME type:", mime_type);
    console.log("[moneybird-attachment] File size:", file_content.length, "bytes (base64)");

    const url = `https://moneybird.com/api/v2/${administrationId}/documents/receipts/${receipt_id}/attachments.json`;

    // Moneybird expects a data URI string in the 'file' field
    const dataUri = `data:${mime_type};base64,${file_content}`;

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
