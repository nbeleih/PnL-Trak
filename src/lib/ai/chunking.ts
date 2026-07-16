/**
 * Splits text into chunks for embedding.
 *
 * Paragraph-aware: splits on blank lines first, packs paragraphs into
 * chunks up to maxChars, and hard-splits any single paragraph that is
 * longer than maxChars on sentence boundaries (falling back to raw
 * slicing). Deterministic and dependency-free so it can be unit tested.
 */

export const DEFAULT_CHUNK_CHARS = 1200

export function chunkText(
  text: string,
  maxChars: number = DEFAULT_CHUNK_CHARS
): string[] {
  const normalized = text.replace(/\r\n/g, "\n").trim()
  if (!normalized) return []
  if (normalized.length <= maxChars) return [normalized]

  const paragraphs = normalized
    .split(/\n{2,}/)
    .map((p) => p.trim())
    .filter(Boolean)

  const chunks: string[] = []
  let current = ""

  const flush = () => {
    if (current.trim()) chunks.push(current.trim())
    current = ""
  }

  for (const paragraph of paragraphs) {
    const pieces =
      paragraph.length > maxChars
        ? splitLongParagraph(paragraph, maxChars)
        : [paragraph]

    for (const piece of pieces) {
      if (current.length + piece.length + 2 > maxChars) flush()
      current = current ? `${current}\n\n${piece}` : piece
    }
  }
  flush()

  return chunks
}

function splitLongParagraph(paragraph: string, maxChars: number): string[] {
  const sentences = paragraph.match(/[^.!?]+[.!?]+(\s|$)|[^.!?]+$/g) ?? [
    paragraph,
  ]
  const pieces: string[] = []
  let current = ""

  for (const sentence of sentences) {
    if (sentence.length > maxChars) {
      if (current.trim()) pieces.push(current.trim())
      current = ""
      for (let i = 0; i < sentence.length; i += maxChars) {
        pieces.push(sentence.slice(i, i + maxChars).trim())
      }
      continue
    }
    if (current.length + sentence.length > maxChars) {
      if (current.trim()) pieces.push(current.trim())
      current = ""
    }
    current += sentence
  }
  if (current.trim()) pieces.push(current.trim())

  return pieces.filter(Boolean)
}
