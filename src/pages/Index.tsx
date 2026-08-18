import { useState } from "react";
import ClubSidebar from "@/components/ClubSidebar";
import BriefPanel from "@/components/BriefPanel";
import ApplyPanel from "@/components/ApplyPanel";
import UpdatesPanel from "@/components/UpdatesPanel";
import RightSidebar from "@/components/RightSidebar";
import { ClubView, ClubData, ClubEvent, EvaluationData } from "@/types/club";
import { getClubData } from "@/data/sampleClubs";
import { Telescope, Scan, Loader2 } from "lucide-react";
import { toast } from "sonner";

interface Club {
  name: string;
}

const createEmptyClubData = (club: Club): ClubData => ({
  name: club.name,
  about: "",
  people: [],
  poEmail: "",
  applicationLink: "",
  requiredFiles: "",
  events: [] as ClubEvent[],
});

function mapAgentClub(agentClub: any, name: string): ClubData {
  return {
    name: agentClub.club_name || name,
    about: agentClub.description || "",
    people: agentClub.key_people
      ? agentClub.key_people.map((p: any) => ({ role: p.name, email: p.email || "" }))
      : [],
    poEmail: agentClub.contact_email || "",
    applicationLink:
      agentClub.links?.application || agentClub.links?.linktree || agentClub.links?.website || "",
    requiredFiles: "Resume",
    events: agentClub.recent_events
      ? agentClub.recent_events.map((e: any) => ({
          name: e.name,
          date: e.date || "TBD",
          description: e.description || "",
          source: e.source || "website",
          link: e.link || null,
        }))
      : [],
    scrapedAt: new Date().toISOString(),
  };
}

export default function Index() {
  const [clubs, setClubs] = useState<Club[]>([]);
  const [activeClub, setActiveClub] = useState<Club | null>(null);
  const [activeView, setActiveView] = useState<ClubView | null>(null);
  const [clubDataCache, setClubDataCache] = useState<Record<string, ClubData>>({});
  const [isScraping, setIsScraping] = useState(false);
  const [scrapingTarget, setScrapingTarget] = useState("");
  const [updatingClub, setUpdatingClub] = useState<string | null>(null);
  const [upToDateClubs, setUpToDateClubs] = useState<Record<string, boolean>>({});

  // Lifted resume + evaluation state
  const [resumeFile, setResumeFile] = useState<File | null>(null);
  const [allEvaluations, setAllEvaluations] = useState<Record<string, EvaluationData>>({});
  const [isAnalyzing, setIsAnalyzing] = useState(false);

  const runEvaluation = async (file: File, currentClubs: Club[]) => {
    setIsAnalyzing(true);
    try {
      const formData = new FormData();
      formData.append("resume", file);
      const res = await fetch("http://localhost:8000/feedback", { method: "POST", body: formData });
      if (res.ok) {
        const result = await res.json();
        if (result?.clubs) {
          const newEvals: Record<string, EvaluationData> = {};
          for (const ev of result.clubs) {
            const match = currentClubs.find(
              (c) =>
                c.name.toLowerCase().includes(ev.club_name?.toLowerCase()) ||
                ev.club_name?.toLowerCase().includes(c.name.toLowerCase())
            );
            if (match) newEvals[match.name] = ev;
          }
          setAllEvaluations((prev) => ({ ...prev, ...newEvals }));
        }
      } else {
        toast.error("Failed to get evaluation from AI agent.");
      }
    } catch {
      toast.error("Server unresponsive. Is the backend running?");
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleAnalyze = async () => {
    if (!resumeFile) return;
    await runEvaluation(resumeFile, clubs);
  };

  const handleUploadFile = (file: File | null) => {
    setResumeFile(file);
  };

  const handleAddClub = async (name: string) => {
    if (clubs.length >= 10) return;
    if (clubs.some((c) => c.name === name)) return;
    const updatedClubs = [...clubs, { name }];
    setClubs(updatedClubs);
    setIsScraping(true);
    setScrapingTarget(name);

    try {
      const res = await fetch("http://localhost:8000/scrape", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ clubs: [name] }),
      });
      if (res.ok) {
        const data = await res.json();
        if (data?.[0] && !data[0].error) {
          const mapped = mapAgentClub(data[0], name);
          setClubDataCache((prev) => ({ ...prev, [name]: mapped }));
          toast.success(`Agent has finished processing ${mapped.name}!`);
          // Auto-evaluate if resume is already loaded
          if (resumeFile) {
            await runEvaluation(resumeFile, updatedClubs);
          }
        } else {
          toast.error(`Agent failed: ${data?.[0]?.error ?? "Unknown error"}`);
        }
      } else {
        toast.error("Agent failed to respond.");
      }
    } catch {
      toast.error("Could not reach the scraping agent. Is the server running?");
    } finally {
      setIsScraping(false);
      setScrapingTarget("");
    }
  };

  const handleUpdateClub = async (name: string) => {
    setUpdatingClub(name);
    setUpToDateClubs((prev) => { const n = { ...prev }; delete n[name]; return n; });

    try {
      const res = await fetch("http://localhost:8000/scrape", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ clubs: [name] }),
      });
      if (res.ok) {
        const data = await res.json();
        if (data?.[0] && !data[0].error) {
          const newData = mapAgentClub(data[0], name);
          const old = clubDataCache[name];
          const unchanged =
            old &&
            old.about === newData.about &&
            JSON.stringify(old.people) === JSON.stringify(newData.people) &&
            JSON.stringify(old.events) === JSON.stringify(newData.events);

          if (unchanged) {
            setClubDataCache((prev) => ({
              ...prev,
              [name]: { ...prev[name], scrapedAt: new Date().toISOString() },
            }));
            setUpToDateClubs((prev) => ({ ...prev, [name]: true }));
            toast.success(`${name} is already up to date.`);
          } else {
            setClubDataCache((prev) => ({ ...prev, [name]: newData }));
            toast.success(`${name} updated with new information.`);
          }
        } else {
          toast.error(`Update failed: ${data?.[0]?.error ?? "Unknown error"}`);
        }
      } else {
        toast.error("Agent failed to respond.");
      }
    } catch {
      toast.error("Could not reach the scraping agent. Is the server running?");
    } finally {
      setUpdatingClub(null);
    }
  };

  const handleRemoveClub = (index: number) => {
    const removed = clubs[index];
    const next = clubs.filter((_, i) => i !== index);
    setClubs(next);
    if (activeClub?.name === removed.name) {
      setActiveClub(null);
      setActiveView(null);
    }
  };

  const handleSelectView = (club: Club, view: ClubView) => {
    setActiveClub(club);
    setActiveView(view);
    if (!clubDataCache[club.name]) {
      const data = getClubData(club.name);
      if (data) setClubDataCache((prev) => ({ ...prev, [club.name]: data }));
    }
  };

  const currentData = activeClub
    ? clubDataCache[activeClub.name] ?? createEmptyClubData(activeClub)
    : null;

  const resumeAnalyzed = activeClub ? !!allEvaluations[activeClub.name] : false;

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
                {activeClub.name} · UCSD · {activeView}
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
                  Click <span className="text-primary">"Add"</span> in the sidebar to add up to 10 UCSD clubs.
                  Hover over any club to see Brief, Apply, or Updates.
                </p>
                <div className="mt-8 flex items-center gap-2 text-[9px] text-muted-foreground uppercase tracking-[0.2em]">
                  <div className="w-8 h-px bg-border" />
                  try "TQT" or "CSES"
                  <div className="w-8 h-px bg-border" />
                </div>
              </div>
            ) : (
              <div className="animate-in fade-in duration-200">
                {activeView === "brief" && currentData && (
                  <BriefPanel
                    data={currentData}
                    onUpdate={() => handleUpdateClub(activeClub.name)}
                    isUpdating={updatingClub === activeClub.name}
                    upToDate={upToDateClubs[activeClub.name] ?? false}
                  />
                )}
                {activeView === "apply" && currentData && (
                  <ApplyPanel
                    data={currentData}
                    resumeFile={resumeFile}
                    onUploadFile={handleUploadFile}
                    evaluation={allEvaluations[activeClub.name] ?? null}
                    isAnalyzing={isAnalyzing}
                    onAnalyze={handleAnalyze}
                  />
                )}
                {activeView === "updates" && currentData && <UpdatesPanel data={currentData} />}
              </div>
            )}
          </div>

          {/* Right sidebar */}
          <div className="w-64 shrink-0 border-l border-border">
            <div className="sticky top-16 p-5 overflow-y-auto max-h-[calc(100vh-4rem)]">
              <RightSidebar
                activeView={activeView}
                currentData={currentData}
                activeClub={activeClub}
                resumeAnalyzed={resumeAnalyzed}
                onNavigate={(view) => activeClub && handleSelectView(activeClub, view)}
                clubs={clubs}
                allEvaluations={allEvaluations}
              />
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
