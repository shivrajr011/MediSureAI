import fs from 'fs/promises';
import pdfParse from 'pdf-parse';
import mammoth from 'mammoth';
import path from 'path';

/**
 * Extracts plain text from an uploaded document based on file extension.
 * Supports PDF, DOCX, DOC, and TXT files.
 */
export const extractTextFromFile = async (filePath, originalFileName) => {
  const ext = path.extname(originalFileName || filePath).toLowerCase();
  const fileBuffer = await fs.readFile(filePath);

  if (ext === '.pdf') {
    const data = await pdfParse(fileBuffer);
    return data.text ? data.text.trim() : '';
  }

  if (ext === '.docx' || ext === '.doc') {
    const result = await mammoth.extractRawText({ buffer: fileBuffer });
    return result.value ? result.value.trim() : '';
  }

  if (ext === '.txt' || ext === '.md' || ext === '.json' || ext === '.csv') {
    return fileBuffer.toString('utf-8').trim();
  }

  // Fallback string conversion
  return fileBuffer.toString('utf-8').trim();
};
