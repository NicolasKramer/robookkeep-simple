/**
 * Tracks the most recently uploaded file ID for use with auto-attach
 * This is a simple workaround since ChatKit doesn't expose file IDs to the AI
 */

interface TrackUploadRequest {
  file_id: string;
}

export async function POST(request: Request): Promise<Response> {
  try {
    const body = await request.json() as TrackUploadRequest;
    const { file_id } = body;

    console.log("[track-upload] Tracking file ID:", file_id);

    // Store globally (in production, use Redis or database)
    (global as any).__lastUploadedFileId = file_id;

    return Response.json({
      success: true,
      message: `File ${file_id} tracked successfully`,
    });
  } catch (error) {
    console.error("[track-upload] Error:", error);
    return Response.json(
      {
        success: false,
        error: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 }
    );
  }
}
