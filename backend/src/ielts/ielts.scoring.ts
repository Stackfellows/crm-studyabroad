export function roundToHalfBand(raw: number): number {
  return Math.round(raw * 2) / 2;
}

// Official British Council / IDP 40-question raw-score-to-band conversion
export function scoreToIeltsBand(
  correct: number,
  total: number,
  skill: "Listening" | "Reading",
  moduleType: string,
): number {
  if (total <= 0) return 0;
  const scaled40 = Math.round((correct / total) * 40);

  if (skill === "Listening") {
    if (scaled40 >= 39) return 9.0;
    if (scaled40 >= 37) return 8.5;
    if (scaled40 >= 35) return 8.0;
    if (scaled40 >= 32) return 7.5;
    if (scaled40 >= 30) return 7.0;
    if (scaled40 >= 26) return 6.5;
    if (scaled40 >= 23) return 6.0;
    if (scaled40 >= 18) return 5.5;
    if (scaled40 >= 16) return 5.0;
    if (scaled40 >= 13) return 4.5;
    if (scaled40 >= 10) return 4.0;
    return 3.5;
  }

  if (moduleType === "General Training") {
    if (scaled40 >= 40) return 9.0;
    if (scaled40 >= 39) return 8.5;
    if (scaled40 >= 37) return 8.0;
    if (scaled40 >= 36) return 7.5;
    if (scaled40 >= 34) return 7.0;
    if (scaled40 >= 32) return 6.5;
    if (scaled40 >= 30) return 6.0;
    if (scaled40 >= 27) return 5.5;
    if (scaled40 >= 23) return 5.0;
    if (scaled40 >= 19) return 4.5;
    if (scaled40 >= 15) return 4.0;
    return 3.5;
  }

  // Academic Reading
  if (scaled40 >= 39) return 9.0;
  if (scaled40 >= 37) return 8.5;
  if (scaled40 >= 35) return 8.0;
  if (scaled40 >= 33) return 7.5;
  if (scaled40 >= 30) return 7.0;
  if (scaled40 >= 27) return 6.5;
  if (scaled40 >= 23) return 6.0;
  if (scaled40 >= 19) return 5.5;
  if (scaled40 >= 15) return 5.0;
  if (scaled40 >= 13) return 4.5;
  if (scaled40 >= 10) return 4.0;
  return 3.5;
}

export function computeOverallBand(bands: Array<number | null | undefined>): number | null {
  const valid = bands.filter((b): b is number => typeof b === "number");
  if (valid.length === 0) return null;
  const avg = valid.reduce((a, b) => a + b, 0) / valid.length;
  // Official IELTS rounding: .25 -> .5, .75 -> next whole band
  return Math.round(avg * 2) / 2;
}

export function bandToCefr(band: number | null | undefined): string {
  if (typeof band !== "number") return "Pending";
  if (band >= 8.5) return "C2";
  if (band >= 7.0) return "C1";
  if (band >= 5.5) return "B2";
  if (band >= 4.0) return "B1";
  return "A2";
}

export interface ScorableSection {
  skill: string;
  questions: Array<{ id: string; correctAnswer: string | null }>;
}

export function evaluateObjectiveAttempt(
  sections: ScorableSection[],
  moduleType: string,
  answers: Record<string, string>,
) {
  const gradeSkill = (skill: "Listening" | "Reading") => {
    const qs = sections
      .filter((s) => s.skill === skill)
      .flatMap((s) => s.questions)
      .filter((q) => Boolean(q.correctAnswer));
    if (qs.length === 0) return { band: null as number | null, correct: 0, total: 0 };
    const correct = qs.filter((q) => {
      const expectedList = (q.correctAnswer ?? "")
        .split("|")
        .map((item) => item.trim().toLowerCase())
        .filter(Boolean);
      const actual = (answers[q.id] ?? "").trim().toLowerCase();
      return expectedList.length > 0 && expectedList.includes(actual);
    }).length;
    return {
      band: scoreToIeltsBand(correct, qs.length, skill, moduleType),
      correct,
      total: qs.length,
    };
  };

  const listeningResult = gradeSkill("Listening");
  const readingResult = gradeSkill("Reading");
  const hasSubjective = sections.some((s) => s.skill === "Writing" || s.skill === "Speaking");
  const overallBand = hasSubjective ? null : computeOverallBand([listeningResult.band, readingResult.band]);
  const status = hasSubjective ? "Submitted" : "Graded";

  return {
    listeningBand: listeningResult.band,
    readingBand: readingResult.band,
    overallBand,
    status,
    rawScores: {
      listeningCorrect: listeningResult.correct,
      listeningTotal: listeningResult.total,
      readingCorrect: readingResult.correct,
      readingTotal: readingResult.total,
    },
  };
}
