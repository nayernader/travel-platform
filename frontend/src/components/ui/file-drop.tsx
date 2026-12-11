"use client";

import { useState } from "react";

interface FileDropProps {
  /** Called with the picked or dropped files (the input is cleared afterwards, so the same file can be picked again) */
  onFiles: (files: FileList) => void;
  multiple?: boolean;
  disabled?: boolean;
  /** Small line under the main text, e.g. "JPG or PNG · up to 5 MB · 3 of 5 left" */
  hint?: string;
  /** What is picked and waiting to upload, e.g. "2 photos selected" */
  selected?: string | null;
  className?: string;
}

/**
 * A large, obvious image picker (GEN-08): click to choose or drag files onto it.
 *   <FileDrop multiple hint="JPG or PNG · up to 5 MB" onFiles={pickFiles} />
 */
export function FileDrop({ onFiles, multiple, disabled, hint, selected, className = "" }: FileDropProps) {
  const [over, setOver] = useState(false);

  return (
    <label
      onDragOver={(e) => {
        e.preventDefault();
        if (!disabled) setOver(true);
      }}
      onDragLeave={() => setOver(false)}
      onDrop={(e) => {
        e.preventDefault();
        setOver(false);
        if (!disabled && e.dataTransfer.files.length) onFiles(e.dataTransfer.files);
      }}
      className={`flex flex-col items-center justify-center gap-1 rounded-xl border-2 border-dashed px-4 py-6 text-center transition ${
        disabled
          ? "cursor-not-allowed border-slate-200 bg-slate-50 opacity-60"
          : over
            ? "border-brand-500 bg-brand-100"
            : "border-brand-300 bg-brand-50 hover:border-brand-400 hover:bg-brand-100"
      } ${className}`}
    >
      <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6"
        strokeLinecap="round" strokeLinejoin="round" className="text-brand-600" aria-hidden="true">
        <path d="M15 8h.01M12.5 21H6a3 3 0 0 1-3-3V6a3 3 0 0 1 3-3h12a3 3 0 0 1 3 3v6.5" />
        <path d="m3 16 5-5c.93-.9 2.07-.9 3 0l4 4" />
        <path d="M19 22v-6m-3 3 3-3 3 3" />
      </svg>
      <span className="text-sm font-medium text-brand-800">
        {over ? "Drop to add" : <>Drag {multiple ? "photos" : "a photo"} here or <span className="underline">choose {multiple ? "files" : "a file"}</span></>}
      </span>
      {hint && <span className="text-xs text-brand-500">{hint}</span>}
      {selected && <span className="mt-1 rounded-full bg-white px-3 py-1 text-xs text-brand-700 ring-1 ring-brand-200">{selected}</span>}
      <input
        type="file"
        accept="image/jpeg,image/png"
        multiple={multiple}
        disabled={disabled}
        className="sr-only"
        onChange={(e) => {
          if (e.target.files?.length) onFiles(e.target.files);
          e.target.value = "";
        }}
      />
    </label>
  );
}