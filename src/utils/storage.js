// Restore earlier values if a later write fails. Each localStorage write is atomic.
export function writeStorageEntries(entries) {
  const previous = entries.map(([key]) => [key, localStorage.getItem(key)])
  let written = 0
  try {
    for (const [key, value] of entries) {
      localStorage.setItem(key, value)
      written++
    }
  } catch (error) {
    for (const [key, value] of previous.slice(0, written).reverse()) {
      try {
        if (value === null) localStorage.removeItem(key)
        else localStorage.setItem(key, value)
      } catch {
        // Storage access may have been revoked during the operation.
      }
    }
    throw error
  }
}
