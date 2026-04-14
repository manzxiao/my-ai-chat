'use client';

import { useState, useRef, useCallback, useEffect } from 'react';
import { FileUp, X, Trash2, FileText, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';

interface SourceInfo {
  source: string;
  chunkCount: number;
  addedAt: number;
}

export function KnowledgeBase() {
  const [open, setOpen] = useState(false);
  const [sources, setSources] = useState<SourceInfo[]>([]);
  const [totalChunks, setTotalChunks] = useState(0);
  const [uploading, setUploading] = useState(false);
  const [deleting, setDeleting] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const fetchSources = useCallback(async () => {
    try {
      const res = await fetch('/api/rag/sources');
      const data = await res.json();
      setSources(data.sources || []);
      setTotalChunks(data.totalChunks || 0);
    } catch {
      console.error('Failed to fetch sources');
    }
  }, []);

  useEffect(() => {
    if (open) fetchSources();
  }, [open, fetchSources]);

  const handleUpload = useCallback(
    async (files: FileList | null) => {
      if (!files || files.length === 0) return;

      setUploading(true);
      setMessage(null);

      const formData = new FormData();
      for (const file of Array.from(files)) {
        formData.append('files', file);
      }

      try {
        const res = await fetch('/api/rag/upload', {
          method: 'POST',
          body: formData,
        });
        const data = await res.json();

        if (data.success) {
          setMessage(data.message);
          await fetchSources();
        } else {
          setMessage(`Error: ${data.error}`);
        }
      } catch {
        setMessage('Upload failed. Please try again.');
      } finally {
        setUploading(false);
        if (fileInputRef.current) {
          fileInputRef.current.value = '';
        }
      }
    },
    [fetchSources]
  );

  const handleDelete = useCallback(
    async (source: string) => {
      setDeleting(source);
      try {
        const res = await fetch(
          `/api/rag/sources?source=${encodeURIComponent(source)}`,
          { method: 'DELETE' }
        );
        const data = await res.json();
        if (data.success) {
          setMessage(data.message);
          await fetchSources();
        }
      } catch {
        setMessage('Failed to delete source.');
      } finally {
        setDeleting(null);
      }
    },
    [fetchSources]
  );

  return (
    <div className="relative">
      <Button
        variant="ghost"
        size="sm"
        onClick={() => setOpen(!open)}
        className="gap-1.5 text-xs"
        title="Knowledge Base"
      >
        <FileUp className="size-3.5" />
        <span>Knowledge Base</span>
        {totalChunks > 0 && (
          <span className="ml-1 rounded-full bg-primary/10 px-1.5 py-0.5 text-[10px] font-medium text-primary">
            {totalChunks}
          </span>
        )}
      </Button>

      {open && (
        <div className="absolute bottom-full left-0 mb-2 w-80 rounded-lg border border-border bg-background shadow-lg z-50">
          <div className="flex items-center justify-between border-b border-border px-3 py-2">
            <h3 className="text-sm font-medium">Knowledge Base</h3>
            <button
              onClick={() => setOpen(false)}
              className="rounded p-0.5 hover:bg-muted"
            >
              <X className="size-3.5" />
            </button>
          </div>

          <div className="p-3 space-y-3">
            {/* Upload area */}
            <div
              className="flex flex-col items-center gap-2 rounded-md border-2 border-dashed border-muted-foreground/25 p-4 text-center transition-colors hover:border-muted-foreground/50 cursor-pointer"
              onClick={() => fileInputRef.current?.click()}
            >
              <FileUp className="size-6 text-muted-foreground" />
              <div className="text-xs text-muted-foreground">
                {uploading ? (
                  <span className="flex items-center gap-1.5">
                    <Loader2 className="size-3 animate-spin" />
                    Processing...
                  </span>
                ) : (
                  <>
                    <p className="font-medium">Upload documents</p>
                    <p>.txt, .md, .csv files supported</p>
                  </>
                )}
              </div>
              <input
                ref={fileInputRef}
                type="file"
                multiple
                accept=".txt,.md,.csv,.json,.xml,.log,.yaml,.yml"
                className="hidden"
                onChange={(e) => handleUpload(e.target.files)}
                disabled={uploading}
              />
            </div>

            {/* Status message */}
            {message && (
              <p className="text-xs text-muted-foreground bg-muted/50 rounded px-2 py-1.5">
                {message}
              </p>
            )}

            {/* Sources list */}
            {sources.length > 0 && (
              <div className="space-y-1">
                <p className="text-xs font-medium text-muted-foreground">
                  Indexed documents ({sources.length})
                </p>
                <div className="max-h-40 overflow-y-auto space-y-1">
                  {sources.map((src) => (
                    <div
                      key={src.source}
                      className="flex items-center gap-2 rounded px-2 py-1.5 text-xs hover:bg-muted group"
                    >
                      <FileText className="size-3.5 shrink-0 text-muted-foreground" />
                      <span className="truncate flex-1" title={src.source}>
                        {src.source}
                      </span>
                      <span className="text-muted-foreground shrink-0">
                        {src.chunkCount} chunks
                      </span>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          handleDelete(src.source);
                        }}
                        disabled={deleting === src.source}
                        className="opacity-0 group-hover:opacity-100 transition-opacity p-0.5 rounded hover:bg-destructive/10 hover:text-destructive"
                        title="Remove from knowledge base"
                      >
                        {deleting === src.source ? (
                          <Loader2 className="size-3 animate-spin" />
                        ) : (
                          <Trash2 className="size-3" />
                        )}
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {sources.length === 0 && !uploading && (
              <p className="text-xs text-muted-foreground text-center py-2">
                No documents uploaded yet. Upload files to enable AI-powered search over your content.
              </p>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
