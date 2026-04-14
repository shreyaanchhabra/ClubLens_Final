import { useState, useRef, useEffect } from "react";
import { User, Plus, ChevronRight, Terminal, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ClubView } from "@/types/club";

interface Club {
  name: string;
  college: string;
}

interface ClubSidebarProps {
  clubs: Club[];
  onAddClub: (name: string, college: string) => void;
  onRemoveClub: (index: number) => void;
  onSelectView: (club: Club, view: ClubView) => void;
  activeClub: Club | null;
  isScraping?: boolean;
}

export default function ClubSidebar({ clubs, onAddClub, onRemoveClub, onSelectView, activeClub, isScraping }: ClubSidebarProps) {
  const [adding, setAdding] = useState(false);
  const [clubName, setClubName] = useState("");
  const [collegeName, setCollegeName] = useState("");
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);
  const [popupPos, setPopupPos] = useState<{ top: number; left: number } | null>(null);
  const clubRefs = useRef<(HTMLDivElement | null)[]>([]);

  useEffect(() => {
    if (hoveredIndex !== null && clubRefs.current[hoveredIndex]) {
      const rect = clubRefs.current[hoveredIndex]!.getBoundingClientRect();
      setPopupPos({ top: rect.top, left: rect.right + 8 });
    } else {
      setPopupPos(null);
    }
  }, [hoveredIndex]);

  const handleAdd = () => {
    if (clubName.trim() && collegeName.trim() && clubs.length < 10) {
      onAddClub(clubName.trim(), collegeName.trim());
      setClubName("");
      setCollegeName("");
      setAdding(false);
    }
  };

  return (
    <>
      <aside className="w-72 min-h-screen bg-sidebar flex flex-col border-r border-sidebar-border relative">
        <div className="absolute inset-0 scanline pointer-events-none" />

        {/* User section */}
        <div className="p-4 border-b border-sidebar-border relative z-10">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded border border-primary/30 bg-primary/5 flex items-center justify-center glow-primary">
              <User className="w-4 h-4 text-primary" />
            </div>
            <div>
              <span className="text-xs font-semibold text-sidebar-foreground tracking-wide">USER</span>
              <div className="flex items-center gap-1 mt-0.5">
                <div className="w-1.5 h-1.5 rounded-full bg-primary animate-pulse-glow" />
                <span className="text-[10px] text-muted-foreground">online</span>
              </div>
            </div>
          </div>
        </div>

        {/* Clubs section */}
        <div className="flex-1 p-4 flex flex-col gap-3 relative z-10">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Terminal className="w-3 h-3 text-primary" />
              <h2 className="text-[10px] font-bold uppercase tracking-[0.2em] text-primary">Clubs</h2>
              <span className="text-[9px] text-muted-foreground border border-border rounded px-1.5 py-0.5">
                {clubs.length}/10
              </span>
            </div>
            {clubs.length < 10 && (
              <button
                disabled={isScraping}
                onClick={() => setAdding(true)}
                className="flex items-center gap-1 text-[10px] uppercase tracking-wider text-primary/70 hover:text-primary transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <Plus className="w-3 h-3" /> Add
              </button>
            )}
          </div>

          {adding && (
            <div className="border border-primary/20 rounded bg-sidebar-muted p-3 flex flex-col gap-2 glow-primary animate-in fade-in">
              <Input
                placeholder="club_name"
                value={clubName}
                disabled={isScraping}
                onChange={(e) => setClubName(e.target.value)}
                className="h-8 text-xs bg-background border-border text-foreground placeholder:text-muted-foreground font-mono"
              />
              <Input
                placeholder="college_name"
                value={collegeName}
                disabled={isScraping}
                onChange={(e) => setCollegeName(e.target.value)}
                className="h-8 text-xs bg-background border-border text-foreground placeholder:text-muted-foreground font-mono"
                onKeyDown={(e) => e.key === "Enter" && !isScraping && handleAdd()}
              />
              <div className="flex gap-2">
                <Button disabled={isScraping} size="sm" className="h-7 text-xs flex-1 font-mono uppercase tracking-wider" onClick={handleAdd}>
                  Confirm
                </Button>
                <Button disabled={isScraping} size="sm" variant="outline" className="h-7 text-xs font-mono uppercase tracking-wider" onClick={() => setAdding(false)}>
                  Cancel
                </Button>
              </div>
            </div>
          )}

          {/* Club list */}
          <div className="flex flex-col gap-1.5">
            {clubs.map((club, i) => {
              const isActive = activeClub?.name === club.name && activeClub?.college === club.college;
              return (
                <div
                  key={`${club.name}-${club.college}`}
                  ref={(el) => { clubRefs.current[i] = el; }}
                  onMouseEnter={() => setHoveredIndex(i)}
                  onMouseLeave={() => setHoveredIndex(null)}
                >
                  <div
                    className={`flex flex-col px-3 py-2.5 rounded border transition-all duration-200 ${
                      isActive
                        ? "border-primary/40 bg-primary/5 glow-primary"
                        : "border-transparent hover:border-border hover:bg-sidebar-muted"
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <div
                        className={`w-8 h-8 rounded flex items-center justify-center text-[11px] font-bold shrink-0 ${
                          isActive
                            ? "bg-primary text-primary-foreground"
                            : "bg-sidebar-muted text-sidebar-foreground border border-border"
                        }`}
                      >
                        {club.name.substring(0, 2).toUpperCase()}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-xs font-semibold text-sidebar-foreground truncate tracking-wide">{club.name}</p>
                        <p className="text-[9px] text-muted-foreground truncate tracking-wider uppercase">{club.college}</p>
                      </div>
                    </div>
                    <div className="flex justify-end mt-1">
                      <button
                        onClick={(e) => { e.stopPropagation(); onRemoveClub(i); }}
                        className="flex items-center gap-1 text-[9px] uppercase tracking-wider text-muted-foreground hover:text-destructive transition-colors"
                      >
                        <Trash2 className="w-3 h-3" /> Remove
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Bottom */}
        <div className="p-3 border-t border-sidebar-border relative z-10">
          <div className="text-[9px] text-muted-foreground text-center uppercase tracking-[0.2em]">ClubLens v1.0</div>
        </div>
      </aside>

      {/* Hover popup rendered as a portal-style fixed element outside sidebar */}
      {hoveredIndex !== null && popupPos && clubs[hoveredIndex] && (
        <div
          className="fixed z-[9999] border border-primary/20 bg-popover rounded shadow-2xl py-1 w-36 glow-primary animate-in fade-in slide-in-from-left-2 duration-100"
          style={{ top: popupPos.top, left: popupPos.left }}
          onMouseEnter={() => setHoveredIndex(hoveredIndex)}
          onMouseLeave={() => setHoveredIndex(null)}
        >
          <div className="text-[9px] text-muted-foreground uppercase tracking-[0.15em] px-3 py-1.5 border-b border-border">
            Actions
          </div>
          {(["brief", "apply", "updates"] as ClubView[]).map((view) => (
            <button
              key={view}
              onClick={() => onSelectView(clubs[hoveredIndex], view)}
              className="w-full text-left px-3 py-2 text-xs uppercase tracking-wider text-foreground hover:bg-primary/10 hover:text-primary transition-colors flex items-center justify-between"
            >
              {view}
              <ChevronRight className="w-3 h-3 opacity-30" />
            </button>
          ))}
        </div>
      )}
    </>
  );
}
