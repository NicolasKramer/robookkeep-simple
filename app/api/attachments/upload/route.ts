import { storeAttachment } from '@/lib/attachmentStore';

export async function POST(request: Request): Promise<Response> {
  try {
    console.log('[attachments/upload] Received upload request');

    const formData = await request.formData();
    const file = formData.get('file') as File | null;

    if (!file) {
      console.error('[attachments/upload] No file provided');
      return Response.json(
        { error: 'No file provided' },
        { status: 400 }
      );
    }

    console.log('[attachments/upload] File:', file.name, file.type, file.size, 'bytes');

    // Convert file to buffer
    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);

    // 1. Store locally in AttachmentStore
    const attachment = await storeAttachment(
      buffer,
      file.name,
      file.type
    );

    console.log('[attachments/upload] Stored locally as:', attachment.id);

    // 2. Upload to OpenAI for AI vision/processing
    const openaiApiKey = process.env.OPENAI_API_KEY;
    let openaiFileId: string | null = null;

    if (openaiApiKey) {
      try {
        console.log('[attachments/upload] Uploading to OpenAI...');

        // Create FormData for OpenAI upload using native FormData API
        const openaiFormData = new FormData();

        // Create a Blob from the buffer
        const blob = new Blob([buffer], { type: file.type });

        // Append the file as a Blob with filename
        openaiFormData.append('file', blob, file.name);
        openaiFormData.append('purpose', 'assistants');

        const openaiResponse = await fetch('https://api.openai.com/v1/files', {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${openaiApiKey}`,
            // Don't set Content-Type - let fetch set it with boundary
          },
          body: openaiFormData,
        });

        if (openaiResponse.ok) {
          const openaiData = await openaiResponse.json() as { id: string };
          openaiFileId = openaiData.id;
          console.log('[attachments/upload] Uploaded to OpenAI as:', openaiFileId);

          // Track this file ID for later use
          (global as Record<string, unknown>).__lastUploadedFileId = attachment.id;
          (global as Record<string, unknown>).__lastOpenAIFileId = openaiFileId;
        } else {
          const errorText = await openaiResponse.text();
          console.error('[attachments/upload] OpenAI upload failed:', errorText);
        }
      } catch (error) {
        console.error('[attachments/upload] Error uploading to OpenAI:', error);
        // Continue even if OpenAI upload fails
      }
    }

    console.log('[attachments/upload] Upload complete');

    return Response.json({
      id: attachment.id,
      filename: attachment.filename,
      mime_type: attachment.mimeType,
      size: attachment.size,
      openai_file_id: openaiFileId,
      message: openaiFileId
        ? 'File uploaded successfully and sent to OpenAI for AI processing'
        : 'File uploaded successfully (OpenAI upload failed - AI may not see the file)',
    });
  } catch (error) {
    console.error('[attachments/upload] Error:', error);
    return Response.json(
      {
        error: error instanceof Error ? error.message : 'Upload failed',
      },
      { status: 500 }
    );
  }
}
