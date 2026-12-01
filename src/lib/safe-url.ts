export function isSafeNavigationUrl(value: string): boolean {
  if (!value || value.length > 2048 || value.trim() !== value || /[\\\u0000-\u001f]/.test(value)) {
    return false;
  }

  // Internal navigation must be a root-relative path, never a protocol-relative URL.
  if (value.startsWith("/")) {
    return !value.startsWith("//") && !value.startsWith("/\\") && !value.includes("\\");
  }

  try {
    const url = new URL(value);
    return (url.protocol === "https:" || url.protocol === "http:") &&
      !url.username && !url.password;
  } catch {
    return false;
  }
}
