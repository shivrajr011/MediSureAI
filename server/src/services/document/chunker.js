/**
 * Chunks text into smaller, overlapping segments suitable for retrieval and embedding.
 *
 * @param {string} text - Raw extracted document text
 * @param {number} chunkSize - Max characters per chunk (default 600)
 * @param {number} overlap - Overlap character size between consecutive chunks (default 80)
 * @returns {Array<{content: string, chunkIndex: number, startPosition: number, endPosition: number}>}
 */
export const chunkText = (text, chunkSize = 600, overlap = 80) => {
  if (!text || typeof text !== 'string') return [];

  const cleanedText = text.replace(/\r\n/g, '\n').replace(/\t/g, ' ');
  const chunks = [];
  let startIndex = 0;
  let chunkIndex = 0;

  while (startIndex < cleanedText.length) {
    let endIndex = startIndex + chunkSize;

    if (endIndex < cleanedText.length) {
      // Try to break cleanly at sentence end or paragraph end
      const naturalBreak = cleanedText.lastIndexOf('\n', endIndex);
      const periodBreak = cleanedText.lastIndexOf('. ', endIndex);
      
      if (naturalBreak > startIndex + chunkSize / 2) {
        endIndex = naturalBreak + 1;
      } else if (periodBreak > startIndex + chunkSize / 2) {
        endIndex = periodBreak + 2;
      }
    } else {
      endIndex = cleanedText.length;
    }

    const chunkContent = cleanedText.substring(startIndex, endIndex).trim();
    if (chunkContent.length > 20) {
      chunks.push({
        content: chunkContent,
        chunkIndex,
        startPosition: startIndex,
        endPosition: endIndex,
      });
      chunkIndex++;
    }

    if (endIndex >= cleanedText.length) break;
    startIndex = Math.max(endIndex - overlap, startIndex + 1);
  }

  return chunks;
};
