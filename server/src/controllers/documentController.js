import fs from 'fs/promises';
import { Document } from '../models/Document.js';
import { DocumentChunk } from '../models/DocumentChunk.js';
import { extractTextFromFile } from '../services/document/extractor.js';
import { chunkText } from '../services/document/chunker.js';
import { generateEmbedding, generateEmbeddingWithMeta } from '../services/ai/embeddingService.js';
import { classifyClause } from '../services/ai/policyClauseClassifier.js';

export const uploadDocuments = async (req, res) => {
  try {
    const files = req.files;
    const { documentType = 'MEDICAL_REPORT' } = req.body;

    if (!files || files.length === 0) {
      return res.status(400).json([
        {
          fileName: null,
          status: 'FAILED',
          message: 'No files were uploaded',
        },
      ]);
    }

    const results = [];

    for (const file of files) {
      try {
        console.log(`[DocumentUpload] Processing "${file.originalname}" (${file.mimetype}) for user ${req.user.username}`);

        // 1. Create Document record
        const docRecord = await Document.create({
          user: req.user._id,
          fileName: file.filename,
          originalFileName: file.originalname,
          filePath: file.path,
          contentType: file.mimetype,
          fileSize: file.size,
          documentType,
          status: 'PROCESSING',
          uploadedAt: new Date(),
        });

        // 2. Extract plain text
        const extractedText = await extractTextFromFile(file.path, file.originalname);
        console.log(`[DocumentUpload] Extracted ${extractedText.length} characters from "${file.originalname}"`);

        // 3. Chunk text with overlapping window
        const textChunks = chunkText(extractedText, 500, 50);
        console.log(`[DocumentUpload] Generated ${textChunks.length} overlapping chunks (size=500, overlap=50)`);

        // 4. Create chunks and generate vector embeddings with Ollama
        const chunkDocs = [];
        let primaryModelUsed = 'unknown';

        for (let i = 0; i < textChunks.length; i++) {
          const item = textChunks[i];
          const clauseCat = classifyClause(item.content);
          
          let vector = [];
          let embeddingStatus = 'PENDING';
          let chunkModel = 'ollama';

          try {
            const embedInfo = await generateEmbeddingWithMeta(item.content);
            vector = embedInfo.embedding;
            chunkModel = embedInfo.model;
            primaryModelUsed = embedInfo.model;
            embeddingStatus = vector && vector.length > 0 ? 'GENERATED' : 'FAILED';
          } catch (e) {
            console.warn(`Vector embedding warning for chunk ${i}: ${e.message}`);
          }

          chunkDocs.push({
            documentId: docRecord._id,
            user: req.user._id,
            content: item.content,
            chunkIndex: item.chunkIndex,
            startPosition: item.startPosition,
            endPosition: item.endPosition,
            metadata: {
              clauseCategory: clauseCat,
              fileName: file.originalname,
              documentType,
            },
            embedding: vector,
            embeddingStatus,
            embeddingModel: chunkModel,
            embeddingGeneratedAt: new Date(),
          });
        }

        if (chunkDocs.length > 0) {
          await DocumentChunk.insertMany(chunkDocs);
        }

        // 5. Update document status
        docRecord.status = 'PROCESSED';
        docRecord.chunkCount = chunkDocs.length;
        docRecord.processedAt = new Date();
        await docRecord.save();

        results.push({
          documentId: docRecord._id,
          fileName: docRecord.originalFileName,
          status: 'PROCESSED',
          chunkCount: docRecord.chunkCount,
          embeddingModel: primaryModelUsed,
          message: `Document successfully processed and indexed (${chunkDocs.length} chunks via ${primaryModelUsed})`,
        });
      } catch (err) {
        console.error(`Failed to process document ${file.originalname}:`, err);
        results.push({
          fileName: file.originalname,
          status: 'FAILED',
          message: err.message,
        });
      }
    }

    return res.status(201).json(results);
  } catch (error) {
    console.error('Upload documents controller error:', error);
    return res.status(500).json({ message: error.message });
  }
};

export const getAllDocuments = async (req, res) => {
  try {
    const docs = await Document.find({ user: req.user._id }).sort({ createdAt: -1 });

    return res.status(200).json(
      docs.map((d) => ({
        id: d._id,
        fileName: d.fileName,
        originalFileName: d.originalFileName,
        contentType: d.contentType,
        fileSize: d.fileSize,
        documentType: d.documentType,
        status: d.status,
        chunkCount: d.chunkCount,
        errorMessage: d.errorMessage,
        uploadedAt: d.uploadedAt,
        processedAt: d.processedAt,
      }))
    );
  } catch (err) {
    return res.status(500).json({ message: err.message });
  }
};

export const getCompletedDocuments = async (req, res) => {
  try {
    const docs = await Document.find({ user: req.user._id, status: 'PROCESSED' }).sort({ createdAt: -1 });

    return res.status(200).json(
      docs.map((d) => ({
        id: d._id,
        fileName: d.fileName,
        originalFileName: d.originalFileName,
        contentType: d.contentType,
        fileSize: d.fileSize,
        documentType: d.documentType,
        status: d.status,
        chunkCount: d.chunkCount,
        errorMessage: d.errorMessage,
        uploadedAt: d.uploadedAt,
        processedAt: d.processedAt,
      }))
    );
  } catch (err) {
    return res.status(500).json({ message: err.message });
  }
};

export const getDocument = async (req, res) => {
  try {
    const { id } = req.params;
    const doc = await Document.findOne({ _id: id, user: req.user._id });
    if (!doc) return res.status(404).json({ message: 'Document not found' });

    return res.status(200).json({
      id: doc._id,
      fileName: doc.fileName,
      originalFileName: doc.originalFileName,
      contentType: doc.contentType,
      fileSize: doc.fileSize,
      documentType: doc.documentType,
      status: doc.status,
      chunkCount: doc.chunkCount,
      errorMessage: doc.errorMessage,
      uploadedAt: doc.uploadedAt,
      processedAt: doc.processedAt,
    });
  } catch (err) {
    return res.status(500).json({ message: err.message });
  }
};

export const deleteDocument = async (req, res) => {
  try {
    const { id } = req.params;
    const doc = await Document.findOne({ _id: id, user: req.user._id });
    if (!doc) return res.status(404).json({ message: 'Document not found' });

    // Clean up physical file if exists
    if (doc.filePath) {
      try {
        await fs.unlink(doc.filePath);
      } catch (e) {
        // Ignore file delete errors
      }
    }

    // Delete chunks
    await DocumentChunk.deleteMany({ documentId: doc._id });

    // Delete document
    await Document.deleteOne({ _id: doc._id });

    return res.status(200).json({ message: 'Document deleted successfully' });
  } catch (err) {
    return res.status(500).json({ message: err.message });
  }
};

export const clearSession = async (req, res) => {
  try {
    const docs = await Document.find({ user: req.user._id });
    for (const doc of docs) {
      if (doc.filePath) {
        try {
          await fs.unlink(doc.filePath);
        } catch (e) {}
      }
    }

    await DocumentChunk.deleteMany({ user: req.user._id });
    await Document.deleteMany({ user: req.user._id });

    return res.status(200).json({ message: 'Session cleared successfully' });
  } catch (err) {
    return res.status(500).json({ message: err.message });
  }
};
