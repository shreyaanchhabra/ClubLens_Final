export interface ClubPerson {
  role: string;
  email: string;
}

export interface ClubEvent {
  name: string;
  date: string;
  description: string;
  source: string;
  link?: string;
}

export interface ClubData {
  name: string;
  about: string;
  people: ClubPerson[];
  poEmail: string;
  applicationLink: string;
  requiredFiles: string;
  events: ClubEvent[];
  scrapedAt?: string;
}

export interface EvaluationData {
  score: number | null;
  score_reasoning: string;
  strengths: string[];
  weaknesses: string[];
  talking_points: string[];
  _error?: string;
}

export type ClubView = "brief" | "apply" | "updates";
