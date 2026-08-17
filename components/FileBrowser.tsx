"use client";

import { useState, useEffect, useCallback } from "react";
import type { FilesTree, FileItem } from "@/app/api/list/route";

interface Props {
  refreshKey: number;
}

function formatBytes(bytes: number) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / 1024 / 1024).toFixed(2)} MB`;
}

function formatKey(slug: string) {
  return slug.replace(/-/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
}

function FileRow({ item }: { item: FileItem }) {
  const [status, setStatus] = useState<"idle" | "loading" | "error">("idle");

  const handleDownload = async () => {
    setStatus("loading");
    try {
      const res = await fetch(`/api/download?key=${encodeURIComponent(item.key)}`);
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Failed");
      window.open(data.url, "_blank");
      setStatus("idle");
    } catch {
      setStatus("error");
      setTimeout(() => setStatus("idle"), 3000);
    }
  };

  return (
    <div className="flex items-center justify-between py-2.5 px-3 rounded-lg hover:bg-gray-50 group transition-colors">
      <div className="flex items-center gap-2.5 min-w-0">
        <svg
          className="w-4 h-4 text-red-400 shrink-0"
          fill="currentColor"
          viewBox="0 0 20 20"
        >
          <path
            fillRule="evenodd"
            d="M4 3a2 2 0 00-2 2v10a2 2 0 002 2h12a2 2 0 002-2V7l-4-4H4zm7 4V4l4 4h-4zM6 9h8v2H6V9zm0 4h5v2H6v-2z"
            clipRule="evenodd"
          />
        </svg>
        <div className="min-w-0">
          <p className="text-sm text-gray-800 font-medium truncate" title={item.filename}>
            {item.filename}
          </p>
          <p className="text-xs text-gray-400">
            {formatBytes(item.size)}{" "}
            {item.lastModified && (
              <span>· {new Date(item.lastModified).toLocaleDateString()}</span>
            )}
          </p>
        </div>
      </div>
      <button
        id={`download-${item.key.replace(/\//g, "-")}`}
        onClick={handleDownload}
        disabled={status === "loading"}
        className={`ml-4 shrink-0 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium transition-colors ${
          status === "error"
            ? "bg-red-100 text-red-700"
            : "bg-white border border-gray-200 text-gray-700 hover:bg-blue-50 hover:text-blue-700 hover:border-blue-200"
        } disabled:opacity-60`}
      >
        {status === "loading" ? (
          <>
            <svg className="animate-spin w-3 h-3" fill="none" viewBox="0 0 24 24">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z" />
            </svg>
            Opening…
          </>
        ) : status === "error" ? (
          "Error"
        ) : (
          <>
            <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
            </svg>
            Download
          </>
        )}
      </button>
    </div>
  );
}

function SubcategorySection({
  name,
  files,
}: {
  name: string;
  files: FileItem[];
}) {
  const [open, setOpen] = useState(true);

  return (
    <div className="ml-4 border-l-2 border-gray-100 pl-4">
      <button
        id={`subcategory-${name}`}
        onClick={() => setOpen((o) => !o)}
        className="flex items-center gap-2 py-1.5 text-sm font-medium text-gray-600 hover:text-gray-900 transition-colors w-full text-left"
      >
        <svg
          className={`w-3.5 h-3.5 text-gray-400 transition-transform ${open ? "rotate-90" : ""}`}
          fill="currentColor"
          viewBox="0 0 20 20"
        >
          <path
            fillRule="evenodd"
            d="M7.293 4.707a1 1 0 011.414 0l4 4a1 1 0 010 1.414l-4 4a1 1 0 01-1.414-1.414L10.586 9 7.293 5.707a1 1 0 010-1.414z"
            clipRule="evenodd"
          />
        </svg>
        <svg className="w-4 h-4 text-yellow-500" fill="currentColor" viewBox="0 0 20 20">
          <path d="M2 6a2 2 0 012-2h5l2 2h5a2 2 0 012 2v6a2 2 0 01-2 2H4a2 2 0 01-2-2V6z" />
        </svg>
        {formatKey(name)}
        <span className="ml-auto text-xs text-gray-400 font-normal">
          {files.length} file{files.length !== 1 ? "s" : ""}
        </span>
      </button>
      {open && (
        <div className="mt-1 space-y-0.5">
          {files.map((f) => (
            <FileRow key={f.key} item={f} />
          ))}
        </div>
      )}
    </div>
  );
}

function CategorySection({
  name,
  subcategories,
}: {
  name: string;
  subcategories: { [sub: string]: FileItem[] };
}) {
  const [open, setOpen] = useState(true);
  const totalFiles = Object.values(subcategories).reduce(
    (acc, files) => acc + files.length,
    0
  );

  return (
    <div className="border border-gray-200 rounded-xl overflow-hidden">
      <button
        id={`category-${name}`}
        onClick={() => setOpen((o) => !o)}
        className="flex items-center gap-3 w-full px-5 py-4 bg-gray-50 hover:bg-gray-100 transition-colors text-left"
      >
        <svg
          className={`w-4 h-4 text-gray-500 transition-transform ${open ? "rotate-90" : ""}`}
          fill="currentColor"
          viewBox="0 0 20 20"
        >
          <path
            fillRule="evenodd"
            d="M7.293 4.707a1 1 0 011.414 0l4 4a1 1 0 010 1.414l-4 4a1 1 0 01-1.414-1.414L10.586 9 7.293 5.707a1 1 0 010-1.414z"
            clipRule="evenodd"
          />
        </svg>
        <svg className="w-5 h-5 text-blue-500" fill="currentColor" viewBox="0 0 20 20">
          <path d="M2 6a2 2 0 012-2h5l2 2h5a2 2 0 012 2v6a2 2 0 01-2 2H4a2 2 0 01-2-2V6z" />
        </svg>
        <span className="font-semibold text-gray-800 text-sm">{formatKey(name)}</span>
        <span className="ml-auto text-xs text-gray-400 font-normal">
          {Object.keys(subcategories).length} subject{Object.keys(subcategories).length !== 1 ? "s" : ""}
          {" · "}
          {totalFiles} file{totalFiles !== 1 ? "s" : ""}
        </span>
      </button>
      {open && (
        <div className="px-4 py-3 space-y-2">
          {Object.entries(subcategories).map(([sub, files]) => (
            <SubcategorySection key={sub} name={sub} files={files} />
          ))}
        </div>
      )}
    </div>
  );
}

export default function FileBrowser({ refreshKey }: Props) {
  const [tree, setTree] = useState<FilesTree | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchFiles = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/list");
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Failed to fetch files");
      setTree(data.tree);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unknown error");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchFiles();
  }, [fetchFiles, refreshKey]);

  const categories = tree ? Object.entries(tree) : [];

  return (
    <section className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
      <div className="px-6 py-4 border-b border-gray-100 bg-gray-50 flex items-center justify-between">
        <h2 className="text-base font-semibold text-gray-800 flex items-center gap-2">
          <svg className="w-4 h-4 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 7v10a2 2 0 002 2h14a2 2 0 002-2V9a2 2 0 00-2-2h-6l-2-2H5a2 2 0 00-2 2z" />
          </svg>
          Browse Files
        </h2>
        <button
          id="refresh-btn"
          onClick={fetchFiles}
          disabled={loading}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium border border-gray-200 text-gray-600 hover:bg-gray-50 disabled:opacity-50 transition-colors"
        >
          <svg
            className={`w-3 h-3 ${loading ? "animate-spin" : ""}`}
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"
            />
          </svg>
          {loading ? "Loading…" : "Refresh"}
        </button>
      </div>

      <div className="px-6 py-5">
        {loading && (
          <div className="flex items-center justify-center py-12 text-sm text-gray-400 gap-2">
            <svg className="animate-spin w-4 h-4" fill="none" viewBox="0 0 24 24">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z" />
            </svg>
            Loading files from R2…
          </div>
        )}

        {error && !loading && (
          <div className="rounded-lg bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-700">
            <strong>Error:</strong> {error}
          </div>
        )}

        {!loading && !error && categories.length === 0 && (
          <div className="flex flex-col items-center justify-center py-12 text-center">
            <svg className="w-12 h-12 text-gray-200 mb-3" fill="currentColor" viewBox="0 0 20 20">
              <path d="M2 6a2 2 0 012-2h5l2 2h5a2 2 0 012 2v6a2 2 0 01-2 2H4a2 2 0 01-2-2V6z" />
            </svg>
            <p className="text-sm text-gray-500">No files yet. Upload your first PDF above!</p>
          </div>
        )}

        {!loading && !error && categories.length > 0 && (
          <div className="space-y-3">
            {categories.map(([cat, subs]) => (
              <CategorySection key={cat} name={cat} subcategories={subs} />
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
