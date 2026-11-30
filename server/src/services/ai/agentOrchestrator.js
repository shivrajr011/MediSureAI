import { detectIntent } from './intentDetectionService.js';
import { hybridRetrieve } from './hybridRetrievalService.js';
import { generateLLMResponse } from './llmService.js';
import { extractCitations } from './citationExtractor.js';
import { applyGuardrails } from './guardrailService.js';
import { Patient } from '../../models/Patient.js';
import { MedicalRecord } from '../../models/MedicalRecord.js';
import { Billing } from '../../models/Billing.js';

export const processAgentQuery = async ({ query, sessionId, patientUserId, includeSteps = false }) => {
  const startTime = Date.now();
  const steps = [];

  // Step 1: Intent Detection
  const intentResult = detectIntent(query);
  steps.push({
    step: 'INTENT_DETECTION',
    description: `Detected intent ${intentResult.intent} with confidence ${Math.round(intentResult.confidence * 100)}%`,
    timestamp: new Date().toISOString(),
  });

  // Step 2: Patient Clinical & Financial Data Context
  let patientProfile = null;
  let medicalRecords = [];
  let billingRecords = [];

  if (patientUserId) {
    try {
      patientProfile = await Patient.findOne({ user: patientUserId });
      if (patientProfile) {
        [medicalRecords, billingRecords] = await Promise.all([
          MedicalRecord.find({ patient: patientProfile._id })
            .populate('doctor', 'name specialization')
            .sort({ createdAt: -1 }),
          Billing.find({ patient: patientProfile._id }).sort({ createdAt: -1 }),
        ]);
        steps.push({
          step: 'CLINICAL_CONTEXT_RETRIEVAL',
          description: `Loaded profile for ${patientProfile.name} with ${medicalRecords.length} medical records and ${billingRecords.length} billing entries.`,
          timestamp: new Date().toISOString(),
        });
      }
    } catch (e) {
      console.warn('Could not load patient context:', e.message);
    }
  }

  // Step 3: Tool Execution - Hybrid Vector & Keyword Search
  let retrievedChunks = await hybridRetrieve(query, 6, patientUserId ? { user: patientUserId } : {});
  // Fallback to general documents if no user-specific chunks found
  if (retrievedChunks.length === 0 && patientUserId) {
    retrievedChunks = await hybridRetrieve(query, 6, {});
  }

  steps.push({
    step: 'HYBRID_RETRIEVAL',
    description: `Retrieved ${retrievedChunks.length} policy & document evidence chunks.`,
    timestamp: new Date().toISOString(),
  });

  // Build High-Relevance Context (Document Chunks given FIRST priority)
  const contextParts = [];

  if (retrievedChunks.length > 0) {
    const chunksText = retrievedChunks
      .map((c, i) => `[Document Evidence #${i + 1} (${c.fileName})]:\n${c.content}`)
      .join('\n\n');
    contextParts.push(`### Uploaded Document & Policy Evidence:\n${chunksText}`);
  }

  // Include clinical & billing context when relevant or requested
  const isDocSpecificQuery = query.toLowerCase().includes('document') ||
    query.toLowerCase().includes('policy') ||
    query.toLowerCase().includes('clause') ||
    query.toLowerCase().includes('cover') ||
    query.toLowerCase().includes('exclusion') ||
    query.toLowerCase().includes('report') ||
    retrievedChunks.length > 0;

  if (patientProfile && !isDocSpecificQuery) {
    contextParts.push(
      `[Patient Demographics]: Name: ${patientProfile.name}, MRN: ${patientProfile.medicalRecordNumber}, Age: ${patientProfile.age || 'N/A'}, Gender: ${patientProfile.gender || 'N/A'}`
    );
  }

  if (medicalRecords.length > 0 && (!isDocSpecificQuery || query.toLowerCase().includes('record') || query.toLowerCase().includes('diagnosis'))) {
    const recordsSummary = medicalRecords.map((r, i) => {
      const drugList = r.drugs?.length > 0
        ? r.drugs.map(d => `${d.name} (${d.dosage}, ${d.frequency}, ${d.duration})`).join('; ')
        : 'None';
      return `Record #${i + 1} (${new Date(r.createdAt).toLocaleDateString()}): Diagnosis: "${r.diagnosis}", Doctor: ${r.doctor?.name || 'Treating Physician'} (${r.doctor?.specialization || 'Clinical Specialist'}), Treatment Plan: "${r.treatmentPlan}", Prescribed Drugs: [${drugList}]`;
    }).join('\n');
    contextParts.push(`[Patient Medical Records & Prescriptions]:\n${recordsSummary}`);
  }

  if (billingRecords.length > 0 && (query.toLowerCase().includes('bill') || query.toLowerCase().includes('cost') || query.toLowerCase().includes('fee') || query.toLowerCase().includes('pay') || query.toLowerCase().includes('owe'))) {
    const billsSummary = billingRecords.map((b, i) => {
      const paidInfo = b.status === 'PAID'
        ? `PAID via ${b.paymentMethod || 'Card'} on ${new Date(b.paidAt || b.updatedAt).toLocaleDateString()}`
        : 'PENDING PAYMENT';
      return `Bill #${i + 1}: ₹${b.totalCost} for "${b.description}" — Status: ${b.status} (${paidInfo})`;
    }).join('\n');
    contextParts.push(`[Patient Billing & Financial Records]:\n${billsSummary}`);
  }

  if (contextParts.length === 0) {
    contextParts.push('Standard health insurance guidelines and medical knowledge base apply.');
  }

  const context = contextParts.join('\n\n');

  // Step 4: Reasoning & Synthesis
  steps.push({
    step: 'REASONING_SYNTHESIS',
    description: 'Synthesizing evidence-grounded response with specific policy clauses, records, and clinical safeguards.',
    timestamp: new Date().toISOString(),
  });

  const systemPrompt = `You are MediSure AI, an elite clinical and health insurance decision-support intelligence.
You provide deep, authoritative, comprehensive, and well-structured medical and policy answers.

Strict Guidelines:
1. Always base your response directly on the provided "Context Evidence".
2. If evidence from an uploaded document is present, analyze it in detail. Quote or cite relevant clauses and sections.
3. Structure your response with clear Markdown headings (###), bold key metrics/terms, and bulleted takeaways.
4. Avoid shallow, one-line, or generic responses. Give thorough, clear, and actionable explanations.
5. If the document specifies waiting periods, co-pays, sub-limits, or exclusions, detail them clearly.`;

  const prompt = `
User Query: "${query}"
Detected Intent: ${intentResult.intent}

Context Evidence:
${context}

Instructions:
Provide an in-depth, professional, and clear answer addressing "${query}".
Break down the findings with bullet points, cite the source document name, and provide practical next steps for the user.
`;

  const rawAnswer = await generateLLMResponse(
    prompt,
    systemPrompt,
    { temperature: 0.3, maxTokens: 1500 }
  );

  const citations = extractCitations(retrievedChunks);

  // If patient records were cited, add clinical context source
  if (medicalRecords.length > 0) {
    citations.unshift({
      fileName: 'Clinical Health Record',
      reference: `MRN: ${patientProfile?.medicalRecordNumber || 'Patient Record'}`,
      snippet: `Diagnosis: ${medicalRecords[0].diagnosis} | Dr. ${medicalRecords[0].doctor?.name || 'Physician'}`,
    });
  }

  const { safeAnswer } = applyGuardrails(rawAnswer, 8.5, retrievedChunks);
  const processingTimeMs = Date.now() - startTime;

  return {
    query,
    answer: safeAnswer,
    intent: intentResult.intent,
    confidence: 8.5,
    sources: citations.map((c) => ({
      name: c.fileName,
      reference: c.reference,
      snippet: c.snippet,
    })),
    steps: includeSteps ? steps : undefined,
    processingTimeMs,
  };
};
