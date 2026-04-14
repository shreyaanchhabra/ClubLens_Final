import { ClubData } from "@/types/club";
import agentClubData from "./club_data.json";

export const sampleClubDatabase: Record<string, ClubData> = {
  "TQT|MIT": {
    name: "TQT",
    college: "MIT",
    about: "The Quantum Thinkers (TQT) is a student-run club dedicated to exploring quantum computing, quantum information theory, and their real-world applications. We host weekly seminars, hackathons, and reading groups.",
    people: [
      { role: "President", email: "president@tqt.mit.edu" },
      { role: "Vice President", email: "vp@tqt.mit.edu" },
      { role: "Secretary", email: "sec@tqt.mit.edu" },
    ],
    poEmail: "po@tqt.mit.edu",
    applicationLink: "https://forms.tqt.mit.edu/apply",
    requiredFiles: "Resume (PDF), Statement of Interest (max 500 words), Transcript (unofficial accepted)",
    events: [
      { name: "Quantum Hackathon", date: "2026-05-10", description: "Annual hackathon focused on quantum computing challenges held in Building 26.", source: "website" },
      { name: "Guest Lecture: Dr. Aaronson", date: "2026-04-28", description: "Scott Aaronson speaks on recent advances in quantum complexity theory.", source: "website" },
    ],
  },
  "CSES|Stanford": {
    name: "CSES",
    college: "Stanford",
    about: "Computer Science Engineering Society (CSES) connects students with industry professionals, organizes career fairs, coding competitions, and technical workshops throughout the academic year.",
    people: [
      { role: "Chair", email: "chair@cses.stanford.edu" },
      { role: "Events Lead", email: "events@cses.stanford.edu" },
    ],
    poEmail: "contact@cses.stanford.edu",
    applicationLink: "https://cses.stanford.edu/join",
    requiredFiles: "Resume (PDF), Short Essay on why you want to join (max 300 words)",
    events: [
      { name: "Spring Career Fair", date: "2026-04-20", description: "Annual career fair connecting students with top tech companies at Huang Engineering Center.", source: "website" },
      { name: "LeetCode Night", date: "2026-05-02", description: "Collaborative competitive programming session open to all skill levels.", source: "website" },
      { name: "Industry Panel", date: "2026-05-15", description: "Panel of industry professionals discussing career paths in software engineering.", source: "website" },
    ],
  },
};

export function getClubData(name: string, college: string): ClubData | null {
  const agentClub = (agentClubData as any[]).find(
    (c: any) => c.club_name?.toLowerCase().includes(name.toLowerCase()) || name.toLowerCase().includes(c.club_name?.toLowerCase())
  );

  if (agentClub) {
    return {
      name: agentClub.club_name,
      college: college,
      about: agentClub.description || "",
      people: agentClub.key_people ? agentClub.key_people.map((p: any) => ({
        role: p.name,
        email: p.email || ""
      })) : [],
      poEmail: agentClub.contact_email || "",
      applicationLink: agentClub.links?.application || agentClub.links?.linktree || agentClub.links?.website || "",
      requiredFiles: "Resume",
      events: agentClub.recent_events ? agentClub.recent_events.map((e: any) => ({
        name: e.name,
        date: e.date || "TBD",
        description: e.description || "",
        source: e.source || "website",
        link: e.link || null,
      })) : [],
    };
  }

  return sampleClubDatabase[`${name}|${college}`] || null;
}
