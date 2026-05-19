"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  Check,
  Heart,
  LockKeyhole,
  MessageCircle,
  Music2,
  RotateCw,
  Volume2,
  VolumeX,
  X,
} from "lucide-react";
import type {
  CanvasDevice,
  CanvasElement,
  CanvasPage,
  CanvasShadow,
  CanvasSite,
  WebsiteContent,
} from "@/lib/types";
import {
  getActiveCanvasPage,
  getAspectRatioValue,
  getCanvasDeviceForWidth,
  resolveCanvasPage,
} from "@/lib/canvas";

type InteractionAction = "move" | "resize" | "rotate";

type Interaction =
  | {
      action: InteractionAction;
      id: string;
      startX: number;
      startY: number;
      origin: CanvasElement;
      centerX?: number;
      centerY?: number;
    }
  | null;

type Props = {
  site: WebsiteContent;
  canvas?: CanvasSite;
  page?: CanvasPage;
  editable?: boolean;
  selectedId?: string | null;
  onSelect?: (id: string | null) => void;
  onElementChange?: (id: string, patch: Partial<CanvasElement>) => void;
  onNavigatePage?: (pageId: string) => void;
  className?: string;
  showChrome?: boolean;
  device?: CanvasDevice | "auto";
};

const keypad = ["1", "2", "3", "4", "5", "6", "7", "8", "9", "0"];

function snap(value: number) {
  return Math.round(value / 5) * 5;
}

function shadowStyle(shadow?: CanvasShadow) {
  switch (shadow) {
    case "strong":
      return "0 28px 70px rgba(20, 20, 20, 0.32)";
    case "lifted":
      return "0 20px 46px rgba(20, 20, 20, 0.22)";
    case "soft":
      return "0 12px 30px rgba(20, 20, 20, 0.14)";
    case "none":
    default:
      return undefined;
  }
}

function getYouTubeSrc(element: CanvasElement) {
  const src = element.src;
  const params = new URLSearchParams();

  if (element.autoplay) {
    params.set("autoplay", "1");
    params.set("playsinline", "1");
  }

  if (element.muted) {
    params.set("mute", "1");
  }

  const suffix = params.toString();

  if (!src) {
    return `https://www.youtube.com/embed/dQw4w9WgXcQ${suffix ? `?${suffix}` : ""}`;
  }

  const match = src.match(/(?:v=|youtu\.be\/|shorts\/)([a-zA-Z0-9_-]+)/);
  const base = match
    ? `https://www.youtube.com/embed/${match[1]}`
    : src.includes("embed/")
      ? src
      : src;

  if (!suffix) {
    return base;
  }

  return `${base}${base.includes("?") ? "&" : "?"}${suffix}`;
}

export function CanvasRenderer({
  site,
  canvas = site.canvas,
  page,
  editable = false,
  selectedId,
  onSelect,
  onElementChange,
  onNavigatePage,
  className = "",
  showChrome = false,
  device = "auto",
}: Props) {
  const [runtimePageId, setRuntimePageId] = useState(canvas?.activePageId);
  const [autoDevice, setAutoDevice] = useState<CanvasDevice>(() =>
    typeof window === "undefined" ? "mobile" : getCanvasDeviceForWidth(window.innerWidth),
  );
  const [interaction, setInteraction] = useState<Interaction>(null);
  const [unlocked, setUnlocked] = useState(!canvas?.settings.passwordEnabled || editable);
  const [code, setCode] = useState("");
  const [confettiKey, setConfettiKey] = useState(0);
  const [revealed, setRevealed] = useState<Record<string, boolean>>({});
  const [galleryIndex, setGalleryIndex] = useState<Record<string, number>>({});
  const [musicOn, setMusicOn] = useState(false);
  const canvasRef = useRef<HTMLDivElement | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const elementCodesRef = useRef<Record<string, string>>({});

  useEffect(() => {
    if (device !== "auto") {
      return;
    }

    function syncDevice() {
      setAutoDevice(getCanvasDeviceForWidth(window.innerWidth));
    }

    const frame = window.requestAnimationFrame(syncDevice);
    window.addEventListener("resize", syncDevice);
    return () => {
      window.cancelAnimationFrame(frame);
      window.removeEventListener("resize", syncDevice);
    };
  }, [device]);

  useEffect(() => {
    const frame = window.requestAnimationFrame(() => setRuntimePageId(canvas?.activePageId));
    return () => window.cancelAnimationFrame(frame);
  }, [canvas?.activePageId]);

  const basePage =
    page ??
    (canvas
      ? (canvas.pages.find((pageItem) => pageItem.id === runtimePageId) ?? getActiveCanvasPage(canvas))
      : null);
  const resolvedDevice = device === "auto" ? autoDevice : device;
  const resolvedPage = useMemo(
    () => (basePage ? resolveCanvasPage(basePage, resolvedDevice) : null),
    [basePage, resolvedDevice],
  );

  const sortedElements = useMemo(
    () => [...(resolvedPage?.elements ?? [])].sort((a, b) => a.z - b.z),
    [resolvedPage?.elements],
  );

  useEffect(() => {
    if (!interaction || !resolvedPage || !onElementChange) {
      return;
    }

    const currentInteraction = interaction;
    const changeElement = onElementChange;
    const currentPage = resolvedPage;

    function onMove(event: PointerEvent) {
      const dx = event.clientX - currentInteraction.startX;
      const dy = event.clientY - currentInteraction.startY;

      if (currentInteraction.action === "move") {
        changeElement(currentInteraction.id, {
          x: snap(Math.max(-80, Math.min(currentPage.width - 24, currentInteraction.origin.x + dx))),
          y: snap(Math.max(-80, Math.min(currentPage.height - 24, currentInteraction.origin.y + dy))),
        });
      }

      if (currentInteraction.action === "resize") {
        const ratio = getAspectRatioValue(currentInteraction.origin.aspectRatio);
        const nextWidth = snap(Math.max(36, Math.min(currentPage.width, currentInteraction.origin.width + dx)));
        const nextHeight = ratio
          ? snap(Math.max(28, Math.min(currentPage.height, nextWidth / ratio)))
          : snap(Math.max(28, Math.min(currentPage.height, currentInteraction.origin.height + dy)));

        changeElement(currentInteraction.id, {
          width: nextWidth,
          height: nextHeight,
        });
      }

      if (currentInteraction.action === "rotate" && currentInteraction.centerX && currentInteraction.centerY) {
        const angle =
          (Math.atan2(event.clientY - currentInteraction.centerY, event.clientX - currentInteraction.centerX) *
            180) /
          Math.PI;
        changeElement(currentInteraction.id, { rotate: Math.round(angle + 90) });
      }
    }

    function onUp() {
      setInteraction(null);
    }

    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
    return () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
    };
  }, [interaction, onElementChange, resolvedPage]);

  useEffect(() => {
    if (!audioRef.current) {
      return;
    }

    if (musicOn) {
      void audioRef.current.play().catch(() => setMusicOn(false));
    } else {
      audioRef.current.pause();
    }
  }, [musicOn]);

  if (!canvas || !resolvedPage) {
    return null;
  }

  function triggerConfetti() {
    setConfettiKey((key) => key + 1);
  }

  function navigate(pageId?: string) {
    if (!pageId) {
      triggerConfetti();
      return;
    }

    if (onNavigatePage) {
      onNavigatePage(pageId);
    } else {
      setRuntimePageId(pageId);
    }
    triggerConfetti();
  }

  function tryCode(nextCode: string, element?: CanvasElement) {
    const expected = element?.password ?? canvas?.settings.password ?? "143";
    if (nextCode.endsWith(expected)) {
      setUnlocked(true);
      setCode("");
      navigate(element?.acceptedPageId);
    } else {
      setCode(nextCode.slice(-6));
    }
  }

  function startInteraction(
    event: React.PointerEvent,
    elementItem: CanvasElement,
    action: InteractionAction,
  ) {
    if (!editable || !onElementChange) {
      return;
    }

    event.preventDefault();
    event.stopPropagation();
    onSelect?.(elementItem.id);

    const rect = canvasRef.current?.getBoundingClientRect();
    setInteraction({
      action,
      id: elementItem.id,
      startX: event.clientX,
      startY: event.clientY,
      origin: { ...elementItem },
      centerX: rect ? rect.left + elementItem.x + elementItem.width / 2 : undefined,
      centerY: rect ? rect.top + elementItem.y + elementItem.height / 2 : undefined,
    });
  }

  return (
    <div className={`canvas-renderer ${className}`}>
      {showChrome && (
        <div className="mb-3 flex items-center justify-between text-xs text-muted">
          <span>{resolvedPage.name}</span>
          <span>{resolvedPage.width} x {resolvedPage.height}</span>
        </div>
      )}
      <div
        className="canvas-stage relative mx-auto overflow-hidden rounded-[26px] border border-black/10 bg-white shadow-[0_28px_80px_rgba(20,20,20,0.18)]"
        onPointerDown={() => editable && onSelect?.(null)}
        ref={canvasRef}
        style={{
          width: resolvedPage.width,
          height: resolvedPage.height,
          background: resolvedPage.background,
        }}
      >
        <Texture texture={resolvedPage.texture} />
        {resolvedPage.backgroundImage && (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            alt=""
            className="absolute inset-0 h-full w-full object-cover opacity-60"
            src={resolvedPage.backgroundImage}
          />
        )}
        {editable && (
          <>
            <div className="canvas-grid pointer-events-none absolute inset-0 z-[1]" />
            <div className="pointer-events-none absolute bottom-0 left-1/2 top-0 z-[2] w-px bg-black/10" />
            <div className="pointer-events-none absolute left-0 right-0 top-1/2 z-[2] h-px bg-black/10" />
          </>
        )}
        {sortedElements.map((elementItem) => {
          const selected = selectedId === elementItem.id;
          return (
            <div
              className={`canvas-element absolute select-none ${editable ? "cursor-grab" : ""} ${selected ? "canvas-element-selected" : ""}`}
              key={elementItem.id}
              onPointerDown={(event) => startInteraction(event, elementItem, "move")}
              style={{
                left: elementItem.x,
                top: elementItem.y,
                width: elementItem.width,
                height: elementItem.height,
                zIndex: elementItem.z,
                opacity: elementItem.opacity ?? 1,
                transform: `rotate(${elementItem.rotate}deg)`,
              }}
            >
              <ElementView
                editable={editable}
                element={elementItem}
                galleryIndex={galleryIndex[elementItem.id] ?? 0}
                onGallery={(index) =>
                  setGalleryIndex((state) => ({ ...state, [elementItem.id]: index }))
                }
                onInteract={(action) => {
                  if (action === "confetti") {
                    triggerConfetti();
                  }
                  if (action === "reveal") {
                    setRevealed((state) => ({ ...state, [elementItem.id]: true }));
                    triggerConfetti();
                  }
                  if (action === "accept") {
                    navigate(elementItem.acceptedPageId);
                  }
                  if (action === "decline") {
                    navigate(elementItem.declinedPageId);
                  }
                }}
                revealed={Boolean(revealed[elementItem.id])}
                tryCode={(digit) => {
                  const nextCode = `${elementCodesRef.current[elementItem.id] ?? ""}${digit}`.slice(-6);
                  elementCodesRef.current = {
                    ...elementCodesRef.current,
                    [elementItem.id]: nextCode,
                  };
                  tryCode(nextCode, elementItem);
                }}
              />
              {editable && selected && (
                <>
                  <button
                    aria-label="Resize element"
                    className="absolute -bottom-3 -right-3 z-50 grid size-7 place-items-center rounded-full border border-white bg-[#141414] text-white shadow"
                    onPointerDown={(event) => startInteraction(event, elementItem, "resize")}
                    type="button"
                  >
                    <span className="block size-2 border-b border-r border-current" />
                  </button>
                  <button
                    aria-label="Rotate element"
                    className="absolute -right-3 -top-3 z-50 grid size-7 place-items-center rounded-full border border-white bg-[#141414] text-white shadow"
                    onPointerDown={(event) => startInteraction(event, elementItem, "rotate")}
                    type="button"
                  >
                    <RotateCw size={13} />
                  </button>
                </>
              )}
            </div>
          );
        })}
        {confettiKey > 0 && <ConfettiBurst key={confettiKey} />}
        {canvas.settings.musicEnabled && canvas.settings.musicUrl && !editable && (
          <button
            className="absolute bottom-4 right-4 z-[999] grid size-11 place-items-center rounded-full bg-black/55 text-white backdrop-blur"
            onClick={() => setMusicOn((value) => !value)}
            type="button"
          >
            {musicOn ? <Volume2 size={18} /> : <VolumeX size={18} />}
          </button>
        )}
        {canvas.settings.musicEnabled && canvas.settings.musicUrl && (
          <audio loop ref={audioRef} src={canvas.settings.musicUrl} />
        )}
        {!unlocked && !editable && (
          <LockOverlay
            code={code}
            settings={canvas.settings}
            tryCode={(value) => tryCode(value)}
            updateCode={setCode}
          />
        )}
      </div>
    </div>
  );
}

function Texture({ texture }: { texture?: CanvasPage["texture"] }) {
  if (!texture || texture === "none") {
    return null;
  }

  return <div className={`pointer-events-none absolute inset-0 canvas-texture-${texture}`} />;
}

type ElementViewProps = {
  editable: boolean;
  element: CanvasElement;
  galleryIndex: number;
  revealed: boolean;
  onGallery: (index: number) => void;
  onInteract: (action: "accept" | "decline" | "confetti" | "reveal") => void;
  tryCode: (digit: string) => void;
};

function ElementView({
  editable,
  element,
  galleryIndex,
  onGallery,
  onInteract,
  revealed,
  tryCode,
}: ElementViewProps) {
  const baseStyle = {
    color: element.color,
    background: element.background,
    borderColor: element.borderColor,
    borderRadius: element.radius,
    boxShadow: shadowStyle(element.shadow),
  };

  if (element.type === "text") {
    return (
      <div
        className="flex h-full w-full items-center whitespace-pre-line"
        style={{
          ...baseStyle,
          justifyContent:
            element.align === "left" ? "flex-start" : element.align === "right" ? "flex-end" : "center",
          textAlign: element.align,
          fontFamily: element.fontFamily,
          fontSize: element.fontSize,
          fontWeight: element.fontWeight,
          lineHeight: element.lineHeight,
          letterSpacing: element.letterSpacing,
        }}
      >
        {element.text}
      </div>
    );
  }

  if (element.type === "button") {
    return (
      <a
        className="flex h-full w-full items-center justify-center gap-2 border px-4 text-sm font-semibold shadow-sm"
        href={editable ? undefined : element.href}
        onClick={(event) => {
          if (editable) {
            event.preventDefault();
            return;
          }
          if (!element.href || element.href.startsWith("#")) {
            event.preventDefault();
            onInteract("confetti");
          }
        }}
        style={baseStyle}
      >
        {element.text}
        {element.icon === "arrow" && <span aria-hidden>-&gt;</span>}
      </a>
    );
  }

  if (element.type === "image") {
    return (
      <div className="h-full w-full overflow-hidden border bg-white shadow-sm" style={baseStyle}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          alt=""
          className="h-full w-full"
          src={element.src}
          style={{ objectFit: element.fit ?? "cover" }}
        />
      </div>
    );
  }

  if (element.type === "shape") {
    return (
      <div
        className={`h-full w-full border shadow-sm canvas-shape-${element.shape ?? "rect"}`}
        style={baseStyle}
      />
    );
  }

  if (element.type === "sticker") {
    return (
      <div
        className={`grid h-full w-full place-items-center canvas-effect-${element.effect ?? "none"} canvas-sticker-${element.sticker ?? "flower"}`}
        style={{ color: element.color }}
      />
    );
  }

  if (element.type === "youtube") {
    return (
      <div className="h-full w-full overflow-hidden border bg-black" style={baseStyle}>
        <iframe
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
          allowFullScreen
          className={`h-full w-full rounded-[inherit] ${editable ? "pointer-events-none" : ""}`}
          src={getYouTubeSrc(element)}
          title={element.text ?? "YouTube video"}
        />
      </div>
    );
  }

  if (element.type === "audio") {
    return (
      <div
        className="flex h-full w-full items-center gap-3 border px-4 text-sm font-semibold shadow-sm backdrop-blur"
        style={baseStyle}
      >
        <Music2 size={18} />
        <span>{element.text}</span>
      </div>
    );
  }

  if (element.type === "password") {
    return (
      <div className="flex h-full w-full flex-col items-center justify-center border p-3 text-center shadow-sm backdrop-blur" style={baseStyle}>
        <LockKeyhole size={24} />
        <p className="mt-2 text-sm font-semibold">{element.text}</p>
        <div className="mt-3 grid grid-cols-3 gap-1">
          {keypad.slice(0, 9).map((digit) => (
            <button
              className="grid size-9 place-items-center rounded-sm bg-white/70 text-xs shadow-sm"
              key={digit}
              onClick={(event) => {
                event.stopPropagation();
                if (!editable) {
                  tryCode(digit);
                }
              }}
              type="button"
            >
              {digit}
            </button>
          ))}
        </div>
      </div>
    );
  }

  if (element.type === "prompt") {
    return (
      <div className="flex h-full w-full flex-col items-center justify-center border p-4 text-center shadow-sm backdrop-blur" style={baseStyle}>
        <p className="text-lg font-bold leading-tight">{element.text}</p>
        <p className="mt-2 text-xs opacity-70">{element.subtext}</p>
        <div className="mt-4 flex gap-3">
          <button
            className="grid size-12 place-items-center rounded-full bg-[#a83f52] text-white"
            onClick={(event) => {
              event.stopPropagation();
              if (!editable) {
                onInteract("decline");
              }
            }}
            type="button"
          >
            <X size={22} />
          </button>
          <button
            className="grid size-12 place-items-center rounded-full bg-[#69724d] text-white"
            onClick={(event) => {
              event.stopPropagation();
              if (!editable) {
                onInteract("accept");
              }
            }}
            type="button"
          >
            <Check size={22} />
          </button>
        </div>
      </div>
    );
  }

  if (element.type === "scratch") {
    return (
      <button
        className="relative h-full w-full overflow-hidden border bg-white p-3 text-center shadow-sm"
        onClick={(event) => {
          event.stopPropagation();
          if (!editable) {
            onInteract("reveal");
          }
        }}
        style={baseStyle}
        type="button"
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          alt=""
          className="absolute inset-0 h-full w-full"
          src={element.src}
          style={{ objectFit: element.fit ?? "cover" }}
        />
        <div
          className={`absolute inset-0 grid place-items-center bg-[linear-gradient(135deg,#ded4cf,#f3eee9)] font-serif text-xl italic text-white transition-all duration-500 ${
            revealed ? "translate-x-full opacity-0" : ""
          }`}
        >
          {element.text}
        </div>
        <span className="relative z-10 rounded-sm bg-white/80 px-2 py-1 text-xs">
          {revealed ? element.revealText : ""}
        </span>
      </button>
    );
  }

  if (element.type === "countdown") {
    return <CountdownElement element={element} />;
  }

  if (element.type === "gallery") {
    const items = element.items?.length ? element.items : [element.src ?? ""];
    const current = Math.max(0, Math.min(galleryIndex, items.length - 1));
    return (
      <div className="relative h-full w-full overflow-hidden border shadow-sm" style={baseStyle}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img alt="" className="h-full w-full object-cover" src={items[current]} />
        <div className="absolute bottom-2 left-0 right-0 flex justify-center gap-1">
          {items.map((item, index) => (
            <button
              aria-label={`Show image ${index + 1}`}
              className={`size-2 rounded-full ${index === current ? "bg-white" : "bg-white/40"}`}
              key={`${item}-${index}`}
              onClick={(event) => {
                event.stopPropagation();
                if (!editable) {
                  onGallery(index);
                }
              }}
              type="button"
            />
          ))}
        </div>
      </div>
    );
  }

  if (element.type === "envelope") {
    return (
      <button
        className="relative h-full w-full overflow-hidden border p-4 text-center shadow-sm"
        onClick={(event) => {
          event.stopPropagation();
          if (!editable) {
            onInteract("reveal");
          }
        }}
        style={baseStyle}
        type="button"
      >
        <span className={`absolute inset-x-0 top-0 h-1/2 origin-top bg-black/5 transition-transform duration-500 ${revealed ? "-rotate-x-45 -translate-y-4" : ""}`} />
        <span className="relative z-10 flex h-full items-center justify-center text-lg font-semibold">
          {revealed ? element.revealText : element.text}
        </span>
      </button>
    );
  }

  return (
    <div className="flex h-full w-full items-center justify-center gap-2 border text-sm" style={baseStyle}>
      <Heart size={20} />
      <span>{element.text}</span>
      <MessageCircle size={18} />
    </div>
  );
}

function CountdownElement({ element }: { element: CanvasElement }) {
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, []);

  const target = element.date ? new Date(element.date).getTime() : now;
  const distance = Math.max(0, target - now);
  const days = Math.floor(distance / 86_400_000);
  const hours = Math.floor((distance / 3_600_000) % 24);
  const minutes = Math.floor((distance / 60_000) % 60);

  return (
    <div
      className="flex h-full w-full flex-col items-center justify-center border p-3 text-center shadow-sm backdrop-blur"
      style={{
        color: element.color,
        background: element.background,
        borderColor: element.borderColor,
        borderRadius: element.radius,
      }}
    >
      <p className="text-xs font-semibold uppercase tracking-[0.18em] opacity-70">{element.text}</p>
      <p className="mt-2 font-mono text-2xl font-semibold">
        {days}d {hours}h {minutes}m
      </p>
    </div>
  );
}

function LockOverlay({
  code,
  settings,
  tryCode,
  updateCode,
}: {
  code: string;
  settings: CanvasSite["settings"];
  tryCode: (value: string) => void;
  updateCode: (value: string) => void;
}) {
  return (
    <div className="absolute inset-0 z-[1000] grid place-items-center bg-[#fff6ec]/72 p-8 backdrop-blur-sm">
      <div className="w-[230px] rounded-[24px] border border-[#7c1f31]/10 bg-white/46 p-5 text-center shadow-[0_22px_70px_rgba(124,31,49,0.22)]">
        <LockKeyhole className="mx-auto text-[#7c1f31]" size={28} />
        <h2 className="mt-3 font-serif text-2xl font-semibold text-[#7c1f31]">{settings.lockTitle}</h2>
        <p className="mt-1 text-xs text-[#846765]">{settings.lockSubtitle}</p>
        <div className="mx-auto mt-4 flex h-9 w-32 items-center justify-center rounded-sm bg-white/70 font-mono tracking-[0.35em] text-[#7c1f31]">
          {code.replace(/./g, "•")}
        </div>
        <div className="mt-4 grid grid-cols-3 gap-2">
          {keypad.slice(0, 9).map((digit) => (
            <button
              className="grid h-10 place-items-center rounded-sm border border-[#7c1f31]/10 bg-white/65 text-sm text-[#7c1f31]"
              key={digit}
              onClick={() => {
                const next = `${code}${digit}`;
                updateCode(next);
                tryCode(next);
              }}
              type="button"
            >
              {digit}
            </button>
          ))}
          <button
            className="col-start-2 grid h-10 place-items-center rounded-sm border border-[#7c1f31]/10 bg-white/65 text-sm text-[#7c1f31]"
            onClick={() => {
              const next = `${code}0`;
              updateCode(next);
              tryCode(next);
            }}
            type="button"
          >
            0
          </button>
          <button
            className="grid h-10 place-items-center rounded-sm border border-[#7c1f31]/10 bg-white/65 text-sm text-[#7c1f31]"
            onClick={() => updateCode(code.slice(0, -1))}
            type="button"
          >
            x
          </button>
        </div>
      </div>
    </div>
  );
}

function ConfettiBurst() {
  return (
    <div className="pointer-events-none absolute inset-0 z-[1001] overflow-hidden">
      {Array.from({ length: 24 }).map((_, index) => (
        <span
          className="canvas-confetti absolute block size-2 rounded-full"
          key={index}
          style={
            {
              left: `${8 + ((index * 17) % 84)}%`,
              animationDelay: `${(index % 8) * 0.05}s`,
              background: ["#a83f52", "#bd8b45", "#69724d", "#fff4e8"][index % 4],
            } as React.CSSProperties
          }
        />
      ))}
    </div>
  );
}
