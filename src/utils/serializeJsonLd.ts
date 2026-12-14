/** Serialize JSON-LD without allowing data to close its containing script tag. */
export function serializeJsonLd(data: object): string {
  return JSON.stringify(data).replace(/</g, "\\u003c");
}
