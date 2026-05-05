import { ImageUp } from "lucide-react";
import { useRef, useState } from "react";

function UploadBox({ disabled, onUpload }) {
  const inputRef = useRef(null);
  const [dragging, setDragging] = useState(false);

  const submitFile = (file) => {
    if (!file || disabled) return;
    onUpload(file);
  };

  return (
    <div className="border-t border-edge bg-panel/90 px-6 py-4">
      <div
        className={`mx-auto flex w-full max-w-5xl items-center justify-between rounded-2xl border px-4 py-4 transition ${
          dragging
            ? "border-accent bg-accentSoft/30"
            : "border-edge bg-panelSoft/50 hover:border-slate-500"
        }`}
        onDragOver={(event) => {
          event.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(event) => {
          event.preventDefault();
          setDragging(false);
          const file = event.dataTransfer.files?.[0];
          submitFile(file);
        }}
      >
        <div className="min-w-0">
          <p className="text-sm font-medium text-slate-100">
            {disabled ? "AI is inferring..." : "Drop X-ray image here"}
          </p>
        </div>
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          disabled={disabled}
          className="inline-flex items-center gap-2 rounded-xl bg-accent px-4 py-2 text-sm font-semibold text-ink transition hover:bg-emerald-300 disabled:cursor-not-allowed disabled:opacity-60"
        >
          <ImageUp size={16} />
          Upload
        </button>
      </div>
      <input
        ref={inputRef}
        type="file"
        accept="image/png,image/jpeg,image/webp"
        className="hidden"
        onChange={(event) => {
          const file = event.target.files?.[0];
          submitFile(file);
          event.target.value = "";
        }}
      />
    </div>
  );
}

export default UploadBox;
