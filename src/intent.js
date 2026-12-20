// Common questions work offline. Unrecognized text can go to the local model.
export function routeQuestion(text) {
  const q = text.trim().toLowerCase()
  if (
    /diagnos|dement|démence|alzheimer|adhd|medical|médical|تشخيص|مرض|خرف/.test(
      q,
    )
  )
    return 'other'
  if (/\bwhy\b|pourquoi|لماذا|ليش/.test(q)) return 'why'
  if (
    /progress|accuracy|improv|how am i doing|results|résultats|précision|تقدم|نتائج|دقت/.test(
      q,
    )
  )
    return 'progress'
  if (
    /routine|what should|practice next|practise next|programme|entraîner|travailler|أتدرب|خطة/.test(
      q,
    )
  )
    return 'routine'
  return null
}
