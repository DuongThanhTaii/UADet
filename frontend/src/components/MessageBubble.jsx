import { useEffect, useRef, useState } from "react";
import { RotateCcw, X, ZoomIn, ZoomOut } from "lucide-react";
import ReactMarkdown from "react-markdown";
import ThinkingBubble from "./ThinkingBubble";

function ImageViewerModal({ viewer, setViewer }) {
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState(false);
  const imageRef = useRef(null);
  const dragRef = useRef({
    startX: 0,
    startY: 0,
    baseX: 0,
    baseY: 0,
    pointerId: null,
  });
  const panTargetRef = useRef({ x: 0, y: 0 });
  const rafRef = useRef(null);

  const getPanBounds = () => {
    if (!viewer || !imageRef.current) return { maxX: 0, maxY: 0 };
    const baseWidth = imageRef.current.offsetWidth;
    const baseHeight = imageRef.current.offsetHeight;
    const extraX = Math.max(0, ((baseWidth * viewer.zoom) - baseWidth) / 2);
    const extraY = Math.max(0, ((baseHeight * viewer.zoom) - baseHeight) / 2);
    return { maxX: extraX, maxY: extraY };
  };

  const clampPan = (nextPan) => {
    const { maxX, maxY } = getPanBounds();
    return {
      x: Math.min(maxX, Math.max(-maxX, nextPan.x)),
      y: Math.min(maxY, Math.max(-maxY, nextPan.y)),
    };
  };

  const commitPanRaf = () => {
    if (rafRef.current) return;
    rafRef.current = window.requestAnimationFrame(() => {
      rafRef.current = null;
      const clamped = clampPan(panTargetRef.current);
      setPan(clamped);
    });
  };

  const close = () => setViewer(null);
  const zoomIn = () =>
    setViewer((prev) => (prev ? { ...prev, zoom: Math.min(prev.zoom + 0.2, 3) } : prev));
  const zoomOut = () =>
    setViewer((prev) => (prev ? { ...prev, zoom: Math.max(prev.zoom - 0.2, 0.4) } : prev));
  const resetZoom = () => {
    setViewer((prev) => (prev ? { ...prev, zoom: 1 } : prev));
    setPan({ x: 0, y: 0 });
  };

  const startDrag = (event) => {
    if (!viewer || viewer.zoom <= 1) return;
    event.preventDefault();
    event.currentTarget.setPointerCapture(event.pointerId);
    dragRef.current = {
      startX: event.pageX,
      startY: event.pageY,
      baseX: pan.x,
      baseY: pan.y,
      pointerId: event.pointerId,
    };
    setIsDragging(true);
  };

  const handlePointerMove = (event) => {
    if (!isDragging || dragRef.current.pointerId !== event.pointerId) return;
    const dx = event.pageX - dragRef.current.startX;
    const dy = event.pageY - dragRef.current.startY;
    panTargetRef.current = {
      x: dragRef.current.baseX + dx,
      y: dragRef.current.baseY + dy,
    };
    commitPanRaf();
  };

  const stopDrag = (event) => {
    if (dragRef.current.pointerId !== event.pointerId) return;
    dragRef.current.pointerId = null;
    setIsDragging(false);
  };

  useEffect(() => {
    if (!viewer) return undefined;
    const onKeyDown = (event) => {
      if (event.key === "Escape") close();
    };
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = "";
      window.removeEventListener("keydown", onKeyDown);
      if (rafRef.current) {
        window.cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
    };
  }, [viewer]);

  useEffect(() => {
    if (!viewer?.src) return;
    setPan({ x: 0, y: 0 });
    setIsDragging(false);
  }, [viewer?.src]);

  useEffect(() => {
    if (!viewer || viewer.zoom <= 1) {
      setPan({ x: 0, y: 0 });
      panTargetRef.current = { x: 0, y: 0 };
      setIsDragging(false);
      dragRef.current.pointerId = null;
      return;
    }
    setPan((prev) => clampPan(prev));
  }, [viewer?.zoom]);

  if (!viewer) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4" onClick={close}>
      <div
        className="relative max-h-[92vh] w-full max-w-6xl overflow-auto rounded-2xl border border-edge bg-panel p-3"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="mb-3 flex items-center justify-between gap-3">
          <p className="truncate text-sm font-medium text-slate-100">{viewer.title}</p>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={zoomOut}
              className="rounded-lg border border-edge p-2 text-slate-200 hover:border-accent hover:text-accent"
              title="Zoom out"
            >
              <ZoomOut size={16} />
            </button>
            <button
              type="button"
              onClick={zoomIn}
              className="rounded-lg border border-edge p-2 text-slate-200 hover:border-accent hover:text-accent"
              title="Zoom in"
            >
              <ZoomIn size={16} />
            </button>
            <button
              type="button"
              onClick={resetZoom}
              className="rounded-lg border border-edge p-2 text-slate-200 hover:border-accent hover:text-accent"
              title="Reset zoom"
            >
              <RotateCcw size={16} />
            </button>
            <button
              type="button"
              onClick={close}
              className="rounded-lg border border-edge p-2 text-slate-200 hover:border-rose-500 hover:text-rose-400"
              title="Close"
            >
              <X size={16} />
            </button>
          </div>
        </div>
        <div className="flex min-h-[55vh] items-center justify-center overflow-auto rounded-xl bg-black/60 p-3">
          <img
            src={viewer.src}
            alt={viewer.title}
            draggable={false}
            onPointerDown={startDrag}
            onPointerMove={handlePointerMove}
            onPointerUp={stopDrag}
            onPointerCancel={stopDrag}
            className={`max-h-[78vh] w-auto max-w-full origin-center rounded-lg ${
              viewer.zoom > 1 ? (isDragging ? "cursor-grabbing" : "cursor-grab") : "cursor-zoom-in"
            }`}
            ref={imageRef}
            style={{
              transform: `translate(${pan.x}px, ${pan.y}px) scale(${viewer.zoom})`,
              touchAction: viewer.zoom > 1 ? "none" : "auto",
            }}
          />
        </div>
      </div>
    </div>
  );
}

function ResultImage({ src, title, onOpen }) {
  const [loaded, setLoaded] = useState(false);

  return (
    <div className="rounded-xl border border-edge bg-panel p-3">
      <p className="mb-2 text-xs uppercase tracking-[0.16em] text-slate-400">{title}</p>
      {!loaded && <div className="h-44 w-full animate-pulse rounded-lg bg-slate-700/60" />}
      <img
        src={src}
        alt={title}
        className={`w-full cursor-zoom-in rounded-lg object-cover ${loaded ? "block" : "hidden"}`}
        onLoad={() => setLoaded(true)}
        onClick={() => onOpen(src, title)}
      />
    </div>
  );
}

function TypingCaption({ text, streaming }) {
  const [length, setLength] = useState(streaming ? 0 : text.length);

  useEffect(() => {
    if (!streaming) {
      setLength(text.length);
      return;
    }
    setLength(0);
    let cursor = 0;
    const timer = setInterval(() => {
      cursor += 1;
      setLength(Math.min(cursor, text.length));
      if (cursor >= text.length) {
        clearInterval(timer);
      }
    }, 16);
    return () => clearInterval(timer);
  }, [streaming, text]);

  return (
    <ReactMarkdown
      className="prose prose-invert prose-sm max-w-none text-slate-100"
      components={{
        p: ({ children }) => <p className="mb-2 last:mb-0">{children}</p>,
      }}
    >
      {text.slice(0, length)}
    </ReactMarkdown>
  );
}

function ResultCard({ payload, streaming, onOpenImage }) {
  const hasBb = Boolean(payload.bbUrl);
  const hasOriginal = Boolean(payload.captionOriginal);
  const englishCaption = hasOriginal ? payload.captionOriginal : payload.caption || "";
  const vietnameseCaption = hasOriginal ? payload.caption || "" : "";

  return (
    <div className="max-w-3xl space-y-3 rounded-2xl border border-edge bg-panelSoft/90 p-4">
      <div className={`grid gap-3 ${hasBb ? "md:grid-cols-2" : "md:grid-cols-1"}`}>
        <ResultImage src={payload.roiUrl} title="ROI Image" onOpen={onOpenImage} />
        {hasBb && <ResultImage src={payload.bbUrl} title="Bounding Box Image" onOpen={onOpenImage} />}
      </div>
      <div className="rounded-xl border border-edge bg-panel p-4">
        <p className="mb-2 text-xs uppercase tracking-[0.16em] text-slate-400">Caption Report</p>
        <p className="whitespace-pre-wrap text-sm text-slate-100">{englishCaption}</p>
        {hasOriginal && (
          <details className="mt-3 rounded-lg border border-edge bg-panelSoft/40 p-3">
            <summary className="cursor-pointer text-xs uppercase tracking-[0.14em] text-slate-400">
              Vietnamese Translation
            </summary>
            <div className="mt-2 text-xs text-slate-300">
              <TypingCaption text={vietnameseCaption} streaming={streaming} />
            </div>
          </details>
        )}
      </div>
    </div>
  );
}

function MessageBubble({ message }) {
  const isUser = message.role === "user";
  const [viewer, setViewer] = useState(null);

  const openViewer = (src, title) => {
    setViewer({
      src,
      title,
      zoom: 1,
    });
  };

  const content = (() => {
    if (message.type === "uploading") {
      return (
        <div className="space-y-2">
          <div className="h-52 w-full animate-pulse rounded-xl bg-slate-700/70" />
          <p className="text-xs text-slate-400">Uploading image... {message.content}</p>
        </div>
      );
    }

    if (message.type === "image") {
      return (
        <div className="space-y-2">
          <img
            src={message.image_url}
            alt={message.content || "X-ray upload"}
            className="max-h-72 w-full cursor-zoom-in rounded-xl object-cover"
            onClick={() => openViewer(message.image_url, message.content || "X-ray upload")}
          />
          <p className="text-xs text-slate-400">{message.content}</p>
        </div>
      );
    }

    if (message.type === "thinking") {
      return <ThinkingBubble steps={message.steps} activeStep={message.activeStep} />;
    }

    if (message.type === "result" && message.result) {
      return (
        <ResultCard payload={message.result} streaming={message.streaming} onOpenImage={openViewer} />
      );
    }

    return (
      <div className="max-w-xl rounded-2xl border border-edge bg-panelSoft/90 px-4 py-3 text-sm text-slate-100">
        {message.content}
      </div>
    );
  })();

  return (
    <>
      <div className={`flex w-full ${isUser ? "justify-end" : "justify-start"}`}>
        {message.type === "thinking" || message.type === "result" ? (
          content
        ) : (
          <div
            className={`max-w-xl rounded-2xl border px-4 py-3 ${
              isUser
                ? "border-accent/40 bg-accentSoft/60 text-slate-100"
                : "border-edge bg-panelSoft/90 text-slate-100"
            }`}
          >
            {content}
          </div>
        )}
      </div>
      <ImageViewerModal viewer={viewer} setViewer={setViewer} />
    </>
  );
}

export default MessageBubble;
