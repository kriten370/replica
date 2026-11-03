import React, { useState, useEffect, useRef } from "react";
import Editor from "@monaco-editor/react";
import { FileCode, Copy, Check, Save, FileText, CheckCircle2, AlertCircle, RefreshCw } from "lucide-react";

interface CodeEditorStudioProps {
  verilogCode: string;
  onCodeChange: (code: string) => void;
  fileName: string;
  onFileNameChange: (name: string) => void;
  onLoadTemplate: (templateId: string) => void;
  onSave?: () => void;
  isDark?: boolean;
}

interface LintError {
  line: number;
  column: number;
  severity: "error" | "warning";
  code: string;
  message: string;
}

export const CodeEditorStudio: React.FC<CodeEditorStudioProps> = ({
  verilogCode,
  onCodeChange,
  fileName,
  onFileNameChange,
  onSave,
  isDark = false,
}) => {
  const [copied, setCopied] = useState(false);
  const [cursorPos, setCursorPos] = useState({ line: 1, col: 1 });
  const [lintStatus, setLintStatus] = useState<"clean" | "errors" | "checking" | "idle">("idle");
  const [lintErrors, setLintErrors] = useState<LintError[]>([]);
  const [justSaved, setJustSaved] = useState(false);

  const editorRef = useRef<any>(null);
  const monacoRef = useRef<any>(null);
  const lintTimerRef = useRef<any>(null);

  const handleCopy = () => {
    navigator.clipboard.writeText(verilogCode);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleSaveClick = () => {
    if (onSave) {
      onSave();
      setJustSaved(true);
      setTimeout(() => setJustSaved(false), 2000);
    }
  };

  const isXdc = fileName.endsWith(".xdc");
  const isVhdl = fileName.endsWith(".vhd") || fileName.endsWith(".vhdl");
  const editorLanguage = isXdc ? "tcl" : isVhdl ? "vhdl" : "systemverilog";

  // Debounced Vivado xvlog Linter integration
  useEffect(() => {
    if (isXdc || isVhdl) {
      setLintStatus("idle");
      setLintErrors([]);
      if (editorRef.current && monacoRef.current) {
        monacoRef.current.editor.setModelMarkers(editorRef.current.getModel(), "xvlog-linter", []);
      }
      return;
    }

    if (lintTimerRef.current) {
      clearTimeout(lintTimerRef.current);
    }

    setLintStatus("checking");

    lintTimerRef.current = setTimeout(async () => {
      try {
        const res = await fetch("/api/lint", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ code: verilogCode, file_name: fileName }),
        });

        if (res.ok) {
          const data = await res.json();
          const errs: LintError[] = data.errors || [];
          setLintErrors(errs);
          setLintStatus(errs.length === 0 ? "clean" : "errors");

          if (editorRef.current && monacoRef.current) {
            const markers = errs.map((e) => ({
              startLineNumber: e.line,
              startColumn: e.column || 1,
              endLineNumber: e.line,
              endColumn: 300,
              message: e.message,
              severity:
                e.severity === "error"
                  ? monacoRef.current.MarkerSeverity.Error
                  : monacoRef.current.MarkerSeverity.Warning,
            }));
            monacoRef.current.editor.setModelMarkers(
              editorRef.current.getModel(),
              "xvlog-linter",
              markers
            );
          }
        } else {
          setLintStatus("idle");
        }
      } catch {
        setLintStatus("idle");
      }
    }, 450);

    return () => {
      if (lintTimerRef.current) {
        clearTimeout(lintTimerRef.current);
      }
    };
  }, [verilogCode, fileName, isXdc, isVhdl]);

  return (
    <div
      className="flex flex-col h-full w-full overflow-hidden select-none text-[12px]"
      style={{ backgroundColor: "var(--bg-app)", color: "var(--text-main)" }}
    >
      {/* Vivado Text Editor Toolbar Strip */}
      <div
        className="flex items-center justify-between px-3 py-1 border-b"
        style={{
          backgroundColor: "var(--bg-header)",
          borderColor: "var(--border-main)",
        }}
      >
        <div className="flex items-center gap-2">
          {isXdc ? (
            <FileText className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
          ) : (
            <FileCode className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
          )}
          <span className="font-mono font-bold text-[11px] text-[var(--text-main)]">{fileName}</span>
          <span className="text-[10px] text-[var(--text-muted)] font-mono hidden sm:inline">
            ({isXdc ? "XDC Constraints" : isVhdl ? "VHDL Source" : "SystemVerilog / Verilog RTL"})
          </span>

          {/* Real Vivado xvlog Linter Status Pill */}
          {!isXdc && !isVhdl && (
            <div className="flex items-center ml-2">
              {lintStatus === "checking" && (
                <span className="flex items-center gap-1 text-[10px] text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-950/60 px-1.5 py-0.5 rounded border border-blue-200 dark:border-blue-800">
                  <RefreshCw className="w-2.5 h-2.5 animate-spin" />
                  Checking syntax...
                </span>
              )}
              {lintStatus === "clean" && (
                <span className="flex items-center gap-1 text-[10px] text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/60 px-1.5 py-0.5 rounded border border-emerald-200 dark:border-emerald-800">
                  <CheckCircle2 className="w-2.5 h-2.5" />
                  Vivado Syntax Clean
                </span>
              )}
              {lintStatus === "errors" && (
                <span
                  className="flex items-center gap-1 text-[10px] text-rose-600 dark:text-rose-400 bg-rose-50 dark:bg-rose-950/60 px-1.5 py-0.5 rounded border border-rose-200 dark:border-rose-800 font-mono"
                  title={lintErrors.map((e) => `Line ${e.line}: ${e.message}`).join("\n")}
                >
                  <AlertCircle className="w-2.5 h-2.5" />
                  {lintErrors.length} {lintErrors.length === 1 ? "Error" : "Errors"} (Line {lintErrors[0]?.line})
                </span>
              )}
            </div>
          )}
        </div>

        <div className="flex items-center gap-3 font-mono text-[10px]">
          <span className="text-[var(--text-secondary)]">
            Ln {cursorPos.line}, Col {cursorPos.col}
          </span>
          <div className="w-[1px] h-3 bg-[var(--border-main)]" />

          {/* Local Disk Save Button */}
          <button
            onClick={handleSaveClick}
            className={`flex items-center gap-1 px-2 py-0.5 rounded-[2px] border transition-colors ${
              justSaved
                ? "bg-emerald-500 text-white border-emerald-600 font-semibold"
                : "border-[var(--border-main)] hover:bg-[var(--bg-hover)] text-[var(--text-main)]"
            }`}
            title="Save to local disk (Ctrl+S)"
          >
            {justSaved ? <Check className="w-3 h-3" /> : <Save className="w-3 h-3 text-blue-500" />}
            <span>{justSaved ? "Saved to Disk" : "Save (Ctrl+S)"}</span>
          </button>

          <button
            onClick={handleCopy}
            className="flex items-center gap-1 px-2 py-0.5 rounded-[2px] border hover:bg-[var(--bg-hover)] text-[var(--text-secondary)] transition-colors"
            style={{ borderColor: "var(--border-main)" }}
            title="Copy file contents"
          >
            {copied ? <Check className="w-3 h-3 text-emerald-600" /> : <Copy className="w-3 h-3" />}
            <span>{copied ? "Copied" : "Copy"}</span>
          </button>
        </div>
      </div>

      {/* Full Size Monaco Code Editor */}
      <div className="flex-1 w-full overflow-hidden relative">
        <Editor
          height="100%"
          width="100%"
          language={editorLanguage}
          theme={isDark ? "vs-dark" : "light"}
          value={verilogCode}
          onChange={(val) => onCodeChange(val || "")}
          onMount={(editor, monaco) => {
            editorRef.current = editor;
            monacoRef.current = monaco;

            editor.onDidChangeCursorPosition((e) => {
              setCursorPos({ line: e.position.lineNumber, col: e.position.column });
            });

            // Bind Ctrl+S / Cmd+S in Monaco directly to disk save
            editor.addCommand(monaco.KeyMod.CtrlCmd | monaco.KeyCode.KeyS, () => {
              if (onSave) {
                onSave();
                setJustSaved(true);
                setTimeout(() => setJustSaved(false), 2000);
              }
            });
          }}
          options={{
            fontFamily: "Consolas, 'Cascadia Code', 'Fira Code', monospace",
            fontSize: 12,
            lineHeight: 18,
            minimap: { enabled: true, scale: 1 },
            scrollBeyondLastLine: false,
            automaticLayout: true,
            tabSize: 4,
            insertSpaces: true,
            renderWhitespace: "selection",
            bracketPairColorization: { enabled: true },
            folding: true,
            smoothScrolling: true,
            contextmenu: true,
          }}
        />
      </div>
    </div>
  );
};
