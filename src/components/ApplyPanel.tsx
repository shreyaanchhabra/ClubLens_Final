import { useState } from "react";
import { Button } from "@/components/ui/button";
import { ClubData } from "@/types/club";
import { Sparkles } from "lucide-react";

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
        `• Make sure your resume highlights relevant technical skills and projects.\n` +
        `• Keep your statement concise and focus on what you can contribute to the club.\n` +
        `• Mention any prior experience with similar organizations.\n` +
        `• If a transcript is needed, request an unofficial copy from your registrar early.`
      );
      setAnalyzing(false);
    }, 1200);
  };

  return (
    <div className="space-y-8">
      <section>
        <h2 className="text-xl font-semibold text-foreground mb-3">Application Link</h2>
        <div className="bg-muted rounded-lg p-4 text-sm text-primary break-all min-h-[48px]">
          <a href={data.applicationLink} target="_blank" rel="noopener noreferrer" className="underline underline-offset-2 hover:opacity-80">
            {data.applicationLink}
          </a>
        </div>
      </section>

      <section>
        <h2 className="text-xl font-semibold text-foreground mb-3">Required Files</h2>
        <div className="bg-muted rounded-lg p-4 text-sm text-muted-foreground leading-relaxed min-h-[48px]">
          {data.requiredFiles}
        </div>
      </section>

      <div>
        <Button onClick={handleAnalyze} disabled={analyzing} className="gap-2">
          <Sparkles className="w-4 h-4" />
          {analyzing ? "Analyzing…" : "Analyze"}
        </Button>
      </div>

      {suggestions && (
        <section className="animate-in fade-in slide-in-from-bottom-2 duration-300">
          <h3 className="text-lg font-semibold text-foreground mb-3">Suggestions</h3>
          <div className="bg-accent rounded-lg p-4 text-sm text-accent-foreground whitespace-pre-line leading-relaxed">
            {suggestions}
          </div>
        </section>
      )}
    </div>
  );
}
