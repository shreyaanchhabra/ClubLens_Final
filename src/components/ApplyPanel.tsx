import { useState, useRef } from "react";
import { Button } from "@/components/ui/button";
import { ClubData } from "@/types/club";
import { apiUrl } from "@/lib/api";
import { toast } from "sonner";
import { Sparkles, Link2, Upload, FileUp, X, Target, CheckCircle2, XCircle, MessageSquare } from "lucide-react";

interface ApplyPanelProps {
  data: ClubData;
  sessionId: string | null;
  onAnalyzed?: () => void;
}

interface EvaluationData {
  score: number | null;
  score_reasoning: string;
  strengths: string[];
  weaknesses: string[];
  talking_points: string[];
  _error?: string;
}

export default function ApplyPanel({ data, sessionId, onAnalyzed }: ApplyPanelProps) {
  const [evaluation, setEvaluation] = useState<EvaluationData | null>(null);
  const [analyzing, setAnalyzing] = useState(false);
  const [hasAnalyzed, setHasAnalyzed] = useState(false);
  const [uploadedFile, setUploadedFile] = useState<File | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleAnalyze = async () => {
    if (!uploadedFile) {
      toast.error("Please upload your resume to begin evaluation!");
      return;
    }
    if (!sessionId) {
      toast.error("No active session. Please add a club first.");
      return;
    }
    setAnalyzing(true);
    setHasAnalyzed(false);

    try {
      const formData = new FormData();
      formData.append("resume", uploadedFile);
      formData.append("session_id", sessionId);

      const res = await fetch(apiUrl("/feedback"), {
        method: "POST",
        body: formData,
      });

      if (res.ok) {
        const result = await res.json();
        if (result && result.clubs) {
          const foundEval = result.clubs.find(
            (c: any) => c.club_name?.toLowerCase().includes(data.name.toLowerCase()) || data.name.toLowerCase().includes(c.club_name?.toLowerCase())
          );
          setEvaluation(foundEval || null);
          setHasAnalyzed(true);
          onAnalyzed?.();
        } else {
          setEvaluation(null);
          setHasAnalyzed(true);
        }
      } else {
        toast.error("Failed to get response from AI agent.");
        setHasAnalyzed(true);
      }
    } catch (e) {
      toast.error("Server unresponsive. Is the backend running?");
      setHasAnalyzed(true);
    } finally {
      setAnalyzing(false);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setUploadedFile(file);
    }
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

      {/* Analyze Component Results */}
      {evaluation && evaluation.score !== null && (
        <div className="space-y-6 animate-in fade-in slide-in-from-bottom-2 duration-300 relative">
          
          {/* Beautiful Score section */}
          <div className="flex flex-col md:flex-row items-center md:items-start gap-8 border border-primary/20 bg-primary/5 rounded-lg p-6 glow-primary">
            <div className="flex flex-col items-center justify-center shrink-0 mt-2">
               <div className="relative w-28 h-28 flex items-center justify-center">
                 <svg className="absolute inset-0 w-full h-full transform -rotate-90">
                   {/* Background Circle */}
                   <circle cx="56" cy="56" r="50" stroke="currentColor" strokeWidth="8" fill="transparent" className="text-primary/10" />
                   {/* Progress Circle */}
                   <circle 
                     cx="56" cy="56" r="50" 
                     stroke="currentColor" 
                     strokeWidth="8" 
                     fill="transparent" 
                     className="text-primary transition-all duration-1000 ease-out" 
                     strokeLinecap="round"
                     strokeDasharray="314" 
                     strokeDashoffset={`${314 - (314 * (evaluation.score || 0)) / 10}`} 
                   />
                 </svg>
                 <div className="flex items-baseline">
                   <span className="text-4xl font-bold text-primary text-glow">{evaluation.score}</span>
                   <span className="text-sm font-bold text-primary/50 ml-1">/10</span>
                 </div>
               </div>
            </div>
            
            <div className="flex flex-col flex-1">
              <h3 className="text-sm font-bold uppercase tracking-[0.15em] text-foreground mb-3 flex items-center gap-2">
                <Target className="w-4 h-4 text-primary" />
                Score Reasoning
              </h3>
              <div className="bg-card/50 border border-border p-4 rounded text-sm text-muted-foreground leading-relaxed italic glow-border">
                "{evaluation.score_reasoning || "No reasoning provided."}"
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
             {/* Strengths */}
             <div className="border border-border bg-card rounded-lg p-5 glow-border hover:border-green-500/30 transition-colors">
                <h3 className="text-xs font-bold uppercase tracking-[0.15em] text-foreground mb-4 flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-green-500 font-bold" />
                  STRENGTHS
                </h3>
                <ul className="space-y-3">
                  {evaluation.strengths?.length > 0 ? evaluation.strengths.map((s, i) => (
                    <li key={i} className="text-xs text-muted-foreground flex items-start gap-2 leading-relaxed">
                      <span className="text-green-500 mt-0.5 font-black shrink-0">+</span>
                      <span>{s}</span>
                    </li>
                  )) : (
                    <span className="text-muted-foreground text-xs italic">No specific strengths highlighted</span>
                  )}
                </ul>
             </div>

             {/* Weaknesses */}
             <div className="border border-border bg-card rounded-lg p-5 glow-border hover:border-red-500/30 transition-colors">
                <h3 className="text-xs font-bold uppercase tracking-[0.15em] text-foreground mb-4 flex items-center gap-2">
                  <XCircle className="w-4 h-4 text-red-500 font-bold" />
                  WEAKNESSES
                </h3>
                <ul className="space-y-3">
                  {evaluation.weaknesses?.length > 0 ? evaluation.weaknesses.map((w, i) => (
                    <li key={i} className="text-xs text-muted-foreground flex items-start gap-2 leading-relaxed">
                      <span className="text-red-500 mt-0.5 font-black shrink-0">-</span>
                      <span>{w}</span>
                    </li>
                  )) : (
                    <span className="text-muted-foreground text-xs italic">No specific weaknesses found</span>
                  )}
                </ul>
             </div>
          </div>

          {/* Talking Points */}
          <div className="border border-border bg-card rounded-lg p-6 glow-border hover:border-blue-500/30 transition-colors">
            <h3 className="text-xs font-bold uppercase tracking-[0.15em] text-foreground mb-5 flex items-center gap-2">
              <MessageSquare className="w-4 h-4 text-blue-500" />
              TALKING POINTS FOR INTERVIEW
            </h3>
            <div className="grid gap-3">
              {evaluation.talking_points?.length > 0 ? evaluation.talking_points.map((t, i) => (
                <div key={i} className="text-xs text-muted-foreground flex items-start gap-3 bg-muted/30 hover:bg-muted/50 transition-colors p-3.5 rounded border border-border/50">
                  <span className="text-blue-500 font-bold tracking-widest uppercase text-[10px] shrink-0 mt-0.5">#{i+1}</span>
                  <span className="leading-relaxed">{t}</span>
                </div>
              )) : (
                <span className="text-muted-foreground text-xs italic">No talking points generated</span>
              )}
            </div>
          </div>
        </div>
      )}

      {/* API Error Component */}
      {evaluation && evaluation.score === null && evaluation._error && (
        <div className="animate-in fade-in slide-in-from-bottom-2 duration-300">
          <div className="border border-destructive/30 bg-destructive/5 rounded-lg p-6 glow-border">
            <h3 className="text-sm font-bold uppercase tracking-[0.15em] text-destructive mb-3 flex items-center gap-2">
              <XCircle className="w-5 h-5" />
              Evaluation Engine Failure
            </h3>
            <p className="text-xs text-muted-foreground mb-4 leading-relaxed">
              The AI Agent failed to properly evaluate the resume. This usually happens if the AI model hallucinated or produced an invalid response format that the backend could not parse securely.
            </p>
            <div className="bg-background rounded border border-border p-3 overflow-auto max-h-40">
              <code className="text-[10px] text-destructive font-mono whitespace-pre-wrap break-words">
                {evaluation._error}
              </code>
            </div>
            <p className="text-[10px] text-muted-foreground uppercase tracking-widest mt-4 text-right">
              Please click analyze to retry
            </p>
          </div>
        </div>
      )}

      {/* Fallback if analysis clicked but no data found in agent outputs */}
      {!evaluation && hasAnalyzed && !analyzing && (
        <div className="text-center text-xs text-muted-foreground animate-in fade-in slide-in-from-bottom-2 p-6 border border-border bg-card rounded">
          Please upload your resume and run the scraper & evaluator agent globally on the backend first!
        </div>
      )}
    </div>
  );
}
