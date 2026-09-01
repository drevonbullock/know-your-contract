export type Turn = { role: "user" | "assistant"; content: string };

export type Citation = {
  article: string;
  articleTitle: string | null;
  section: string | null;
  page: number;
};

export type Source = Citation & {
  content: string;
  score: number;
};

export type MetaEvent = {
  queryId: number | null;
  refusal: boolean;
  banner: boolean;
  citations: Citation[];
  sources: Source[];
};

export function citationLabel(c: Citation): string {
  const parts = [c.article];
  if (c.articleTitle) parts.push(`— ${c.articleTitle}`);
  if (c.section) parts.push(`· ${c.section}`);
  parts.push(`· p. ${c.page}`);
  return parts.join(" ");
}
