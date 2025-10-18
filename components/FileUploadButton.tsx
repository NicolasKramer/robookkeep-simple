"use client";

import { useState, useRef, useEffect } from "react";
import { trackUploadedFile } from "@/lib/autoAttach";

interface UploadResponse {
  id: string;
  filename: string;
  mime_type: string;
  size: number;
  openai_file_id?: string;
  message?: string;
}

const DEFAULT_TEST_FILE_PATH = "/test-upload-file.pdf";

export function FileUploadButton() {
  const [uploading, setUploading] = useState(false);
  const [uploadedFile, setUploadedFile] = useState<UploadResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [autoUploadAttempted, setAutoUploadAttempted] = useState(false);
  const [isDefaultFile, setIsDefaultFile] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const uploadFile = async (file: File) => {
    setUploading(true);
    setError(null);
    setUploadedFile(null);

    try {
      const formData = new FormData();
      formData.append('file', file);

      console.log('[FileUpload] Uploading file:', file.name);

      const response = await fetch('/api/attachments/upload', {
        method: 'POST',
        body: formData,
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Upload failed');
      }

      console.log('[FileUpload] Upload successful:', data);
      setUploadedFile(data);

      // Track the uploaded file ID for auto-attach
      trackUploadedFile(data.id);

      return data;
    } catch (err) {
      console.error('[FileUpload] Upload error:', err);
      setError(err instanceof Error ? err.message : 'Upload failed');
      throw err;
    } finally {
      setUploading(false);
    }
  };

  const handleFileSelect = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    setIsDefaultFile(false);
    await uploadFile(file);

    // Reset input
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  // Auto-upload default test file on mount if no file is uploaded
  useEffect(() => {
    const uploadDefaultFile = async () => {
      if (autoUploadAttempted || uploadedFile || uploading) {
        return;
      }

      setAutoUploadAttempted(true);

      try {
        console.log('[FileUpload] Auto-uploading default test file...');

        // Fetch the default test PDF from the public directory
        const response = await fetch(DEFAULT_TEST_FILE_PATH);
        if (!response.ok) {
          console.warn('[FileUpload] Default test file not found, skipping auto-upload');
          return;
        }

        const blob = await response.blob();
        const file = new File([blob], "test-upload-file.pdf", {
          type: "application/pdf",
        });

        await uploadFile(file);
        setIsDefaultFile(true);
        console.log('[FileUpload] Default test file uploaded successfully');
      } catch (err) {
        console.error('[FileUpload] Failed to auto-upload default file:', err);
        // Don't show error to user for auto-upload failures
        setError(null);
      }
    };

    uploadDefaultFile();
  }, [autoUploadAttempted, uploadedFile, uploading]);

  const handleButtonClick = () => {
    fileInputRef.current?.click();
  };

  return (
    <div className="flex flex-col gap-2 p-4 border-b border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800/50">
      <div className="flex items-center gap-3">
        <input
          ref={fileInputRef}
          type="file"
          accept="image/*,application/pdf"
          onChange={handleFileSelect}
          className="hidden"
          disabled={uploading}
        />

        <button
          onClick={handleButtonClick}
          disabled={uploading}
          className="px-4 py-2 bg-blue-600 hover:bg-blue-700 disabled:bg-gray-400 text-white rounded-lg font-medium transition-colors flex items-center gap-2"
        >
          {uploading ? (
            <>
              <svg className="animate-spin h-4 w-4" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
              </svg>
              Uploading...
            </>
          ) : (
            <>
              <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
              </svg>
              Upload Receipt
            </>
          )}
        </button>

        {uploadedFile && (
          <div className="flex-1 text-sm">
            <div className="text-green-600 dark:text-green-400 font-medium">
              ✓ {uploadedFile.filename} uploaded
              {isDefaultFile && (
                <span className="ml-2 text-xs bg-yellow-100 dark:bg-yellow-900/30 text-yellow-700 dark:text-yellow-400 px-2 py-0.5 rounded">
                  Default Test File
                </span>
              )}
            </div>
            <div className="text-gray-600 dark:text-gray-400 text-xs">
              ID: {uploadedFile.id} • Tell the AI to use this file
            </div>
            {uploadedFile.openai_file_id && (
              <div className="text-blue-600 dark:text-blue-400 text-xs">
                OpenAI: {uploadedFile.openai_file_id} • AI can now see and process this file
              </div>
            )}
          </div>
        )}
      </div>

      {error && (
        <div className="text-sm text-red-600 dark:text-red-400">
          Error: {error}
        </div>
      )}

      {uploadedFile && (
        <div className="text-xs text-gray-600 dark:text-gray-400 bg-blue-50 dark:bg-blue-900/20 p-2 rounded border border-blue-200 dark:border-blue-800">
          <strong>Next step:</strong> Tell the AI to create a receipt. The AI can now see your file and will automatically attach it when creating the receipt.
        </div>
      )}
    </div>
  );
}
