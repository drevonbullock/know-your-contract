// Escalation-banner detection. Two triggers, either is enough:
// 1. the question itself talks about discipline/grievance/deadline territory
// 2. retrieval surfaced chunks from the discipline/grievance/arbitration articles
const SENSITIVE_RX =
  /\b(griev\w*|disciplin\w*|discharg\w*|fired?|firing|terminat\w*|suspen\w*|arbitrat\w*|mediat\w*|write[- ]?ups?|written warning|warning notice|penalt\w*|time limits?|deadlines?)\b/i;

const SENSITIVE_ARTICLES = new Set([
  "Article XXIX", // Discharge and Penalties
  "Article XXXI", // Grievance Procedure
  "Article XXXIA", // Mediation
  "Article XXXIB", // Contract Interpretation and Policy Committee
  "Article XXXII", // Arbitration
]);

export function isSensitive(
  question: string,
  articles: (string | null)[]
): boolean {
  if (SENSITIVE_RX.test(question)) return true;
  return articles.some((a) => a !== null && SENSITIVE_ARTICLES.has(a));
}
