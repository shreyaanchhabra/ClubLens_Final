import { useState } from "react";
import ClubSidebar from "@/components/ClubSidebar";
import BriefPanel from "@/components/BriefPanel";
import ApplyPanel from "@/components/ApplyPanel";
import UpdatesPanel from "@/components/UpdatesPanel";
import { ClubView, ClubData } from "@/types/club";
import { getClubData } from "@/data/sampleClubs";
import { Telescope, Scan } from "lucide-react";

interface Club {
  name: string;
  college: string;
}

export default function Index() {
  const [clubs, setClubs] = useState<Club[]>([]);
  const [activeClub, setActiveClub] = useState<Club | null>(null);
  const [activeView, setActiveView] = useState<ClubView | null>(null);
  const [clubDataCache, setClubDataCache] = useState<Record<string, ClubData>>({});

  const handleAddClub = (name: string, college: string) => {
    if (clubs.length >= 10) return;
    if (clubs.some((c) => c.name === name && c.college === college)) return;
    setClubs([...clubs, { name, college }]);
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

  const currentData = activeClub ? clubDataCache[`${activeClub.name}|${activeClub.college}`] : null;

  return (
    <div className="flex min-h-screen bg-background">
      <ClubSidebar
        clubs={clubs}
        onAddClub={handleAddClub}
        onRemoveClub={handleRemoveClub}
        onSelectView={handleSelectView}
        activeClub={activeClub}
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

        <div className="p-8 max-w-3xl">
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
          ) : !currentData ? (
            <div className="flex flex-col items-center justify-center py-24 text-center">
              <p className="text-xs text-muted-foreground">
                No data available for <span className="text-primary font-bold">{activeClub.name}</span> at{" "}
                <span className="text-primary font-bold">{activeClub.college}</span>.
              </p>
              <p className="text-[10px] text-muted-foreground mt-2">
                Try adding "TQT" at "MIT" or "CSES" at "Stanford" for sample data.
              </p>
            </div>
          ) : (
            <div className="animate-in fade-in duration-200">
              {activeView === "brief" && <BriefPanel data={currentData} />}
              {activeView === "apply" && <ApplyPanel data={currentData} />}
              {activeView === "updates" && <UpdatesPanel data={currentData} />}
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
