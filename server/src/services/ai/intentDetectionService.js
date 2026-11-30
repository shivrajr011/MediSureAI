export const QueryIntent = {
  POLICY_COVERAGE: 'POLICY_COVERAGE',
  BILLING_DISPUTE: 'BILLING_DISPUTE',
  DRUG_INTERACTION: 'DRUG_INTERACTION',
  TIMELINE_HISTORY: 'TIMELINE_HISTORY',
  CLINICAL_TREATMENT: 'CLINICAL_TREATMENT',
  GENERAL_MEDICAL: 'GENERAL_MEDICAL',
};

/**
 * Detects user intent using pattern heuristics and semantic keywords.
 */
export const detectIntent = (query) => {
  if (!query || typeof query !== 'string') {
    return { intent: QueryIntent.GENERAL_MEDICAL, confidence: 0.5 };
  }

  const q = query.toLowerCase();

  // Timeline / History check
  if (
    q.includes('timeline') ||
    q.includes('history') ||
    q.includes('summarize') ||
    q.includes('summary') ||
    q.includes('overview')
  ) {
    return { intent: QueryIntent.TIMELINE_HISTORY, confidence: 0.94 };
  }

  // Drug / Formulary check
  if (
    q.includes('drug') ||
    q.includes('medication') ||
    q.includes('prescription') ||
    q.includes('dosage') ||
    q.includes('side effect') ||
    q.includes('interaction') ||
    q.includes('generic') ||
    q.includes('substitute') ||
    q.includes('albuterol') ||
    q.includes('amoxicillin') ||
    q.includes('inhaler')
  ) {
    return { intent: QueryIntent.DRUG_INTERACTION, confidence: 0.95 };
  }

  // Billing / Dispute check
  if (
    q.includes('bill') ||
    q.includes('cost') ||
    q.includes('charge') ||
    q.includes('receipt') ||
    q.includes('pay') ||
    q.includes('dispute') ||
    q.includes('fee') ||
    q.includes('invoice') ||
    q.includes('claim status') ||
    q.includes('expense') ||
    q.includes('owed') ||
    q.includes('balance')
  ) {
    return { intent: QueryIntent.BILLING_DISPUTE, confidence: 0.92 };
  }

  // Clinical Treatment / Diagnosis check
  if (
    q.includes('treatment') ||
    q.includes('diagnosis') ||
    q.includes('doctor') ||
    q.includes('condition') ||
    q.includes('bronchitis') ||
    q.includes('asthma') ||
    q.includes('symptom')
  ) {
    return { intent: QueryIntent.CLINICAL_TREATMENT, confidence: 0.91 };
  }

  // Insurance / Coverage check
  if (
    q.includes('cover') ||
    q.includes('insurance') ||
    q.includes('policy') ||
    q.includes('claim') ||
    q.includes('exclusion') ||
    q.includes('waiting period') ||
    q.includes('copay') ||
    q.includes('deductible') ||
    q.includes('limit') ||
    q.includes('cashless')
  ) {
    return { intent: QueryIntent.POLICY_COVERAGE, confidence: 0.95 };
  }

  return { intent: QueryIntent.GENERAL_MEDICAL, confidence: 0.75 };
};
