export function normalizeOcrText(text) {
  return String(text).normalize("NFKC").replace(/[\u064b-\u065f\u0670\u0640]/gu, "").replace(/\s+/gu, " ").trim();
}

export function editDistance(left, right) {
  const a = Array.from(left);
  const b = Array.from(right);
  let row = Array.from({ length: b.length + 1 }, (_, index) => index);
  for (let i = 1; i <= a.length; i++) {
    const next = [i];
    for (let j = 1; j <= b.length; j++) {
      next[j] = Math.min(next[j - 1] + 1, row[j] + 1, row[j - 1] + Number(a[i - 1] !== b[j - 1]));
    }
    row = next;
  }
  return row[b.length];
}

export function scorePrintedFixture(fixture, actual, { failed = false, latencyMs = 0 } = {}) {
  const expected = normalizeOcrText(fixture.text);
  const observed = normalizeOcrText(actual);
  const expectedChars = Array.from(expected);
  const expectedWords = expected ? expected.split(" ") : [];
  const observedWords = observed ? observed.split(" ") : [];
  const charErrors = editDistance(expectedChars, Array.from(observed));
  const wordErrors = editDistance(expectedWords, observedWords);
  return {
    name: fixture.name,
    quality: fixture.quality,
    characters: expectedChars.length,
    charErrors,
    CER: expectedChars.length ? charErrors / expectedChars.length : null,
    words: expectedWords.length,
    wordErrors,
    WER: expectedWords.length ? wordErrors / expectedWords.length : null,
    exactMatch: expected === observed,
    abstained: !observed,
    failed,
    latencyMs: Math.round(Math.max(0, latencyMs))
  };
}

function summarize(rows, quality) {
  const characters = rows.reduce((sum, row) => sum + row.characters, 0);
  const words = rows.reduce((sum, row) => sum + row.words, 0);
  const charErrors = rows.reduce((sum, row) => sum + row.charErrors, 0);
  const wordErrors = rows.reduce((sum, row) => sum + row.wordErrors, 0);
  const images = rows.length;
  const failures = rows.filter(row => row.failed).length;
  const abstentions = rows.filter(row => row.abstained).length;
  const exactMatches = rows.filter(row => row.exactMatch).length;
  const report = {
    images,
    failures,
    exactMatches,
    exactMatchRate: images ? exactMatches / images : null,
    coverage: images ? (images - abstentions) / images : null,
    CER: characters ? charErrors / characters : null,
    WER: words ? wordErrors / words : null,
    meanLatencyMs: images ? Math.round(rows.reduce((sum, row) => sum + row.latencyMs, 0) / images) : null
  };
  if (quality === "printed") {
    report.CERGate = 0.3;
    report.passesGate = images > 0 && rows.every(row => !row.failed && row.CER !== null && row.CER <= report.CERGate);
  }
  return report;
}

export function summarizePrintedResults(rows) {
  return {
    printed: summarize(rows.filter(row => row.quality === "printed"), "printed"),
    lowResolution: summarize(rows.filter(row => row.quality === "low-resolution"), "low-resolution"),
    all: summarize(rows, "all")
  };
}
