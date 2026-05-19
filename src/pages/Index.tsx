import { useState } from "react";
import ClubSidebar from "@/components/ClubSidebar";
import BriefPanel from "@/components/BriefPanel";
import ApplyPanel from "@/components/ApplyPanel";
import UpdatesPanel from "@/components/UpdatesPanel";
import RightSidebar from "@/components/RightSidebar";
import { ClubView, ClubData, ClubEvent } from "@/types/club";
import { getClubData } from "@/data/sampleClubs";
import { apiUrl } from "@/lib/api";
import { Telescope, Scan, Loader2 } from "lucide-react";
import { toast } from "sonner";

interface Club {
  name: string;
  college: string;
}

const createEmptyClubData = (club: Club): ClubData => ({
  name: club.name,
  college: club.college,
  about: "",
  people: [],
  poEmail: "",
  applicationLink: "",
  requiredFiles: "",
  events: [] as ClubEvent[],
});

export default function Index() {
  const [clubs, setClubs] = useState<Club[]>([]);
  const [activeClub, setActiveClub] = useState<Club | null>(null);
  const [activeView, setActiveView] = useState<ClubView | null>(null);
  const [clubDataCache, setClubDataCache] = useState<Record<string, ClubData>>({});
  const [isScraping, setIsScraping] = useState(false);
  const [scrapingTarget, setScrapingTarget] = useState("");
  const [resumeAnalyzed, setResumeAnalyzed] = useState<Record<string, boolean>>({});
  const [sessionId, setSessionId] = useState<string | null>(null);

  const handleResumeAnalyzed = () => {
    if (activeClub) {
      setResumeAnalyzed((prev) => ({ ...prev, [`${activeClub.name}|${activeClub.college}`]: true }));
    }
  };

  const handleAddClub = async (name: string, college: string) => {
    if (clubs.length >= 10) return;
    if (clubs.some((c) => c.name === name && c.college === college)) return;
    setClubs((prev) => [...prev, { name, college }]);

    setIsScraping(true);
    setScrapingTarget(name);

    try {
      const res = await fetch(apiUrl("/scrape"), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ clubs: [name], session_id: sessionId })
      });
      if (res.ok) {
        const payload = await res.json();
        // Backend returns { session_id, clubs: [...] }.
        if (payload?.session_id) setSessionId(payload.session_id);
        const data = payload?.clubs ?? [];
        if (data && data.length > 0) {
          const agentClub = data[0];
          if (!agentClub.error) {
            const mappedData: ClubData = {
              name: agentClub.club_name || name,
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
            setClubDataCache((prev) => ({ ...prev, [`${name}|${college}`]: mappedData }));
            toast.success(`Agent has finished processing ${agentClub.club_name || name}!`);
          } else {
            toast.error(`Agent failed: ${agentClub.error}`);
          }
        }
      } else {
        toast.error("Agent failed to respond.");
      }
    } catch (e) {
      toast.error("Could not reach the scraping agent. Is the server running?");
    } finally {
      setIsScraping(false);
      setScrapingTarget("");
    }
  };

  const handleRemoveClub = (index: number) => {
    const removed = clubs[index];
    const next = clubs.filter((_, i) => i !== index);
    setClubs(next);
    if (activeClub?.name === removed.name && activeClub?.college === removed.college) {
      setActiveClub(null);
      setActiveView(null);
    }
  };

  const handleSelectView = (club: Club, view: ClubView) => {
    setActiveClub(club);
    setActiveView(view);
    const key = `${club.name}|${club.college}`;
    if (!clubDataCache[key]) {
      const data = getClubData(club.name, club.college);
      if (data) setClubDataCache((prev) => ({ ...prev, [key]: data }));
    }
  };

  const currentData = activeClub
    ? clubDataCache[`${activeClub.name}|${activeClub.college}`] ?? createEmptyClubData(activeClub)
    : null;

  return (
    <div className="flex min-h-screen bg-background">
      <ClubSidebar
        clubs={clubs}
        onAddClub={handleAddClub}
        onRemoveClub={handleRemoveClub}
        onSelectView={handleSelectView}
        activeClub={activeClub}
        isScraping={isScraping}
      />

      {/* Right panel */}
      <main className="flex-1 min-h-screen grid-bg relative">
        {/* Header */}
        <header className="border-b border-border px-8 py-5 backdrop-blur-sm bg-background/80 sticky top-0 z-10">
          <div className="flex items-center gap-3">
            <Scan className="w-5 h-5 text-primary" />
            <h1 className="text-lg font-bold tracking-[0.1em] uppercase text-foreground">
              Welcome to <span className="text-primary text-glow">ClubLens</span>
            </h1>
          </div>
          {activeClub && activeView && (
            <div className="flex items-center gap-2 mt-2">
              <div className="w-1.5 h-1.5 rounded-full bg-primary animate-pulse-glow" />
              <span className="text-[10px] uppercase tracking-[0.2em] text-muted-foreground">
                {activeClub.name} · {activeClub.college} · {activeView}
              </span>
            </div>
          )}
        </header>

        <div className="flex">
          {/* Main content */}
          <div className="flex-1 p-8 min-w-0 relative">
            {isScraping && (
              <div className="absolute inset-0 z-50 flex items-center justify-center bg-background/50 backdrop-blur-sm animate-in fade-in duration-200">
                <div className="flex flex-col items-center p-8 border border-primary/20 bg-card rounded-lg shadow-2xl glow-primary">
                  <Loader2 className="w-10 h-10 text-primary animate-spin mb-4" />
                  <h2 className="text-sm font-bold uppercase tracking-[0.15em] text-foreground mb-2">Agent is Processing</h2>
                  <p className="text-xs text-muted-foreground">Scraping data for {scrapingTarget}...</p>
                </div>
              </div>
            )}
            {!activeView || !activeClub ? (
              <div className="flex flex-col items-center justify-center py-24 text-center">
                <div className="w-20 h-20 rounded border border-primary/20 bg-primary/5 flex items-center justify-center mb-6 glow-primary">
                  <Telescope className="w-9 h-9 text-primary" />
                </div>
                <h2 className="text-sm font-bold uppercase tracking-[0.15em] text-foreground mb-3">
                  Get started by adding clubs you like!
                </h2>
                <p className="text-xs text-muted-foreground max-w-sm leading-relaxed">
                  Click <span className="text-primary">"Add"</span> in the sidebar to add up to 10 clubs.
                  Hover over any club to see Brief, Apply, or Updates.
                </p>
                <div className="mt-8 flex items-center gap-2 text-[9px] text-muted-foreground uppercase tracking-[0.2em]">
                  <div className="w-8 h-px bg-border" />
                  try "TQT" at "MIT" or "CSES" at "Stanford"
                  <div className="w-8 h-px bg-border" />
                </div>
              </div>
            ) : (
              <div className="animate-in fade-in duration-200">
                {activeView === "brief" && currentData && <BriefPanel data={currentData} />}
                {activeView === "apply" && currentData && (
                  <ApplyPanel data={currentData} sessionId={sessionId} onAnalyzed={handleResumeAnalyzed} />
                )}
                {activeView === "updates" && currentData && <UpdatesPanel data={currentData} />}
              </div>
            )}
          </div>

          {/* Right sidebar */}
          <div className="w-64 shrink-0 border-l border-border">
            <div className="sticky top-16 p-5">
              <RightSidebar
                activeView={activeView}
                currentData={currentData}
                activeClub={activeClub}
                resumeAnalyzed={
                  activeClub
                    ? (resumeAnalyzed[`${activeClub.name}|${activeClub.college}`] ?? false)
                    : false
                }
                onNavigate={(view) => activeClub && handleSelectView(activeClub, view)}
              />
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
