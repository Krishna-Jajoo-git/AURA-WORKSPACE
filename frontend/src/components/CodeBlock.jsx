import React, { useState } from 'react';
import { Prism as SyntaxHighlighter } from 'react-syntax-highlighter';
import { vscDarkPlus } from 'react-syntax-highlighter/dist/esm/styles/prism';
import { Check, Copy } from 'lucide-react';

const CodeBlock = ({ language, value }) => {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    if (!value) return;
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (err) {
      console.error('Failed to copy code:', err);
    }
  };

  const detectedLanguage = (language || 'plaintext').toLowerCase();
  const normalizedCode = String(value || '').replace(/\n$/, '');
  const lineCount = normalizedCode ? normalizedCode.split('\n').length : 0;
  const isDiff = detectedLanguage === 'diff' || detectedLanguage === 'patch';

  return (
    <div className="relative my-3 rounded-lg overflow-hidden border border-slate-800 bg-[#1e1e1e] font-mono text-sm shadow-md">
      {/* Top Bar: Language Badge, Line Count & Copy Button */}
      <div className="flex items-center justify-between px-3.5 py-1.5 bg-[#252526] border-b border-slate-800 text-xs text-slate-400">
        <div className="flex items-center gap-2">
          <span className="font-semibold uppercase tracking-wider text-slate-300">
            {isDiff ? 'DIFF' : detectedLanguage}
          </span>
          <span className="text-[11px] text-slate-500">
            {lineCount} {lineCount === 1 ? 'line' : 'lines'}
          </span>
        </div>
        <button
          onClick={handleCopy}
          type="button"
          aria-label="Copy code to clipboard"
          className="flex items-center gap-1.5 px-2 py-0.5 rounded hover:bg-slate-700/60 hover:text-slate-200 transition-colors duration-150"
        >
          {copied ? (
            <>
              <Check className="w-3.5 h-3.5 text-emerald-400" />
              <span className="text-emerald-400 font-medium">Copied!</span>
            </>
          ) : (
            <>
              <Copy className="w-3.5 h-3.5" />
              <span>Copy</span>
            </>
          )}
        </button>
      </div>

      {/* Syntax Highlighted or Diff Area */}
      <div className="max-h-[500px] overflow-auto">
        {isDiff ? (
          <pre className="m-0 py-3 text-[13px] leading-relaxed font-mono overflow-x-auto">
            {normalizedCode.split('\n').map((line, idx) => {
              let rowClass = 'text-slate-300';
              if (line.startsWith('+') && !line.startsWith('+++')) {
                rowClass = 'bg-emerald-500/15 text-emerald-300';
              } else if (line.startsWith('-') && !line.startsWith('---')) {
                rowClass = 'bg-rose-500/15 text-rose-300';
              } else if (line.startsWith('@@')) {
                rowClass = 'bg-sky-500/10 text-sky-300';
              } else if (line.startsWith('diff ') || line.startsWith('index ') || line.startsWith('---') || line.startsWith('+++')) {
                rowClass = 'text-slate-500';
              }
              return (
                <div key={idx} className={`px-4 whitespace-pre ${rowClass}`}>
                  {line || ' '}
                </div>
              );
            })}
          </pre>
        ) : (
          <SyntaxHighlighter
            language={detectedLanguage}
            style={vscDarkPlus}
            customStyle={{
              margin: 0,
              padding: '1rem',
              background: '#1e1e1e',
              fontSize: '0.875rem',
              lineHeight: '1.5',
            }}
            codeTagProps={{
              style: { fontFamily: 'inherit' }
            }}
          >
            {normalizedCode}
          </SyntaxHighlighter>
        )}
      </div>
    </div>
  );
};

export default CodeBlock;