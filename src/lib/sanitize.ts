/**
 * Basic input sanitization utility to prevent XSS.
 * Removes common dangerous HTML tags and escapes characters.
 */

/**
 * Escapes common HTML characters to prevent XSS in basic text insertion.
 */
export function escapeHtml(text: string): string {
  if (!text) return text;
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}

/**
 * Strips all HTML tags from a string.
 */
export function stripHtml(html: string): string {
  if (!html) return html;
  return html.replace(/<[^>]*>?/gm, "").trim();
}

/**
 * Complex data sanitizer for objects.
 * Recursively sanitizes all string values in an object using stripHtml.
 */
export function sanitizeData<T>(data: T): T {
  if (typeof data === "string") {
    return stripHtml(data) as unknown as T;
  }
  
  if (Array.isArray(data)) {
    return data.map((item) => sanitizeData(item)) as unknown as T;
  }
  
  if (data !== null && typeof data === "object") {
    const sanitizedObj: any = {};
    for (const key in data) {
      sanitizedObj[key] = sanitizeData((data as any)[key]);
    }
    return sanitizedObj as T;
  }
  
  return data;
}
