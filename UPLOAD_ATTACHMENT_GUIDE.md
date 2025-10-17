# Upload Receipt Attachment Function - Implementation Guide

## Overview

The `upload_receipt_attachment` function allows your OpenAI agent to automatically attach PDF files or images (that users upload to ChatKit) to receipts in Moneybird. This creates a complete audit trail by linking the original receipt document to the accounting record.

## Files Created/Modified

### New Files:
1. **`moneybird-upload-attachment-function.json`** - OpenAI function definition for Agent Builder

### Modified Files:
1. **`lib/moneybird.ts`** - Added `uploadReceiptAttachment()` and `handleUploadAttachmentTool()`
2. **`components/ChatKitPanel.tsx`** - Added handler for `upload_receipt_attachment` function

## Function Definition

Copy the contents of `moneybird-upload-attachment-function.json` into your Agent Builder.

### Parameters:
- **`receipt_id`** (required) - The Moneybird receipt ID to attach the file to
- **`file_content`** (required) - Base64-encoded file content
- **`file_name`** (required) - Original filename with extension (e.g., "receipt.pdf")
- **`mime_type`** (required) - File MIME type (e.g., "application/pdf", "image/jpeg", "image/png")

## How It Works

1. **User uploads a file** to ChatKit (PDF or image of a receipt)
2. **OpenAI processes the file** and extracts data (amount, date, vendor, etc.)
3. **AI creates or identifies receipt** in Moneybird
4. **AI calls upload_receipt_attachment** to attach the original file to the receipt
5. **Receipt in Moneybird** now has the original document attached

## Implementation Details

### Base64 Encoding
The function expects files to be base64-encoded. OpenAI's file handling automatically provides files in base64 format when you enable file uploads in ChatKit.

### Supported File Types
- **PDFs**: `application/pdf`
- **Images**: `image/jpeg`, `image/jpg`, `image/png`, `image/gif`

### File Size Considerations
- Large files (>10MB) may take longer to upload
- Consider file size limits in both OpenAI and Moneybird APIs
- The browser console logs show file size for debugging

## Integration with ChatKit

The function is already integrated and ready to use. When users upload files to ChatKit:

1. ChatKit passes the file to OpenAI
2. OpenAI can access the file content
3. AI can call `upload_receipt_attachment` with the file data
4. The file is uploaded to Moneybird via FormData multipart upload

## Testing

### Test with a PDF:
1. Upload a PDF receipt to ChatKit
2. Ask: "Process this receipt and upload it to Moneybird"
3. The AI should:
   - Extract receipt data
   - Create/find the receipt in Moneybird
   - Upload the PDF as an attachment

### Test with an Image:
1. Upload a photo of a receipt
2. Ask: "Add this receipt to Moneybird with the attachment"
3. Check the browser console for upload logs
4. Verify in Moneybird that the attachment was added

## Debugging

Check browser console for:
```
[ChatKitPanel] upload_receipt_attachment invoked {
  receipt_id: "123456",
  file_name: "receipt.pdf",
  mime_type: "application/pdf",
  file_size: 45678
}
```

And the result:
```
[ChatKitPanel] Upload attachment result {
  success: true,
  attachment_id: "789012"
}
```

## Common Workflows

### Workflow 1: Process and Attach
User uploads a receipt → AI extracts data → AI creates receipt → AI attaches file

### Workflow 2: Attach to Existing
User: "Attach this PDF to receipt 12345" → AI uploads directly

### Workflow 3: Complete Receipt Processing
1. User uploads receipt
2. AI extracts: vendor, amount, date, description
3. AI creates receipt in Moneybird
4. AI uploads attachment
5. AI links payment (if bank transaction available)

## Error Handling

### Common Errors:

**"Receipt not found (404)"**
- The receipt_id doesn't exist in Moneybird
- Create the receipt first before attaching files

**"Invalid file format"**
- Check that mime_type matches the actual file type
- Verify base64 encoding is correct

**"File too large"**
- File exceeds Moneybird's size limit
- Consider compressing images or splitting large PDFs

**"Invalid base64"**
- File content is not properly base64-encoded
- Ensure OpenAI provides the file in correct format

## API Endpoint Used

```
POST https://moneybird.com/api/v2/{administration_id}/documents/receipts/{receipt_id}/attachments.json
```

### Request Format:
- Method: POST
- Content-Type: multipart/form-data
- Authorization: Bearer token
- Body: FormData with file

### Response:
```json
{
  "id": "attachment_id",
  "administration_id": "260158118352127507",
  "attachable_id": "receipt_id",
  "attachable_type": "Receipt",
  "filename": "receipt.pdf",
  "content_type": "application/pdf",
  "size": 45678,
  "rotation": 0,
  "created_at": "2025-01-17T...",
  "updated_at": "2025-01-17T..."
}
```

## Combining Functions

You can use both functions together for complete receipt processing:

```
1. upload_receipt_attachment - Attach the original file
2. link_moneybird_payment - Link to bank transaction
```

The AI can determine the optimal order based on the workflow.

## Security Notes

- File content is transmitted as base64 over HTTPS
- API token is required for all uploads
- Files are stored in Moneybird's secure storage
- Same security considerations as the payment function apply (client-side API token visibility)

## Next Steps

1. ✅ Function is implemented and integrated
2. 📝 Add function to Agent Builder from `moneybird-upload-attachment-function.json`
3. 🧪 Test with sample receipts
4. 🚀 Use in production workflows

## Tips for AI Prompts

To help the AI use this function effectively, you can say:
- "Process this receipt and attach it to Moneybird"
- "Upload this PDF to receipt 12345"
- "Create a new receipt and attach this image"
- "Process this receipt completely" (AI will handle attachment + payment linking)
