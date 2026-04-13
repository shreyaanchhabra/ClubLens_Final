import { useState, useRef } from "react";
import { Button } from "@/components/ui/button";
import { ClubData } from "@/types/club";
import { Sparkles, Link2, Upload, Lightbulb, FileUp, X } from "lucide-react";

interface ApplyPanelProps {
  data: ClubData;
}

function extractResumeKeywords(text: string) {
  const lower = text.toLowerCase();
  const skills: string[] = [];
  const keywords = [
    "python", "java", "javascript", "typescript", "react", "node", "sql",
    "machine learning", "data analysis", "leadership", "management",
    "communication", "teamwork", "project management", "research",
    "design", "marketing", "finance", "engineering", "analytics",
    "consulting", "entrepreneurship", "product", "strategy", "c++",
    "html", "css", "aws", "docker", "git", "agile", "scrum",
  ];
  for (const kw of keywords) {
    if (lower.includes(kw)) skills.push(kw);
  }
  return skills;
}

function generateSuggestions(data: ClubData, resumeText: string | null): string {
  const lines: string[] = [];
  const clubName = data.name || "this club";

  // Brief-based suggestions
  if (data.about) {
    lines.push(`› ${clubName} focuses on "${data.about.slice(0, 80)}..." — tailor your application to align with this mission.`);
  } else {
    lines.push(`› Research ${clubName}'s mission and values before applying so you can speak to them directly.`);
  }

  if (data.people.length > 0) {
    const roles = data.people.map(p => p.role).join(", ");
    lines.push(`› The club has key roles: ${roles}. Consider reaching out to learn about the team culture.`);
  }

  // Resume-based suggestions
  if (resumeText) {
    const skills = extractResumeKeywords(resumeText);
    if (skills.length > 0) {
      lines.push(`› Your resume highlights: ${skills.slice(0, 5).join(", ")}. Emphasize these skills in your application to ${clubName}.`);

      if (data.about) {
        const aboutLower = data.about.toLowerCase();
        const matching = skills.filter(s => aboutLower.includes(s));
        if (matching.length > 0) {
          lines.push(`› Great match! Your skills in ${matching.join(", ")} directly align with ${clubName}'s focus.`);
        } else {
          lines.push(`› Consider highlighting how your ${skills[0]} experience can bring a fresh perspective to ${clubName}.`);
        }
      }
    } else {
      lines.push(`› Add more specific technical or leadership keywords to your resume to stand out.`);
    }
    lines.push(`› Ensure your resume is concise (1 page preferred) and error-free before submitting.`);
  } else {
    lines.push(`› Upload your resume above for personalized suggestions based on your skills and experience.`);
  }

  lines.push(`› Mention any prior experience with similar organizations or related projects.`);

  return lines.join("\n\n");
}

export default function ApplyPanel({ data }: ApplyPanelProps) {
  const [suggestions, setSuggestions] = useState<string | null>(null);
  const [analyzing, setAnalyzing] = useState(false);
  const [uploadedFile, setUploadedFile] = useState<File | null>(null);
  const [resumeText, setResumeText] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleAnalyze = () => {
    setAnalyzing(true);
    setTimeout(() => {
      setSuggestions(generateSuggestions(data, resumeText));
      setAnalyzing(false);
    }, 1200);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setUploadedFile(file);
      // Read text content from file
      const reader = new FileReader();
      reader.onload = (ev) => {
        const text = ev.target?.result as string;
        setResumeText(text || null);
      };
      reader.readAsText(file);
    }
  };

  const handleRemoveFile = () => {
    setUploadedFile(null);
    setResumeText(null);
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
            accept=".pdf,.doc,.docx,.txt"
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
              <span className="text-xs">Click to upload your resume (PDF, DOC, DOCX, TXT)</span>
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
