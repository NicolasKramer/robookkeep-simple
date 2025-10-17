/**
 * Test endpoint for direct Moneybird file upload
 * This bypasses all intermediate steps to test the Moneybird API directly
 */

export async function POST(request: Request): Promise<Response> {
  try {
    console.log('[test-moneybird] Starting test upload...');

    const apiToken = process.env.MONEYBIRD_API_TOKEN;
    const administrationId = process.env.MONEYBIRD_ADMINISTRATION_ID;

    if (!apiToken || !administrationId) {
      return Response.json(
        { error: "Missing environment variables" },
        { status: 500 }
      );
    }

    // Parse multipart form data
    const formData = await request.formData();
    const file = formData.get('file') as File | null;
    const receiptId = formData.get('receipt_id') as string;

    if (!file) {
      return Response.json({ error: 'No file provided' }, { status: 400 });
    }

    console.log('[test-moneybird] Receipt ID:', receiptId);
    console.log('[test-moneybird] File:', file.name, file.type, file.size);

    // Convert file to buffer
    const arrayBuffer = await file.arrayBuffer();
    const fileBuffer = Buffer.from(arrayBuffer);

    console.log('[test-moneybird] File buffer size:', fileBuffer.length);

    // Upload to Moneybird using multipart/form-data
    const url = `https://moneybird.com/api/v2/${administrationId}/documents/receipts/${receiptId}/attachments.json`;

    // Use Blob and FormData for Node.js fetch compatibility
    const { Blob } = await import('buffer');
    const { FormData } = await import('formdata-node');

    const blob = new Blob([fileBuffer], { type: file.type });
    const moneybirdFormData = new FormData();
    moneybirdFormData.append('file', blob, file.name);

    console.log('[test-moneybird] Uploading to Moneybird...');
    console.log('[test-moneybird] URL:', url);
    console.log('[test-moneybird] FormData has file:', moneybirdFormData.has('file'));

    const response = await fetch(url, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiToken}`,
      },
      body: moneybirdFormData as any,
    });

    const responseText = await response.text();
    console.log('[test-moneybird] Response status:', response.status);
    console.log('[test-moneybird] Response body:', responseText);

    if (!response.ok) {
      return Response.json(
        { error: `Moneybird API error: ${responseText}` },
        { status: response.status }
      );
    }

    const data = JSON.parse(responseText);
    console.log('[test-moneybird] Success! Attachment ID:', data.id);

    return Response.json({
      success: true,
      attachment_id: data.id,
      file_name: file.name,
      moneybird_response: data,
    });

  } catch (error) {
    console.error("[test-moneybird] Error:", error);
    return Response.json(
      {
        error: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 }
    );
  }
}
