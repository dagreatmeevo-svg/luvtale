"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowRight,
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
      scale: number;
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
  fitToViewport?: boolean;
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

  if (element.controls === false) {
    params.set("controls", "0");
  }

  if (element.startTime && element.startTime > 0) {
    params.set("start", String(Math.round(element.startTime)));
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

function mediaStyle(element: CanvasElement): React.CSSProperties {
  return {
    objectFit: element.fit ?? "cover",
    objectPosition: `${element.objectPositionX ?? 50}% ${element.objectPositionY ?? 50}%`,
    transform: `scale(${element.imageScale ?? 1})`,
    transformOrigin: `${element.objectPositionX ?? 50}% ${element.objectPositionY ?? 50}%`,
  };
}

function pageBackgroundStyle(pageItem: CanvasPage): React.CSSProperties {
  return {
    objectFit: pageItem.backgroundFit ?? "cover",
    objectPosition: `${pageItem.backgroundPositionX ?? 50}% ${pageItem.backgroundPositionY ?? 50}%`,
    transform: `scale(${pageItem.backgroundScale ?? 1})`,
    transformOrigin: `${pageItem.backgroundPositionX ?? 50}% ${pageItem.backgroundPositionY ?? 50}%`,
  };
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
  fitToViewport = !editable,
}: Props) {
  const [runtimePageId, setRuntimePageId] = useState(canvas?.activePageId);
  const [autoDevice, setAutoDevice] = useState<CanvasDevice>("mobile");
  const [interaction, setInteraction] = useState<Interaction>(null);
  const [unlocked, setUnlocked] = useState(!canvas?.settings.passwordEnabled || editable);
  const [code, setCode] = useState("");
  const [confettiKey, setConfettiKey] = useState(0);
  const [revealed, setRevealed] = useState<Record<string, boolean>>({});
  const [galleryIndex, setGalleryIndex] = useState<Record<string, number>>({});
  const [elementCodes, setElementCodes] = useState<Record<string, string>>({});
  const [elementCodeErrors, setElementCodeErrors] = useState<Record<string, boolean>>({});
  const [lockError, setLockError] = useState(false);
  const [musicOn, setMusicOn] = useState(false);
  const [availableWidth, setAvailableWidth] = useState(0);
  const shellRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLDivElement | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);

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

  useEffect(() => {
    if (!fitToViewport) {
      return;
    }

    const node = shellRef.current;
    if (!node) {
      return;
    }

    const measuredNode = node;
    let frame = 0;
    function syncWidth() {
      window.cancelAnimationFrame(frame);
      frame = window.requestAnimationFrame(() => setAvailableWidth(measuredNode.clientWidth));
    }

    syncWidth();
    const observer = new ResizeObserver(syncWidth);
    observer.observe(measuredNode);
    window.addEventListener("resize", syncWidth);
    return () => {
      window.cancelAnimationFrame(frame);
      observer.disconnect();
      window.removeEventListener("resize", syncWidth);
    };
  }, [fitToViewport]);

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
      const dx = (event.clientX - currentInteraction.startX) / currentInteraction.scale;
      const dy = (event.clientY - currentInteraction.startY) / currentInteraction.scale;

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

  const currentCanvas = canvas;
  const stageScale =
    fitToViewport && availableWidth
      ? Math.min(1, Math.max(0.2, (availableWidth - 24) / resolvedPage.width))
      : 1;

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

  function navigateNextPage() {
    const currentIndex = currentCanvas.pages.findIndex((pageItem) => pageItem.id === basePage?.id);
    const nextPage = currentCanvas.pages[currentIndex + 1] ?? currentCanvas.pages[0];
    navigate(nextPage?.id);
  }

  function isCorrectCode(nextCode: string, element?: CanvasElement) {
    const expected = element?.password ?? canvas?.settings.password ?? "143";
    return nextCode === expected;
  }

  function submitElementCode(element: CanvasElement) {
    const nextCode = elementCodes[element.id] ?? "";
    if (isCorrectCode(nextCode, element)) {
      setUnlocked(true);
      setElementCodes((state) => ({ ...state, [element.id]: "" }));
      setElementCodeErrors((state) => ({ ...state, [element.id]: false }));
      navigate(element?.acceptedPageId);
    } else {
      setElementCodeErrors((state) => ({ ...state, [element.id]: true }));
    }
  }

  function submitLockCode() {
    if (isCorrectCode(code)) {
      setUnlocked(true);
      setLockError(false);
      setCode("");
      if (currentCanvas.settings.confettiOnUnlock) {
        triggerConfetti();
      }
    } else {
      setLockError(true);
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
      scale: stageScale,
      origin: { ...elementItem },
      centerX: rect ? rect.left + (elementItem.x + elementItem.width / 2) * stageScale : undefined,
      centerY: rect ? rect.top + (elementItem.y + elementItem.height / 2) * stageScale : undefined,
    });
  }

  return (
    <div className={`canvas-renderer w-full ${className}`} ref={shellRef}>
      {showChrome && (
        <div className="mb-3 flex items-center justify-between text-xs text-muted">
          <span>{resolvedPage.name}</span>
          <span>{resolvedPage.width} x {resolvedPage.height}</span>
        </div>
      )}
      <div
        className="relative mx-auto"
        style={{
          width: resolvedPage.width * stageScale,
          height: resolvedPage.height * stageScale,
        }}
      >
        <div
          className="canvas-stage absolute left-0 top-0 overflow-hidden rounded-[26px] border border-black/10 bg-white shadow-[0_28px_80px_rgba(20,20,20,0.18)]"
          onPointerDown={() => editable && onSelect?.(null)}
          ref={canvasRef}
          style={{
            width: resolvedPage.width,
            height: resolvedPage.height,
            background: resolvedPage.background,
            transform: `scale(${stageScale})`,
            transformOrigin: "top left",
          }}
        >
        <Texture texture={resolvedPage.texture} />
        {resolvedPage.backgroundImage && (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            alt=""
            className="absolute inset-0 h-full w-full opacity-60"
            src={resolvedPage.backgroundImage}
            style={pageBackgroundStyle(resolvedPage)}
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
                  if (action === "next") {
                    navigateNextPage();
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
                onPasswordBackspace={() => {
                  setElementCodeErrors((state) => ({ ...state, [elementItem.id]: false }));
                  setElementCodes((state) => ({
                    ...state,
                    [elementItem.id]: (state[elementItem.id] ?? "").slice(0, -1),
                  }));
                }}
                onPasswordClear={() => {
                  setElementCodeErrors((state) => ({ ...state, [elementItem.id]: false }));
                  setElementCodes((state) => ({ ...state, [elementItem.id]: "" }));
                }}
                onPasswordDigit={(digit) => {
                  setElementCodeErrors((state) => ({ ...state, [elementItem.id]: false }));
                  setElementCodes((state) => ({
                    ...state,
                    [elementItem.id]: `${state[elementItem.id] ?? ""}${digit}`.slice(-8),
                  }));
                }}
                onPasswordSubmit={() => submitElementCode(elementItem)}
                passwordCode={elementCodes[elementItem.id] ?? ""}
                passwordError={Boolean(elementCodeErrors[elementItem.id])}
                revealed={Boolean(revealed[elementItem.id])}
              />
              {editable && selected && (
                <>
                  <button
                    aria-label="Resize element"
                    className="absolute -bottom-4 -right-4 z-50 grid size-9 touch-none place-items-center rounded-full border border-white bg-[#141414] text-white shadow"
                    onPointerDown={(event) => startInteraction(event, elementItem, "resize")}
                    type="button"
                  >
                    <span className="block size-2 border-b border-r border-current" />
                  </button>
                  <button
                    aria-label="Rotate element"
                    className="absolute -right-4 -top-4 z-50 grid size-9 touch-none place-items-center rounded-full border border-white bg-[#141414] text-white shadow"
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
            error={lockError}
            onBackspace={() => {
              setLockError(false);
              setCode((value) => value.slice(0, -1));
            }}
            onClear={() => {
              setLockError(false);
              setCode("");
            }}
            onDigit={(digit) => {
              setLockError(false);
              setCode((value) => `${value}${digit}`.slice(-8));
            }}
            onSubmit={submitLockCode}
            settings={canvas.settings}
          />
        )}
        </div>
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
  onInteract: (action: "accept" | "decline" | "confetti" | "next" | "reveal") => void;
  onPasswordBackspace: () => void;
  onPasswordClear: () => void;
  onPasswordDigit: (digit: string) => void;
  onPasswordSubmit: () => void;
  passwordCode: string;
  passwordError: boolean;
};

function ElementView({
  editable,
  element,
  galleryIndex,
  onPasswordBackspace,
  onPasswordClear,
  onPasswordDigit,
  onPasswordSubmit,
  onGallery,
  onInteract,
  passwordCode,
  passwordError,
  revealed,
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
          if (element.href === "#next") {
            event.preventDefault();
            onInteract("next");
            return;
          }
          if (!element.href || element.href.startsWith("#")) {
            event.preventDefault();
            onInteract("confetti");
          }
        }}
        style={{
          ...baseStyle,
          fontFamily: element.fontFamily,
          fontSize: element.fontSize,
          fontWeight: element.fontWeight,
          letterSpacing: element.letterSpacing,
          lineHeight: element.lineHeight,
        }}
      >
        {element.text}
        {element.icon === "arrow" && <ArrowRight aria-hidden size={15} />}
        {element.icon === "heart" && <Heart aria-hidden size={15} />}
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
          style={mediaStyle(element)}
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
    if (element.src) {
      return (
        <div
          className={`grid h-full w-full place-items-center overflow-hidden canvas-effect-${element.effect ?? "none"}`}
          style={{ borderRadius: element.radius }}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            alt=""
            className="h-full w-full"
            src={element.src}
            style={{
              ...mediaStyle({ ...element, fit: element.fit ?? "contain" }),
              filter: "drop-shadow(0 12px 18px rgba(20, 20, 20, 0.16))",
            }}
          />
        </div>
      );
    }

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
        {editable ? (
          <span>{element.text}</span>
        ) : (
          <audio className="min-w-0 flex-1" controls src={element.audioUrl} />
        )}
      </div>
    );
  }

  if (element.type === "password") {
    return (
      <div className="h-full w-full overflow-hidden border shadow-sm backdrop-blur" style={baseStyle}>
        <PasswordPad
          code={passwordCode}
          compact
          disabled={editable}
          error={passwordError}
          onBackspace={onPasswordBackspace}
          onClear={onPasswordClear}
          onDigit={onPasswordDigit}
          onSubmit={onPasswordSubmit}
          subtitle={element.subtext}
          title={element.text ?? "Enter code"}
        />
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
      <ScratchElement
        baseStyle={baseStyle}
        editable={editable}
        element={element}
        onReveal={() => onInteract("reveal")}
        revealed={revealed}
      />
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
        <img
          alt=""
          className="h-full w-full"
          src={items[current]}
          style={mediaStyle(element)}
        />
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

  const parsedTarget = element.date ? new Date(element.date).getTime() : now;
  const target = Number.isFinite(parsedTarget) ? parsedTarget : now;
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

function ScratchElement({
  baseStyle,
  editable,
  element,
  onReveal,
  revealed,
}: {
  baseStyle: React.CSSProperties;
  editable: boolean;
  element: CanvasElement;
  onReveal: () => void;
  revealed: boolean;
}) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [drawing, setDrawing] = useState(false);
  const [progress, setProgress] = useState(0);
  const revealedRef = useRef(false);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) {
      return;
    }

    const width = Math.max(1, Math.round(element.width));
    const height = Math.max(1, Math.round(element.height));
    const ratio = window.devicePixelRatio || 1;
    canvas.width = width * ratio;
    canvas.height = height * ratio;
    canvas.style.width = "100%";
    canvas.style.height = "100%";

    const context = canvas.getContext("2d");
    if (!context) {
      return;
    }

    context.setTransform(ratio, 0, 0, ratio, 0, 0);
    const gradient = context.createLinearGradient(0, 0, width, height);
    gradient.addColorStop(0, "#c9c2bf");
    gradient.addColorStop(0.45, "#ede4df");
    gradient.addColorStop(1, "#b4aaa7");
    context.fillStyle = gradient;
    context.fillRect(0, 0, width, height);
    context.globalCompositeOperation = "source-over";
    context.fillStyle = "rgba(255,255,255,0.42)";
    for (let x = -height; x < width + height; x += 22) {
      context.beginPath();
      context.moveTo(x, 0);
      context.lineTo(x + height, height);
      context.lineWidth = 8;
      context.strokeStyle = "rgba(255,255,255,0.18)";
      context.stroke();
    }
    context.fillStyle = "#7c6f6d";
    context.font = `${Math.max(14, Math.min(24, element.fontSize ?? 20))}px Georgia, serif`;
    context.textAlign = "center";
    context.textBaseline = "middle";
    context.fillText(element.text ?? "Scratch me", width / 2, height / 2);
    context.globalCompositeOperation = "destination-out";
    setProgress(0);
    revealedRef.current = false;
  }, [element.height, element.id, element.text, element.width, element.fontSize]);

  function pointFromEvent(event: React.PointerEvent<HTMLCanvasElement>) {
    const canvas = canvasRef.current;
    if (!canvas) {
      return null;
    }

    const rect = canvas.getBoundingClientRect();
    return {
      x: ((event.clientX - rect.left) / rect.width) * element.width,
      y: ((event.clientY - rect.top) / rect.height) * element.height,
    };
  }

  function scratchAt(event: React.PointerEvent<HTMLCanvasElement>) {
    const canvas = canvasRef.current;
    const point = pointFromEvent(event);
    const context = canvas?.getContext("2d");
    if (!canvas || !context || !point) {
      return;
    }

    context.globalCompositeOperation = "destination-out";
    context.beginPath();
    context.arc(point.x, point.y, Math.max(16, Math.min(element.width, element.height) * 0.08), 0, Math.PI * 2);
    context.fill();
    updateScratchProgress(canvas, context);
  }

  function updateScratchProgress(canvas: HTMLCanvasElement, context: CanvasRenderingContext2D) {
    const pixels = context.getImageData(0, 0, canvas.width, canvas.height).data;
    let cleared = 0;
    const sampleStep = 24;

    for (let index = 3; index < pixels.length; index += sampleStep * 4) {
      if (pixels[index] < 24) {
        cleared += 1;
      }
    }

    const total = Math.max(1, Math.floor(pixels.length / (sampleStep * 4)));
    const nextProgress = cleared / total;
    setProgress(nextProgress);

    if (nextProgress > 0.42 && !revealedRef.current) {
      revealedRef.current = true;
      onReveal();
    }
  }

  return (
    <div className="relative h-full w-full overflow-hidden border bg-white text-center shadow-sm" style={baseStyle}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        alt=""
        className="absolute inset-0 h-full w-full"
        src={element.src}
        style={mediaStyle(element)}
      />
      <div className={`absolute inset-0 grid place-items-center p-3 transition-opacity duration-300 ${revealed ? "opacity-100" : "opacity-0"}`}>
        <span className="rounded-sm bg-white/86 px-3 py-2 text-xs font-semibold text-[#5f4640] shadow-sm">
          {element.revealText}
        </span>
      </div>
      {!revealed && (
        <canvas
          aria-label={element.text ?? "Scratch reveal"}
          className={`absolute inset-0 h-full w-full ${editable ? "pointer-events-none" : "touch-none cursor-crosshair"}`}
          onPointerDown={(event) => {
            if (editable) {
              return;
            }
            event.stopPropagation();
            event.currentTarget.setPointerCapture(event.pointerId);
            setDrawing(true);
            scratchAt(event);
          }}
          onPointerMove={(event) => {
            if (!drawing || editable) {
              return;
            }
            event.stopPropagation();
            scratchAt(event);
          }}
          onPointerUp={(event) => {
            event.stopPropagation();
            setDrawing(false);
          }}
          ref={canvasRef}
        />
      )}
      {!editable && !revealed && (
        <span className="pointer-events-none absolute bottom-2 left-1/2 -translate-x-1/2 rounded-full bg-white/76 px-2 py-1 text-[10px] font-semibold text-[#6f625e] shadow-sm">
          {Math.round(progress * 100)}%
        </span>
      )}
    </div>
  );
}

function LockOverlay({
  code,
  error,
  onBackspace,
  onClear,
  onDigit,
  onSubmit,
  settings,
}: {
  code: string;
  error: boolean;
  onBackspace: () => void;
  onClear: () => void;
  onDigit: (digit: string) => void;
  onSubmit: () => void;
  settings: CanvasSite["settings"];
}) {
  return (
    <div className="absolute inset-0 z-[1000] grid place-items-center bg-[#fff6ec]/76 p-4 backdrop-blur-md sm:p-8">
      <PasswordPad
        code={code}
        error={error}
        onBackspace={onBackspace}
        onClear={onClear}
        onDigit={onDigit}
        onSubmit={onSubmit}
        subtitle={settings.lockSubtitle}
        title={settings.lockTitle}
      />
    </div>
  );
}

function PasswordPad({
  code,
  compact = false,
  disabled = false,
  error,
  onBackspace,
  onClear,
  onDigit,
  onSubmit,
  subtitle,
  title,
}: {
  code: string;
  compact?: boolean;
  disabled?: boolean;
  error: boolean;
  onBackspace: () => void;
  onClear: () => void;
  onDigit: (digit: string) => void;
  onSubmit: () => void;
  subtitle?: string;
  title: string;
}) {
  const dots = Array.from({ length: Math.max(4, Math.min(8, Math.max(code.length, 4))) });

  return (
    <div
      className={`mx-auto flex w-full max-w-[300px] flex-col items-center justify-center text-center text-[#7c1f31] ${
        compact
          ? "h-full p-3"
          : "rounded-[26px] border border-[#7c1f31]/10 bg-white/58 p-5 shadow-[0_22px_70px_rgba(124,31,49,0.22)]"
      } ${error ? "canvas-shake" : ""}`}
    >
      <LockKeyhole size={compact ? 20 : 30} />
      <p className={`${compact ? "mt-2 text-sm" : "mt-3 font-serif text-2xl"} font-semibold leading-tight`}>
        {title}
      </p>
      {subtitle && <p className="mt-1 text-[11px] leading-4 text-[#846765]">{subtitle}</p>}
      <div
        aria-label="Entered password"
        className={`mt-3 flex items-center justify-center gap-2 rounded-sm border px-3 ${
          error ? "border-[#a83f52]/40 bg-[#a83f52]/10" : "border-[#7c1f31]/10 bg-white/70"
        } ${compact ? "h-8 w-32" : "h-10 w-40"}`}
      >
        {dots.map((_, index) => (
          <span
            className={`block rounded-full ${index < code.length ? "bg-[#7c1f31]" : "bg-[#7c1f31]/16"} ${
              compact ? "size-1.5" : "size-2"
            }`}
            key={index}
          />
        ))}
      </div>
      {error && <p className="mt-2 text-[11px] font-semibold text-[#a83f52]">Wrong code. Try again.</p>}
      <div className={`mt-3 grid w-full grid-cols-3 ${compact ? "gap-1" : "gap-2"}`}>
        {keypad.slice(0, 9).map((digit) => (
          <button
            className={`${compact ? "h-8" : "h-11"} rounded-sm border border-[#7c1f31]/10 bg-white/70 text-sm font-semibold text-[#7c1f31] shadow-sm transition hover:bg-white disabled:pointer-events-none disabled:opacity-70`}
            disabled={disabled}
            key={digit}
            onClick={(event) => {
              event.stopPropagation();
              onDigit(digit);
            }}
            type="button"
          >
            {digit}
          </button>
        ))}
        <button
          className={`${compact ? "h-8 text-[11px]" : "h-11 text-xs"} rounded-sm border border-[#7c1f31]/10 bg-white/55 font-semibold text-[#7c1f31] shadow-sm transition hover:bg-white disabled:pointer-events-none disabled:opacity-70`}
          disabled={disabled}
          onClick={(event) => {
            event.stopPropagation();
            onClear();
          }}
          type="button"
        >
          Clear
        </button>
        <button
          className={`${compact ? "h-8" : "h-11"} rounded-sm border border-[#7c1f31]/10 bg-white/70 text-sm font-semibold text-[#7c1f31] shadow-sm transition hover:bg-white disabled:pointer-events-none disabled:opacity-70`}
          disabled={disabled}
          onClick={(event) => {
            event.stopPropagation();
            onDigit("0");
          }}
          type="button"
        >
          0
        </button>
        <button
          className={`${compact ? "h-8 text-[11px]" : "h-11 text-xs"} rounded-sm border border-[#7c1f31]/10 bg-white/55 font-semibold text-[#7c1f31] shadow-sm transition hover:bg-white disabled:pointer-events-none disabled:opacity-70`}
          disabled={disabled}
          onClick={(event) => {
            event.stopPropagation();
            onBackspace();
          }}
          type="button"
        >
          Del
        </button>
      </div>
      <button
        className={`${compact ? "mt-2 h-8 text-xs" : "mt-3 h-11 text-sm"} w-full rounded-sm bg-[#7c1f31] px-4 font-semibold text-white shadow-sm transition hover:bg-[#641726] disabled:pointer-events-none disabled:opacity-70`}
        disabled={disabled || !code}
        onClick={(event) => {
          event.stopPropagation();
          onSubmit();
        }}
        type="button"
      >
        Unlock
      </button>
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
