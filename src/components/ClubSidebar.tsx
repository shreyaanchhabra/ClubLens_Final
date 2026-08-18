import { useState, useRef } from "react";
import { User, Plus, Terminal, Trash2, FileText, Sparkles, Calendar } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ClubView } from "@/types/club";

interface Club {
  name: string;
}

interface ClubSidebarProps {
  clubs: Club[];
  onAddClub: (name: string) => void;
  onRemoveClub: (index: number) => void;
  onSelectView: (club: Club, view: ClubView) => void;
  activeClub: Club | null;
  isScraping?: boolean;
}

const VIEW_CONFIG: { view: ClubView; label: string; Icon: React.ElementType }[] = [
  { view: "brief",   label: "Brief",   Icon: FileText },
  { view: "apply",   label: "Apply",   Icon: Sparkles },
  { view: "updates", label: "Updates", Icon: Calendar },
];

export default function ClubSidebar({ clubs, onAddClub, onRemoveClub, onSelectView, activeClub, isScraping }: ClubSidebarProps) {
  const [adding, setAdding] = useState(false);
  const [clubName, setClubName] = useState("");
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);
  const leaveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const scheduleLeave = () => {
    leaveTimer.current = setTimeout(() => setHoveredIndex(null), 120);
  };
  const cancelLeave = (i: number) => {
    if (leaveTimer.current) clearTimeout(leaveTimer.current);
    setHoveredIndex(i);
  };

  const handleAdd = () => {
    if (clubName.trim() && clubs.length < 10) {
      onAddClub(clubName.trim());
      setClubName("");
      setAdding(false);
    }
  };

  return (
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
              onKeyDown={(e) => e.key === "Enter" && !isScraping && handleAdd()}
              className="h-8 text-xs bg-background border-border text-foreground placeholder:text-muted-foreground font-mono"
              autoFocus
            />
            <div className="flex gap-2">
              <Button disabled={isScraping} size="sm" className="h-7 text-xs flex-1 font-mono uppercase tracking-wider" onClick={handleAdd}>
                Confirm
              </Button>
              <Button disabled={isScraping} size="sm" variant="outline" className="h-7 text-xs font-mono uppercase tracking-wider" onClick={() => { setAdding(false); setClubName(""); }}>
                Cancel
              </Button>
            </div>
          </div>
        )}

        {/* Club list */}
        <div className="flex flex-col gap-1.5">
          {clubs.map((club, i) => {
            const isActive = activeClub?.name === club.name;
            const isHovered = hoveredIndex === i;

            return (
              <div
                key={club.name}
                onMouseEnter={() => cancelLeave(i)}
                onMouseLeave={scheduleLeave}
                className={`rounded border transition-all duration-150 overflow-hidden ${
                  isActive
                    ? "border-primary/40 bg-primary/5 glow-primary"
                    : isHovered
                    ? "border-border bg-sidebar-muted"
                    : "border-transparent"
                }`}
              >
                {/* Club identity row */}
                <div className="flex items-center gap-3 px-3 py-2.5">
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
                    <p className="text-[9px] text-muted-foreground uppercase tracking-wider">UCSD</p>
                  </div>
                  {/* Delete — only shown on hover */}
                  {isHovered && (
                    <button
                      onClick={(e) => { e.stopPropagation(); onRemoveClub(i); }}
                      className="shrink-0 text-muted-foreground hover:text-destructive transition-colors p-1 rounded"
                      title="Remove"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>

                {/* Inline action buttons — slide in on hover */}
                {isHovered && (
                  <div className="flex border-t border-border/40 animate-in fade-in slide-in-from-top-1 duration-100">
                    {VIEW_CONFIG.map(({ view, label, Icon }) => (
                      <button
                        key={view}
                        onClick={() => onSelectView(club, view)}
                        className={`flex-1 flex flex-col items-center gap-1 py-2 text-[10px] uppercase tracking-wider transition-colors
                          ${activeClub?.name === club.name && ""}
                          text-muted-foreground hover:text-primary hover:bg-primary/5`}
                      >
                        <Icon className="w-3.5 h-3.5" />
                        {label}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Bottom */}
      <div className="p-3 border-t border-sidebar-border relative z-10">
        <div className="text-[9px] text-muted-foreground text-center uppercase tracking-[0.2em]">ClubLens v1.0 · UCSD</div>
      </div>
    </aside>
  );
}
