export function resolveModelSelection({ models, preferredModel, currentModel, recommendation } = {}) {
  const available = Array.isArray(models) ? models
    .map(item => typeof item?.name === "string" ? item.name : "")
    .filter(Boolean) : [];
  const has = value => typeof value === "string" && value.length > 0 && available.includes(value);
  const preferredModelAvailable = has(preferredModel);
  if (preferredModelAvailable) {
    return { model: preferredModel, source: "user", preferredModelAvailable: true };
  }
  if (has(currentModel)) {
    return { model: currentModel, source: "current", preferredModelAvailable };
  }
  if (has(recommendation)) {
    return { model: recommendation, source: "recommendation", preferredModelAvailable };
  }
  return { model: available[0] || "", source: available.length ? "fallback" : "none", preferredModelAvailable };
}
