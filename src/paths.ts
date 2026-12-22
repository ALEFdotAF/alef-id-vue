const CONTROL_OR_BACKSLASH = /[\\\u0000-\u001F\u007F]/

function decodePath(value: string): string | undefined {
  try {
    return decodeURIComponent(value)
  } catch {
    return undefined
  }
}

function isSafeDecodedPath(value: string): boolean {
  return value.startsWith('/')
    && !value.startsWith('//')
    && !CONTROL_OR_BACKSLASH.test(value)
}

export function isSafeApplicationPath(
  value: string,
  options: { allowQueryAndHash?: boolean } = {},
): boolean {
  if (typeof value !== 'string' || value === '') return false
  if (!isSafeDecodedPath(value)) return false
  if (options.allowQueryAndHash !== true && (value.includes('?') || value.includes('#'))) return false
  const decoded = decodePath(value)
  return decoded !== undefined && isSafeDecodedPath(decoded)
}
