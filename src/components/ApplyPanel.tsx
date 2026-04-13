import { useState } from "react";
import { Button } from "@/components/ui/button";
import { ClubData } from "@/types/club";
import { Sparkles, Link2, FileStack, Lightbulb } from "lucide-react";

interface ApplyPanelProps {
  data: ClubData;
}

export default function ApplyPanel({ data }: ApplyPanelProps) {
  const [suggestions, setSuggestions] = useState<string | null>(null);
  const [analyzing, setAnalyzing] = useState(false);

  const handleAnalyze = () => {
    setAnalyzing(true);
    setTimeout(() => {
      setSuggestions(
        `Based on the required files for ${data.name}:\n\n` +
        `› Make sure your resume highlights relevant technical skills and projects.\n` +
        `› Keep your statement concise and focus on what you can contribute to the club.\n` +
        `› Mention any prior experience with similar organizations.\n` +
        `› If a transcript is needed, request an unofficial copy from your registrar early.`
      );
      setAnalyzing(false);
    }, 1200);
  };

  return (
    <div className="space-y-8">
      {/* Heading 1: Application Link */}
      <section>
        <div className="flex items-center gap-2 mb-3">
          <Link2 className="w-4 h-4 text-primary" />
          <h2 className="text-sm font-bold uppercase tracking-[0.15em] text-foreground">Application Link</h2>
        </div>
        <div className="border border-border rounded bg-card p-4 text-xs break-all min-h-[48px] glow-border">
          {data.applicationLink ? (
            <a
              href={data.applicationLink}
              target="_blank"
              rel="noopener noreferrer"
              className="text-primary underline underline-offset-4 decoration-primary/30 hover:decoration-primary transition-colors"
            >
              {data.applicationLink}
            </a>
          ) : (
            <span className="text-muted-foreground">No data available</span>
          )}
        </div>
      </section>

      {/* Heading 2: Required Files */}
      <section>
        <div className="flex items-center gap-2 mb-3">
          <FileStack className="w-4 h-4 text-accent" />
          <h2 className="text-sm font-bold uppercase tracking-[0.15em] text-foreground">Required Files</h2>
        </div>
        <div className="border border-border rounded bg-card p-4 text-xs text-muted-foreground leading-relaxed min-h-[48px] glow-border">
          {data.requiredFiles || "No data available"}
        </div>
      </section>

      {/* Analyze button */}
      <div>
        <Button
          onClick={handleAnalyze}
          disabled={analyzing}
          className="gap-2 uppercase tracking-[0.15em] text-[11px] font-bold h-10 px-6"
        >
          <Sparkles className="w-4 h-4" />
          {analyzing ? "Analyzing..." : "Analyze"}
        </Button>
      </div>

      {/* Heading 3: Suggestions */}
      <section className={suggestions ? "animate-in fade-in slide-in-from-bottom-2 duration-300" : ""}>
        <div className="flex items-center gap-2 mb-3">
          <Lightbulb className="w-4 h-4 text-primary" />
          <h3 className="text-sm font-bold uppercase tracking-[0.15em] text-foreground">Suggestions</h3>
        </div>
        <div
          className={`rounded border p-4 text-xs leading-relaxed whitespace-pre-line ${
            suggestions
              ? "border-primary/20 bg-primary/5 text-foreground glow-primary"
              : "border-border bg-card text-muted-foreground glow-border"
          }`}
        >
          {suggestions || "No data available"}
        </div>
      </section>
    </div>
  );
}
