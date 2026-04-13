import { useState, useRef } from "react";
import { Button } from "@/components/ui/button";
import { ClubData } from "@/types/club";
import { Sparkles, Link2, Upload, Lightbulb, FileUp, X } from "lucide-react";

interface ApplyPanelProps {
  data: ClubData;
}

export default function ApplyPanel({ data }: ApplyPanelProps) {
  const [suggestions, setSuggestions] = useState<string | null>(null);
  const [analyzing, setAnalyzing] = useState(false);
  const [uploadedFile, setUploadedFile] = useState<File | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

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

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) setUploadedFile(file);
  };

  const handleRemoveFile = () => {
    setUploadedFile(null);
    if (fileInputRef.current) fileInputRef.current.value = "";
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

      {/* Heading 2: Upload Resume */}
      <section>
        <div className="flex items-center gap-2 mb-3">
          <Upload className="w-4 h-4 text-accent" />
          <h2 className="text-sm font-bold uppercase tracking-[0.15em] text-foreground">Upload Resume</h2>
        </div>
        <div className="border border-border rounded bg-card p-4 glow-border">
          <input
            ref={fileInputRef}
            type="file"
            accept=".pdf,.doc,.docx"
            onChange={handleFileChange}
            className="hidden"
            id="resume-upload"
          />
          {uploadedFile ? (
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2 text-xs text-foreground">
                <FileUp className="w-4 h-4 text-primary" />
                <span className="truncate max-w-[200px]">{uploadedFile.name}</span>
                <span className="text-muted-foreground">({(uploadedFile.size / 1024).toFixed(1)} KB)</span>
              </div>
              <button
                onClick={handleRemoveFile}
                className="text-muted-foreground hover:text-destructive transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          ) : (
            <label
              htmlFor="resume-upload"
              className="flex flex-col items-center justify-center gap-2 py-4 cursor-pointer text-muted-foreground hover:text-primary transition-colors"
            >
              <FileUp className="w-6 h-6" />
              <span className="text-xs">Click to upload your resume (PDF, DOC, DOCX)</span>
            </label>
          )}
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
