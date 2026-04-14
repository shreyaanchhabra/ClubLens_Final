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
  college: string;
  about: string;
  people: ClubPerson[];
  poEmail: string;
  applicationLink: string;
  requiredFiles: string;
  events: ClubEvent[];
}

export type ClubView = "brief" | "apply" | "updates";
