import { getAttachment } from '@/lib/attachmentStore';

export async function GET(
  request: Request,
  { params }: { params: { id: string } }
): Promise<Response> {
  try {
    const id = params.id;
    console.log('[attachments/get] Retrieving attachment:', id);

    const attachment = await getAttachment(id);

    if (!attachment) {
      console.error('[attachments/get] Attachment not found:', id);
      return Response.json(
        { error: 'Attachment not found' },
        { status: 404 }
      );
    }

    console.log('[attachments/get] Found:', attachment.metadata.filename);

    // Return the file with appropriate headers
    return new Response(attachment.file, {
      headers: {
        'Content-Type': attachment.metadata.mimeType,
        'Content-Disposition': `attachment; filename="${attachment.metadata.filename}"`,
        'Content-Length': attachment.metadata.size.toString(),
      },
    });
  } catch (error) {
    console.error('[attachments/get] Error:', error);
    return Response.json(
      {
        error: error instanceof Error ? error.message : 'Failed to retrieve attachment',
      },
      { status: 500 }
    );
  }
}
