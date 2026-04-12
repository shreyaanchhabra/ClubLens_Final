import { ClubData } from "@/types/club";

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
      { name: "Quantum Hackathon", place: "Building 26, Room 110", time: "2026-05-10 10:00 AM" },
      { name: "Guest Lecture: Dr. Aaronson", place: "Kresge Auditorium", time: "2026-04-28 3:00 PM" },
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
      { name: "Spring Career Fair", place: "Huang Engineering Center", time: "2026-04-20 11:00 AM" },
      { name: "LeetCode Night", place: "Gates B01", time: "2026-05-02 7:00 PM" },
      { name: "Industry Panel", place: "Hewlett 200", time: "2026-05-15 4:00 PM" },
    ],
  },
};

export function getClubData(name: string, college: string): ClubData | null {
  return sampleClubDatabase[`${name}|${college}`] || null;
}
