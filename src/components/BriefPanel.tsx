import { useState } from "react";
import { ClubData } from "@/types/club";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { FileText, Users, RefreshCw, CheckCircle2, Clock, ChevronDown, ChevronUp } from "lucide-react";
import { Button } from "@/components/ui/button";

const READ_MORE_THRESHOLD = 320;

function AboutText({ text }: { text: string }) {
  const [expanded, setExpanded] = useState(false);

  const paragraphs = text
    .split(/\n+/)
    .map((p) => p.trim())
    .filter(Boolean);

  const full = paragraphs.join(" ");
  const needsTruncation = full.length > READ_MORE_THRESHOLD;
  const preview = needsTruncation && !expanded ? full.slice(0, READ_MORE_THRESHOLD).trimEnd() + "…" : null;

  return (
    <div className="space-y-2">
      {preview ? (
        <p>{preview}</p>
      ) : (
        paragraphs.map((p, i) => <p key={i}>{p}</p>)
      )}
      {needsTruncation && (
        <button
          onClick={() => setExpanded((v) => !v)}
          className="flex items-center gap-1 text-[10px] uppercase tracking-wider text-primary hover:opacity-80 transition-opacity mt-1"
        >
          {expanded ? (
            <><ChevronUp className="w-3 h-3" /> Show less</>
          ) : (
            <><ChevronDown className="w-3 h-3" /> Read more</>
          )}
        </button>
      )}
    </div>
  );
}

function formatScrapedAt(iso: string): string {
  try {
    const d = new Date(iso);
    return d.toLocaleString(undefined, {
      month: "short", day: "numeric", year: "numeric",
      hour: "2-digit", minute: "2-digit",
    });
  } catch {
    return iso;
  }
}

interface BriefPanelProps {
  data: ClubData;
  onUpdate?: () => void;
  isUpdating?: boolean;
  upToDate?: boolean;
}

export default function BriefPanel({ data, onUpdate, isUpdating, upToDate }: BriefPanelProps) {
  return (
    <div className="space-y-8">
      {/* Cache status bar */}
      {data.scrapedAt && (
        <div className="flex items-center justify-between gap-3 border border-border rounded bg-card px-4 py-2.5 glow-border">
          <div className="flex items-center gap-2 text-[10px] text-muted-foreground">
            <Clock className="w-3 h-3 shrink-0" />
            <span>Last fetched: <span className="text-foreground">{formatScrapedAt(data.scrapedAt)}</span></span>
          </div>
          <div className="flex items-center gap-2">
            {upToDate && (
              <div className="flex items-center gap-1 text-[10px] text-green-500 uppercase tracking-wider">
                <CheckCircle2 className="w-3 h-3" />
                Up to date
              </div>
            )}
            {onUpdate && (
              <Button
                size="sm"
                variant="outline"
                disabled={isUpdating}
                onClick={onUpdate}
                className="h-6 text-[10px] uppercase tracking-wider px-2 gap-1"
              >
                <RefreshCw className={`w-3 h-3 ${isUpdating ? "animate-spin" : ""}`} />
                {isUpdating ? "Fetching..." : "Update"}
              </Button>
            )}
          </div>
        </div>
      )}

      {/* About */}
      <section>
        <div className="flex items-center gap-2 mb-3">
          <FileText className="w-4 h-4 text-primary" />
          <h2 className="text-sm font-bold uppercase tracking-[0.15em] text-foreground">About</h2>
        </div>
        <div className="border border-border rounded bg-card p-4 text-xs text-muted-foreground leading-relaxed min-h-[80px] glow-border">
          {data.about
            ? <AboutText text={data.about} />
            : <span>No data available</span>}
        </div>
      </section>

      {/* People */}
      <section>
        <div className="flex items-center gap-2 mb-3">
          <Users className="w-4 h-4 text-accent" />
          <h2 className="text-sm font-bold uppercase tracking-[0.15em] text-foreground">People</h2>
        </div>
        <div className="border border-border rounded overflow-hidden glow-border">
          <Table>
            <TableHeader>
              <TableRow className="bg-muted/50 border-b border-border">
                <TableHead className="text-[10px] uppercase tracking-[0.15em] text-primary font-bold w-[40%]">Name</TableHead>
                <TableHead className="text-[10px] uppercase tracking-[0.15em] text-primary font-bold">Email</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {data.people.length > 0 ? (
                data.people.map((person, i) => (
                  <TableRow key={i} className="border-b border-border/50 hover:bg-primary/5 transition-colors">
                    <TableCell className="text-xs font-medium text-foreground">{person.role}</TableCell>
                    <TableCell className="text-xs text-muted-foreground">{person.email}</TableCell>
                  </TableRow>
                ))
              ) : (
                <TableRow>
                  <TableCell colSpan={2} className="text-xs text-muted-foreground text-center py-6">No data available</TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </div>
      </section>
    </div>
  );
}
