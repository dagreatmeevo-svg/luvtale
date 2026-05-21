"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import {
  AlignCenterHorizontal,
  AlignCenterVertical,
  ArrowDown,
  ArrowUp,
  ArrowUpRight,
  CalendarDays,
  CheckCircle2,
  Clipboard,
  Copy,
  Download,
  Eye,
  GalleryHorizontal,
  GripVertical,
  Grid3X3,
  Heart,
  Image as ImageIcon,
  Layers,
  LetterText,
  LockKeyhole,
  Monitor,
  MessageCircleHeart,
  MousePointer2,
  Music2,
  Paintbrush,
  Plus,
  Redo2,
  Save,
  Send,
  Settings2,
  Sidebar,
  Sparkles,
  Square,
  Smartphone,
  Tablet,
  Trash2,
  Type,
  Undo2,
  Video,
  X,
} from "lucide-react";
import { CanvasRenderer } from "@/components/canvas-renderer";
import {
  ASPECT_RATIO_OPTIONS,
  CANVAS_PRESETS,
  DEVICE_ORDER,
  DEVICE_PRESETS,
  FONT_OPTIONS,
  SHAPE_OPTIONS,
  STICKER_OPTIONS,
  createCanvasSite,
  createElement,
  getAspectRatioValue,
  getActiveCanvasPage,
  resolveCanvasPage,
  withActiveCanvasPage,
  withActiveCanvasPageDeviceLayout,
} from "@/lib/canvas";
import { createWebsiteFromTemplate, getTemplate, makeSlug } from "@/lib/templates";
import {
  findWebsite,
  listMediaAssets,
  publishWebsite,
  saveWebsite,
  setStoredPlan,
  uploadImage,
  type MediaAsset,
} from "@/lib/website-store";
import type {
  CanvasDevice,
  CanvasElement,
  CanvasElementType,
  CanvasPage,
  CanvasSite,
  TemplateId,
  WebsiteContent,
} from "@/lib/types";

type ToolItem = {
  type: CanvasElementType;
  label: string;
  icon: React.ComponentType<{ size?: number }>;
};

type MobilePanel = "blocks" | "canvas" | "settings";

const tools: ToolItem[] = [
  { type: "text", label: "Text", icon: Type },
  { type: "button", label: "Button", icon: MousePointer2 },
  { type: "image", label: "Image", icon: ImageIcon },
  { type: "shape", label: "Shape", icon: Square },
  { type: "sticker", label: "Sticker", icon: Sparkles },
  { type: "password", label: "Lock", icon: LockKeyhole },
  { type: "prompt", label: "Yes / No", icon: MessageCircleHeart },
  { type: "scratch", label: "Scratch", icon: Paintbrush },
  { type: "envelope", label: "Letter", icon: LetterText },
  { type: "gallery", label: "Gallery", icon: GalleryHorizontal },
  { type: "youtube", label: "YouTube", icon: Video },
  { type: "audio", label: "Audio", icon: Music2 },
  { type: "countdown", label: "Date", icon: CalendarDays },
  { type: "reaction", label: "Reaction", icon: Heart },
];

const deviceIcons: Record<CanvasDevice, React.ComponentType<{ size?: number }>> = {
  mobile: Smartphone,
  tablet: Tablet,
  desktop: Monitor,
};

function id(prefix: string) {
  return `${prefix}-${crypto.randomUUID().slice(0, 8)}`;
}

function createBlankPage(): CanvasPage {
  return {
    id: id("page"),
    name: "New page",
    width: CANVAS_PRESETS.width,
    height: CANVAS_PRESETS.height,
    background: "linear-gradient(135deg, #fffaf3 0%, #f2dfd7 100%)",
    texture: "paper",
    elements: [
      createElement("text", 1),
      {
        ...createElement("sticker", 2),
        x: 272,
        y: 72,
        width: 62,
        height: 62,
        sticker: "sparkle",
        color: "#bd8b45",
      },
    ],
  };
}

function ensureCanvas(input: WebsiteContent): WebsiteContent {
  if (input.canvas) {
    return { ...input, plan: "paid" };
  }

  return {
    ...input,
    plan: "paid",
    canvas: createCanvasSite(input.templateId, input.title),
  };
}

export function EditorClient() {
  const params = useSearchParams();
  const [site, setSite] = useState<WebsiteContent | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [past, setPast] = useState<WebsiteContent[]>([]);
  const [future, setFuture] = useState<WebsiteContent[]>([]);
  const [status, setStatus] = useState("");
  const [busy, setBusy] = useState(false);
  const [device, setDevice] = useState<CanvasDevice>("mobile");
  const [mobilePanel, setMobilePanel] = useState<MobilePanel>("canvas");
  const [previewOpen, setPreviewOpen] = useState(false);
  const [origin] = useState(() => (typeof window === "undefined" ? "" : window.location.origin));
  const [shareCopied, setShareCopied] = useState(false);
  const [lastSavedAt, setLastSavedAt] = useState<string | null>(null);
  const [mediaAssets, setMediaAssets] = useState<MediaAsset[]>([]);
  const [draggingPageId, setDraggingPageId] = useState<string | null>(null);
  const keyboardStateRef = useRef<{
    activePage: CanvasPage | null;
    selectedElement: CanvasElement | null;
    updateElement: (elementId: string, patch: Partial<CanvasElement>, record?: boolean) => void;
  }>({
    activePage: null,
    selectedElement: null,
    updateElement: () => undefined,
  });

  useEffect(() => {
    const siteId = params.get("id");
    const templateId = (params.get("template") as TemplateId | null) ?? "blank";
    setStoredPlan("paid");

    if (siteId) {
      findWebsite(siteId).then((existing) => {
        window.requestAnimationFrame(() => {
          if (existing) {
            const nextSite = ensureCanvas(existing);
            setSite(nextSite);
            setLastSavedAt(nextSite.updatedAt);
            refreshMedia(nextSite.id);
          } else {
            const nextSite = createWebsiteFromTemplate("blank", "paid");
            setStatus("Site was not found. A new full-access draft was created.");
            setSite(nextSite);
            setLastSavedAt(nextSite.updatedAt);
            refreshMedia(nextSite.id);
          }
        });
      });
      return;
    }

    const frame = window.requestAnimationFrame(() => {
      const nextSite = createWebsiteFromTemplate(getTemplate(templateId).id, "paid");
      setSite(nextSite);
      setLastSavedAt(nextSite.updatedAt);
      refreshMedia(nextSite.id);
    });
    return () => window.cancelAnimationFrame(frame);
  }, [params]);

  const canvas = site?.canvas;
  const baseActivePage = canvas ? getActiveCanvasPage(canvas) : null;
  const activePage = useMemo(
    () => (baseActivePage ? resolveCanvasPage(baseActivePage, device) : null),
    [baseActivePage, device],
  );
  const selectedElement = useMemo(() => {
    if (!activePage || !selectedId) {
      return null;
    }

    return activePage.elements.find((element) => element.id === selectedId) ?? null;
  }, [activePage, selectedId]);
  const publicPath = site ? `/site/${makeSlug(site.slug || site.title)}` : "";
  const shareUrl = origin && publicPath ? `${origin}${publicPath}` : publicPath;
  const hasUnsavedChanges = Boolean(past.length);
  const saveLabel = hasUnsavedChanges
    ? "Unsaved"
    : lastSavedAt
      ? `Saved ${new Date(lastSavedAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}`
      : "Draft";

  function refreshMedia(siteId?: string) {
    listMediaAssets(siteId)
      .then(setMediaAssets)
      .catch(() => setMediaAssets([]));
  }

  function commit(updater: (current: WebsiteContent) => WebsiteContent, record = true) {
    if (!site) {
      return;
    }

    if (record) {
      setPast((items) => [site, ...items].slice(0, 80));
      setFuture([]);
    }

    setSite(updater(site));
  }

  function updateCanvas(updater: (canvas: CanvasSite) => CanvasSite, record = true) {
    commit((current) => {
      const currentCanvas = current.canvas ?? createCanvasSite(current.templateId, current.title);
      return { ...current, canvas: updater(currentCanvas) };
    }, record);
  }

  function updatePage(patch: Partial<CanvasPage>, record = true) {
    updateCanvas((currentCanvas) => {
      const { name, ...rest } = patch;
      const layoutPatch: Partial<CanvasPage> = { ...rest };
      delete layoutPatch.id;
      delete layoutPatch.deviceLayouts;
      delete layoutPatch.elements;
      let nextCanvas = currentCanvas;

      if (name !== undefined) {
        nextCanvas = withActiveCanvasPage(nextCanvas, (page) => ({ ...page, name }));
      }

      if (Object.keys(layoutPatch).length) {
        nextCanvas = withActiveCanvasPageDeviceLayout(nextCanvas, device, (layout) => ({
          ...layout,
          ...layoutPatch,
        }));
      }

      return nextCanvas;
    }, record);
  }

  function updateElement(elementId: string, patch: Partial<CanvasElement>, record = true) {
    updateCanvas(
      (currentCanvas) =>
        withActiveCanvasPageDeviceLayout(currentCanvas, device, (layout) => ({
          ...layout,
          elements: layout.elements.map((element) =>
            element.id === elementId ? { ...element, ...patch } : element,
          ),
        })),
      record,
    );
  }

  useEffect(() => {
    keyboardStateRef.current = { activePage, selectedElement, updateElement };
  });

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      const { activePage: keyboardPage, selectedElement: keyboardElement, updateElement: keyboardUpdateElement } =
        keyboardStateRef.current;
      const target = event.target as HTMLElement | null;
      const isTyping =
        target?.tagName === "INPUT" ||
        target?.tagName === "TEXTAREA" ||
        target?.tagName === "SELECT" ||
        target?.isContentEditable;

      if (isTyping || !keyboardElement || !keyboardPage) {
        return;
      }

      const distance = event.shiftKey ? 10 : 1;
      const movement =
        event.key === "ArrowLeft"
          ? { x: -distance, y: 0 }
          : event.key === "ArrowRight"
            ? { x: distance, y: 0 }
            : event.key === "ArrowUp"
              ? { x: 0, y: -distance }
              : event.key === "ArrowDown"
                ? { x: 0, y: distance }
                : null;

      if (!movement) {
        return;
      }

      event.preventDefault();
      keyboardUpdateElement(
        keyboardElement.id,
        {
          x: Math.max(-80, Math.min(keyboardPage.width - 24, keyboardElement.x + movement.x)),
          y: Math.max(-80, Math.min(keyboardPage.height - 24, keyboardElement.y + movement.y)),
        },
        !event.repeat,
      );
    }

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  function addElement(type: CanvasElementType) {
    if (!activePage) {
      return;
    }

    const maxZ = Math.max(0, ...activePage.elements.map((element) => element.z));
    const created = createElement(type, maxZ + 1);
    const next = {
      ...created,
      x: Math.round((activePage.width - created.width) / 2),
      y: Math.round(Math.min(activePage.height - created.height - 40, Math.max(48, created.y))),
    };
    const mobileFallback = {
      ...next,
      width: Math.min(next.width, CANVAS_PRESETS.width - 48),
      height: Math.min(next.height, CANVAS_PRESETS.height - 80),
      x: Math.round((CANVAS_PRESETS.width - Math.min(next.width, CANVAS_PRESETS.width - 48)) / 2),
      y: Math.round(Math.min(CANVAS_PRESETS.height - next.height - 40, Math.max(48, next.y))),
    };

    updateCanvas((currentCanvas) => {
      let nextCanvas = withActiveCanvasPageDeviceLayout(currentCanvas, device, (layout) => ({
        ...layout,
        elements: [...layout.elements, next],
      }));

      if (device !== "mobile") {
        nextCanvas = withActiveCanvasPage(nextCanvas, (page) => ({
          ...page,
          elements: [...page.elements, mobileFallback],
        }));
      }

      return nextCanvas;
    });
    setSelectedId(next.id);
  }

  function deleteSelected() {
    if (!selectedId) {
      return;
    }

    updateCanvas((currentCanvas) =>
      withActiveCanvasPage(currentCanvas, (page) => {
        const deviceLayouts = DEVICE_ORDER.reduce<NonNullable<CanvasPage["deviceLayouts"]>>((layouts, layoutDevice) => {
          const layout = page.deviceLayouts?.[layoutDevice];
          if (layout) {
            layouts[layoutDevice] = {
              ...layout,
              elements: layout.elements.filter((element) => element.id !== selectedId),
            };
          }
          return layouts;
        }, {});

        return {
          ...page,
          elements: page.elements.filter((element) => element.id !== selectedId),
          deviceLayouts,
        };
      }),
    );
    setSelectedId(null);
  }

  function duplicateSelected() {
    if (!selectedElement || !activePage) {
      return;
    }

    const maxZ = Math.max(0, ...activePage.elements.map((element) => element.z));
    const copyElement = {
      ...selectedElement,
      id: id(selectedElement.type),
      x: selectedElement.x + 18,
      y: selectedElement.y + 18,
      z: maxZ + 1,
    };
    const mobileFallback = {
      ...copyElement,
      width: Math.min(copyElement.width, CANVAS_PRESETS.width - 48),
      height: Math.min(copyElement.height, CANVAS_PRESETS.height - 80),
      x: Math.round((CANVAS_PRESETS.width - Math.min(copyElement.width, CANVAS_PRESETS.width - 48)) / 2),
      y: Math.round(Math.min(CANVAS_PRESETS.height - copyElement.height - 40, Math.max(48, copyElement.y))),
    };

    updateCanvas((currentCanvas) => {
      let nextCanvas = withActiveCanvasPageDeviceLayout(currentCanvas, device, (layout) => ({
        ...layout,
        elements: [...layout.elements, copyElement],
      }));

      if (device !== "mobile") {
        nextCanvas = withActiveCanvasPage(nextCanvas, (page) => ({
          ...page,
          elements: [...page.elements, mobileFallback],
        }));
      }

      return nextCanvas;
    });
    setSelectedId(copyElement.id);
  }

  function changeLayer(direction: "up" | "down" | "front" | "back") {
    if (!selectedElement || !activePage) {
      return;
    }

    const zValues = activePage.elements.map((element) => element.z);
    const nextZ =
      direction === "front"
        ? Math.max(...zValues) + 1
        : direction === "back"
          ? Math.min(...zValues) - 1
          : selectedElement.z + (direction === "up" ? 1 : -1);
    updateElement(selectedElement.id, { z: nextZ });
  }

  function addPage() {
    const nextPage = createBlankPage();
    updateCanvas((currentCanvas) => ({
      ...currentCanvas,
      activePageId: nextPage.id,
      pages: [...currentCanvas.pages, nextPage],
    }));
    setSelectedId(null);
  }

  function setActivePage(pageId: string) {
    updateCanvas((currentCanvas) => ({ ...currentCanvas, activePageId: pageId }), false);
    setSelectedId(null);
  }

  function reorderPage(sourcePageId: string, targetPageId: string) {
    if (sourcePageId === targetPageId) {
      return;
    }

    updateCanvas((currentCanvas) => {
      const sourceIndex = currentCanvas.pages.findIndex((page) => page.id === sourcePageId);
      const targetIndex = currentCanvas.pages.findIndex((page) => page.id === targetPageId);

      if (sourceIndex < 0 || targetIndex < 0) {
        return currentCanvas;
      }

      const pages = [...currentCanvas.pages];
      const [movedPage] = pages.splice(sourceIndex, 1);
      pages.splice(targetIndex, 0, movedPage);

      return {
        ...currentCanvas,
        pages,
        activePageId: currentCanvas.activePageId,
      };
    });
    setDraggingPageId(null);
  }

  function updateCanvasSettings(patch: Partial<CanvasSite["settings"]>) {
    updateCanvas((currentCanvas) => ({
      ...currentCanvas,
      settings: { ...currentCanvas.settings, ...patch },
    }));
  }

  function updateSlug(value: string) {
    commit((current) => ({ ...current, slug: makeSlug(value || current.title) }));
    setShareCopied(false);
  }

  function undo() {
    const [previous, ...rest] = past;
    if (!previous || !site) {
      return;
    }

    setFuture((items) => [site, ...items]);
    setPast(rest);
    setSite(previous);
    setSelectedId(null);
  }

  function redo() {
    const [next, ...rest] = future;
    if (!next || !site) {
      return;
    }

    setPast((items) => [site, ...items]);
    setFuture(rest);
    setSite(next);
    setSelectedId(null);
  }

  function applyMediaUrl(imageUrl: string) {
    if (selectedElement?.type === "image" || selectedElement?.type === "scratch") {
      updateElement(selectedElement.id, { src: imageUrl });
      setStatus("Media applied to selected image.");
      return;
    }

    if (selectedElement?.type === "sticker") {
      updateElement(selectedElement.id, {
        src: imageUrl,
        fit: "contain",
        imageScale: 1,
        objectPositionX: 50,
        objectPositionY: 50,
      });
      setStatus("Custom sticker applied.");
      return;
    }

    if (selectedElement?.type === "gallery") {
      updateElement(selectedElement.id, {
        items: [...(selectedElement.items ?? []), imageUrl],
      });
      setStatus("Media added to gallery.");
      return;
    }

    updatePage({ backgroundImage: imageUrl });
    setStatus("Media applied as page background.");
  }

  async function uploadForSelection(file: File | null) {
    if (!file || !site) {
      return;
    }

    setBusy(true);
    try {
      const imageUrl = await uploadImage(file, site.id);
      applyMediaUrl(imageUrl);
      refreshMedia(site.id);
    } catch (error) {
      setStatus(error instanceof Error ? error.message : "Could not upload image.");
    } finally {
      setBusy(false);
    }
  }

  async function handleSave() {
    if (!site) {
      return;
    }

    setBusy(true);
    setStatus("");
    try {
      const saved = await saveWebsite(site);
      setSite(saved);
      setPast([]);
      setFuture([]);
      setLastSavedAt(saved.updatedAt);
      setStatus("Saved locally and to Supabase when configured.");
    } catch (error) {
      setStatus(error instanceof Error ? error.message : "Save failed.");
    } finally {
      setBusy(false);
    }
  }

  async function handlePublish() {
    if (!site) {
      return;
    }

    setBusy(true);
    setStatus("");
    try {
      const published = await publishWebsite(site);
      setSite(published);
      setLastSavedAt(published.updatedAt);
      setStatus(`Published at /site/${published.slug}`);
    } catch (error) {
      setStatus(error instanceof Error ? error.message : "Publish failed.");
    } finally {
      setBusy(false);
    }
  }

  async function copyShareLink() {
    if (!shareUrl) {
      return;
    }

    try {
      await navigator.clipboard.writeText(shareUrl);
      setShareCopied(true);
      setStatus(site?.isPublished ? "Share link copied." : "Preview link copied. Publish when you are ready to make it live.");
      window.setTimeout(() => setShareCopied(false), 1600);
    } catch {
      setStatus(`Share link: ${shareUrl}`);
    }
  }

  if (!site || !canvas || !activePage) {
    return (
      <main className="grid min-h-screen place-items-center bg-[#111] text-[#f5f2ec]">
        Loading creative editor...
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-[#111111] text-[#f5f2ec] lg:grid lg:h-screen lg:grid-rows-[64px_1fr] lg:overflow-hidden">
      <header className="flex min-h-16 flex-wrap items-center justify-between gap-3 border-b border-white/10 bg-[#171717] px-3 py-2 lg:flex-nowrap lg:py-0">
        <div className="flex min-w-0 items-center gap-3">
          <Link className="grid size-9 place-items-center rounded-sm bg-[#f5f2ec] text-[#141414]" href="/">
            <Sparkles size={16} />
          </Link>
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <input
                className="w-[180px] bg-transparent text-sm font-semibold outline-none sm:w-[220px]"
                onChange={(event) => commit((current) => ({ ...current, title: event.target.value }))}
                value={site.title}
              />
              <span className={`inline-flex items-center gap-1 rounded-sm border px-2 py-1 text-[11px] ${hasUnsavedChanges ? "border-[#bd8b45]/30 text-[#d7ad76]" : "border-white/10 text-white/48"}`}>
                {hasUnsavedChanges ? <span className="size-1.5 rounded-full bg-[#d7ad76]" /> : <CheckCircle2 size={12} />}
                {saveLabel}
              </span>
            </div>
            <div className="mt-1 flex min-w-0 items-center gap-2 font-mono text-[11px] text-white/45">
              <span className="shrink-0">/site/</span>
              <input
                aria-label="Published site slug"
                className="w-[130px] rounded-sm bg-white/[0.04] px-1 py-0.5 outline-none focus:bg-white/[0.08] sm:w-[170px]"
                onChange={(event) => updateSlug(event.target.value)}
                value={site.slug}
              />
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <IconButton disabled={!past.length} label="Undo" onClick={undo}>
            <Undo2 size={16} />
          </IconButton>
          <IconButton disabled={!future.length} label="Redo" onClick={redo}>
            <Redo2 size={16} />
          </IconButton>
          <span className="mx-1 h-6 w-px bg-white/10" />
          <IconButton disabled={!selectedElement} label="Duplicate" onClick={duplicateSelected}>
            <Copy size={16} />
          </IconButton>
          <IconButton disabled={!selectedElement} label="Delete" onClick={deleteSelected}>
            <Trash2 size={16} />
          </IconButton>
          <button
            className="inline-flex h-9 items-center gap-2 rounded-sm border border-white/12 px-3 text-sm text-white/80"
            onClick={() => setPreviewOpen(true)}
            type="button"
          >
            <Eye size={15} />
            Preview
          </button>
          <button
            className="inline-flex h-9 items-center gap-2 rounded-sm border border-white/12 px-3 text-sm text-white/80"
            onClick={() => void copyShareLink()}
            type="button"
          >
            {shareCopied ? <CheckCircle2 size={15} /> : <Clipboard size={15} />}
            Share
          </button>
          <button
            className="inline-flex h-9 items-center gap-2 rounded-sm border border-white/12 px-3 text-sm text-white/80"
            disabled={busy}
            onClick={handleSave}
            type="button"
          >
            <Save size={15} />
            Save
          </button>
          <button
            className="inline-flex h-9 items-center gap-2 rounded-sm bg-[#f5f2ec] px-3 text-sm font-medium text-[#141414] disabled:opacity-50"
            disabled={busy}
            onClick={handlePublish}
            type="button"
          >
            <Send size={15} />
            Publish
          </button>
          {site.isPublished && (
            <Link
              className="grid size-9 place-items-center rounded-sm border border-white/12 text-white/80"
              href={publicPath}
            >
              <ArrowUpRight size={16} />
            </Link>
          )}
        </div>
      </header>

      <div className="sticky top-0 z-20 grid grid-cols-3 gap-1 border-b border-white/10 bg-[#171717] p-2 lg:hidden">
        {[
          { id: "blocks", label: "Blocks", icon: Sidebar },
          { id: "canvas", label: "Canvas", icon: Smartphone },
          { id: "settings", label: "Settings", icon: Settings2 },
        ].map((item) => {
          const Icon = item.icon;
          const active = mobilePanel === item.id;
          return (
            <button
              className={`inline-flex h-10 items-center justify-center gap-2 rounded-sm text-sm ${active ? "bg-[#f5f2ec] text-[#141414]" : "bg-white/[0.04] text-white/68"}`}
              key={item.id}
              onClick={() => setMobilePanel(item.id as MobilePanel)}
              type="button"
            >
              <Icon size={15} />
              {item.label}
            </button>
          );
        })}
      </div>

      <div className="grid min-h-0 grid-cols-1 lg:grid-cols-[280px_1fr_340px]">
        <aside className={`${mobilePanel === "blocks" ? "block" : "hidden"} min-h-0 overflow-y-auto border-b border-white/10 bg-[#171717] lg:block lg:border-b-0 lg:border-r`}>
          <PanelSection title="Add blocks">
            <div className="grid grid-cols-2 gap-2">
              {tools.map((tool) => {
                const Icon = tool.icon;
                return (
                  <button
                    className="flex h-20 flex-col items-center justify-center gap-2 rounded-sm border border-white/10 bg-white/[0.04] text-xs text-white/80 hover:bg-white/[0.08]"
                    key={tool.type}
                    onClick={() => addElement(tool.type)}
                    type="button"
                  >
                    <Icon size={18} />
                    {tool.label}
                  </button>
                );
              })}
            </div>
          </PanelSection>

          <PanelSection title="Media library">
            <div className="grid gap-3">
              <UploadButton label="Upload image" onUpload={uploadForSelection} />
              <div className="grid grid-cols-3 gap-2">
                {mediaAssets.slice(0, 12).map((asset) => (
                  <button
                    className="group aspect-square overflow-hidden rounded-sm border border-white/10 bg-white/[0.04]"
                    key={asset.url}
                    onClick={() => applyMediaUrl(asset.url)}
                    title={asset.name}
                    type="button"
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      alt=""
                      className="h-full w-full object-cover opacity-90 transition group-hover:scale-105 group-hover:opacity-100"
                      src={asset.url}
                    />
                  </button>
                ))}
              </div>
              {!mediaAssets.length && (
                <p className="rounded-sm border border-white/10 bg-white/[0.04] p-3 text-xs leading-5 text-white/52">
                  Upload images or transparent PNG stickers once, then reuse them across pages, galleries, scratch cards, stickers, and backgrounds.
                </p>
              )}
            </div>
          </PanelSection>

          <PanelSection
            action={
              <button className="grid size-7 place-items-center rounded-sm bg-white/8" onClick={addPage} type="button">
                <Plus size={14} />
              </button>
            }
            title="Pages"
          >
            <div className="grid gap-2">
              {canvas.pages.map((page, index) => (
                <div
                  className={`grid grid-cols-[28px_1fr_auto] items-center rounded-sm border text-left text-sm transition ${
                    page.id === baseActivePage?.id
                      ? "border-[#f5f2ec]/40 bg-[#f5f2ec] text-[#141414]"
                      : draggingPageId === page.id
                        ? "border-[#bd8b45]/50 bg-[#bd8b45]/12 text-white"
                        : "border-white/10 bg-white/[0.04] text-white/75"
                  }`}
                  draggable
                  key={page.id}
                  onDragEnd={() => setDraggingPageId(null)}
                  onDragOver={(event) => event.preventDefault()}
                  onDragStart={(event) => {
                    setDraggingPageId(page.id);
                    event.dataTransfer.effectAllowed = "move";
                    event.dataTransfer.setData("text/plain", page.id);
                  }}
                  onDrop={(event) => {
                    event.preventDefault();
                    const sourcePageId = event.dataTransfer.getData("text/plain") || draggingPageId;
                    if (sourcePageId) {
                      reorderPage(sourcePageId, page.id);
                    }
                  }}
                >
                  <span className="grid h-full cursor-grab place-items-center border-r border-current/10 px-2 active:cursor-grabbing">
                    <GripVertical size={14} />
                  </span>
                  <button
                    className="min-w-0 px-3 py-2 text-left"
                    onClick={() => setActivePage(page.id)}
                    type="button"
                  >
                    <span className="block truncate">{page.name}</span>
                  </button>
                  <span className="px-3 font-mono text-xs opacity-60">{index + 1}</span>
                </div>
              ))}
            </div>
          </PanelSection>

          <PanelSection title="Layers">
            <div className="grid gap-2">
              {[...activePage.elements]
                .sort((a, b) => b.z - a.z)
                .map((element) => (
                  <button
                    className={`flex items-center justify-between rounded-sm border px-3 py-2 text-left text-xs ${
                      selectedId === element.id
                        ? "border-[#f5f2ec]/40 bg-[#f5f2ec] text-[#141414]"
                        : "border-white/10 bg-white/[0.04] text-white/75"
                    }`}
                    key={element.id}
                    onClick={() => setSelectedId(element.id)}
                    type="button"
                  >
                    <span className="capitalize">{element.type}</span>
                    <span className="font-mono opacity-60">z{element.z}</span>
                  </button>
                ))}
            </div>
          </PanelSection>
        </aside>

        <section className={`${mobilePanel === "canvas" ? "block" : "hidden"} min-h-0 overflow-auto bg-[#222] lg:block`}>
          <div className="flex min-h-[calc(100vh-130px)] flex-col items-center gap-4 p-3 sm:p-6 lg:min-h-full lg:p-8">
            {status && (
              <div className="w-full max-w-[1180px] rounded-sm border border-white/10 bg-[#171717] px-3 py-2 text-sm text-white/70">
                {status}
              </div>
            )}
            <div className="flex w-full max-w-[1180px] flex-wrap items-center justify-between gap-3 text-xs text-white/45">
              <span className="inline-flex items-center gap-2">
                <Grid3X3 size={14} />
                Snap grid 5px
              </span>
              <div className="inline-flex rounded-sm border border-white/10 bg-[#171717] p-1">
                {DEVICE_ORDER.map((deviceOption) => {
                  const Icon = deviceIcons[deviceOption];
                  return (
                    <button
                      className={`inline-flex h-8 items-center gap-2 rounded-sm px-3 text-xs capitalize transition ${
                        device === deviceOption
                          ? "bg-[#f5f2ec] text-[#141414]"
                          : "text-white/62 hover:bg-white/[0.06]"
                      }`}
                      key={deviceOption}
                      onClick={() => {
                        setDevice(deviceOption);
                        setSelectedId(null);
                      }}
                      type="button"
                    >
                      <Icon size={14} />
                      {DEVICE_PRESETS[deviceOption].label}
                    </button>
                  );
                })}
              </div>
              <span className="font-mono">
                {activePage.width} x {activePage.height}
              </span>
              {selectedElement && (
                <button
                  className="inline-flex h-8 items-center gap-2 rounded-sm border border-white/10 bg-[#171717] px-3 text-xs text-white/70 lg:hidden"
                  onClick={() => setMobilePanel("settings")}
                  type="button"
                >
                  <Settings2 size={14} />
                  Edit {selectedElement.type}
                </button>
              )}
            </div>
            <CanvasRenderer
              canvas={canvas}
              device={device}
              editable
              fitToViewport
              onElementChange={(elementId, patch) => updateElement(elementId, patch)}
              onNavigatePage={setActivePage}
              onSelect={setSelectedId}
              page={baseActivePage ?? activePage}
              selectedId={selectedId}
              showChrome
              site={site}
            />
          </div>
        </section>

        <aside className={`${mobilePanel === "settings" ? "block" : "hidden"} min-h-0 overflow-y-auto border-t border-white/10 bg-[#171717] lg:block lg:border-l lg:border-t-0`}>
          <PropertiesPanel
            activePage={activePage}
            canvas={canvas}
            element={selectedElement}
            onLayer={changeLayer}
            onSettings={updateCanvasSettings}
            onUpdateElement={updateElement}
            onUpdatePage={updatePage}
            uploadForSelection={uploadForSelection}
          />
        </aside>
      </div>
      {previewOpen && (
        <PreviewModal
          busy={busy}
          onClose={() => setPreviewOpen(false)}
          onCopy={() => void copyShareLink()}
          onPublish={() => void handlePublish()}
          shareUrl={shareUrl}
          site={site}
        />
      )}
    </main>
  );
}

function PanelSection({
  action,
  children,
  title,
}: {
  action?: React.ReactNode;
  children: React.ReactNode;
  title: string;
}) {
  return (
    <section className="border-b border-white/10 p-4">
      <div className="mb-3 flex items-center justify-between">
        <h2 className="text-xs font-semibold uppercase tracking-[0.18em] text-white/45">{title}</h2>
        {action}
      </div>
      {children}
    </section>
  );
}

function IconButton({
  children,
  disabled,
  label,
  onClick,
}: {
  children: React.ReactNode;
  disabled?: boolean;
  label: string;
  onClick: () => void;
}) {
  return (
    <button
      aria-label={label}
      className="grid size-9 place-items-center rounded-sm border border-white/12 text-white/75 disabled:cursor-not-allowed disabled:opacity-35"
      disabled={disabled}
      onClick={onClick}
      title={label}
      type="button"
    >
      {children}
    </button>
  );
}

function PreviewModal({
  busy,
  onClose,
  onCopy,
  onPublish,
  shareUrl,
  site,
}: {
  busy: boolean;
  onClose: () => void;
  onCopy: () => void;
  onPublish: () => void;
  shareUrl: string;
  site: WebsiteContent;
}) {
  return (
    <div className="fixed inset-0 z-[2000] grid bg-black/70 p-3 backdrop-blur-sm sm:p-6">
      <div className="mx-auto grid h-full w-full max-w-6xl min-h-0 grid-rows-[auto_1fr] overflow-hidden rounded-md border border-white/10 bg-[#151515] shadow-[0_30px_120px_rgba(0,0,0,0.48)]">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 px-4 py-3">
          <div className="min-w-0">
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-white/40">Preview before publish</p>
            <p className="mt-1 truncate font-mono text-xs text-white/58">{shareUrl}</p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              className="inline-flex h-9 items-center gap-2 rounded-sm border border-white/12 px-3 text-sm text-white/80"
              onClick={onCopy}
              type="button"
            >
              <Clipboard size={15} />
              Copy link
            </button>
            <button
              className="inline-flex h-9 items-center gap-2 rounded-sm bg-[#f5f2ec] px-3 text-sm font-medium text-[#141414] disabled:opacity-50"
              disabled={busy}
              onClick={onPublish}
              type="button"
            >
              <Send size={15} />
              Publish
            </button>
            <button
              className="grid size-9 place-items-center rounded-sm border border-white/12 text-white/80"
              aria-label="Close preview"
              onClick={onClose}
              type="button"
            >
              <X size={16} />
            </button>
          </div>
        </div>
        <div className="min-h-0 overflow-auto bg-[#f5f2ec] p-3">
          <CanvasRenderer site={site} />
        </div>
      </div>
    </div>
  );
}

function PropertiesPanel({
  activePage,
  canvas,
  element,
  onLayer,
  onSettings,
  onUpdateElement,
  onUpdatePage,
  uploadForSelection,
}: {
  activePage: CanvasPage;
  canvas: CanvasSite;
  element: CanvasElement | null;
  onLayer: (direction: "up" | "down" | "front" | "back") => void;
  onSettings: (patch: Partial<CanvasSite["settings"]>) => void;
  onUpdateElement: (elementId: string, patch: Partial<CanvasElement>) => void;
  onUpdatePage: (patch: Partial<CanvasPage>) => void;
  uploadForSelection: (file: File | null) => void;
}) {
  if (!element) {
    return (
      <div>
        <PanelSection title="Page">
          <div className="grid gap-3">
            <TextInput label="Page name" onChange={(value) => onUpdatePage({ name: value })} value={activePage.name} />
            <TextInput label="Background" onChange={(value) => onUpdatePage({ background: value })} value={activePage.background} />
            <SelectInput
              label="Texture"
              onChange={(value) => onUpdatePage({ texture: value as CanvasPage["texture"] })}
              options={["paper", "silk", "grain", "none"]}
              value={activePage.texture ?? "paper"}
            />
            <TextInput
              label="Background image URL"
              onChange={(value) => onUpdatePage({ backgroundImage: value || undefined })}
              value={activePage.backgroundImage ?? ""}
            />
            <UploadButton label="Set background image" onUpload={uploadForSelection} />
            {activePage.backgroundImage && (
              <button
                className="h-9 rounded-sm border border-white/10 bg-white/[0.06] px-3 text-xs text-white/70"
                onClick={() => onUpdatePage({ backgroundImage: undefined })}
                type="button"
              >
                Remove background image
              </button>
            )}
            <SelectInput
              label="Background fit"
              onChange={(value) => onUpdatePage({ backgroundFit: value as CanvasPage["backgroundFit"] })}
              options={["cover", "contain"]}
              value={activePage.backgroundFit ?? "cover"}
            />
            <RangeInput
              label="Background X"
              max={100}
              min={0}
              onChange={(value) => onUpdatePage({ backgroundPositionX: value })}
              value={activePage.backgroundPositionX ?? 50}
            />
            <RangeInput
              label="Background Y"
              max={100}
              min={0}
              onChange={(value) => onUpdatePage({ backgroundPositionY: value })}
              value={activePage.backgroundPositionY ?? 50}
            />
            <RangeInput
              label="Background zoom"
              max={2}
              min={1}
              onChange={(value) => onUpdatePage({ backgroundScale: value })}
              step={0.05}
              value={activePage.backgroundScale ?? 1}
            />
          </div>
        </PanelSection>
        <PanelSection title="Gift settings">
          <div className="grid gap-3">
            <ToggleInput
              checked={canvas.settings.passwordEnabled}
              label="Password gate"
              onChange={(value) => onSettings({ passwordEnabled: value })}
            />
            <TextInput label="Code" onChange={(value) => onSettings({ password: value })} value={canvas.settings.password} />
            <TextInput label="Lock title" onChange={(value) => onSettings({ lockTitle: value })} value={canvas.settings.lockTitle} />
            <ToggleInput
              checked={canvas.settings.musicEnabled}
              label="Music toggle"
              onChange={(value) => onSettings({ musicEnabled: value })}
            />
            <TextInput
              label="Music URL"
              onChange={(value) => onSettings({ musicUrl: value })}
              value={canvas.settings.musicUrl ?? ""}
            />
            <ToggleInput
              checked={canvas.settings.confettiOnUnlock}
              label="Confetti on unlock"
              onChange={(value) => onSettings({ confettiOnUnlock: value })}
            />
          </div>
        </PanelSection>
      </div>
    );
  }

  const pageOptions = canvas.pages.map((page) => ({ label: page.name, value: page.id }));
  const currentRatio = getAspectRatioValue(element.aspectRatio);
  const updateWidth = (value: number) => {
    onUpdateElement(element.id, {
      width: value,
      height: currentRatio ? Math.round(value / currentRatio) : element.height,
    });
  };
  const updateHeight = (value: number) => {
    onUpdateElement(element.id, {
      height: value,
      width: currentRatio ? Math.round(value * currentRatio) : element.width,
    });
  };
  const nudge = (x: number, y: number) => {
    onUpdateElement(element.id, {
      x: Math.max(-80, Math.min(activePage.width - 24, element.x + x)),
      y: Math.max(-80, Math.min(activePage.height - 24, element.y + y)),
    });
  };
  const center = (axis: "x" | "y") => {
    onUpdateElement(element.id, {
      x: axis === "x" ? Math.round((activePage.width - element.width) / 2) : element.x,
      y: axis === "y" ? Math.round((activePage.height - element.height) / 2) : element.y,
    });
  };
  const applyAspect = (aspectRatio: CanvasElement["aspectRatio"]) => {
    const ratio = getAspectRatioValue(aspectRatio);
    onUpdateElement(element.id, {
      aspectRatio,
      height: ratio ? Math.round(element.width / ratio) : element.height,
    });
  };
  const fitToWidth = () => {
    const width = Math.max(120, activePage.width - 48);
    onUpdateElement(element.id, {
      x: 24,
      width,
      height: currentRatio ? Math.round(width / currentRatio) : element.height,
    });
  };

  return (
    <div>
      <PanelSection title={`${element.type} properties`}>
        <div className="grid gap-3">
          <div className="grid grid-cols-2 gap-2">
            <NumberInput label="X" onChange={(value) => onUpdateElement(element.id, { x: value })} value={element.x} />
            <NumberInput label="Y" onChange={(value) => onUpdateElement(element.id, { y: value })} value={element.y} />
            <NumberInput label="W" onChange={updateWidth} value={element.width} />
            <NumberInput label="H" onChange={updateHeight} value={element.height} />
          </div>
          <NumberInput label="Rotate" onChange={(value) => onUpdateElement(element.id, { rotate: value })} value={element.rotate} />
          <div className="grid grid-cols-3 gap-2">
            <IconButton label="Nudge left" onClick={() => nudge(-5, 0)}>
              <ArrowDown className="rotate-90" size={15} />
            </IconButton>
            <IconButton label="Nudge up" onClick={() => nudge(0, -5)}>
              <ArrowUp size={15} />
            </IconButton>
            <IconButton label="Nudge right" onClick={() => nudge(5, 0)}>
              <ArrowUp className="rotate-90" size={15} />
            </IconButton>
            <IconButton label="Center horizontal" onClick={() => center("x")}>
              <AlignCenterHorizontal size={15} />
            </IconButton>
            <IconButton label="Nudge down" onClick={() => nudge(0, 5)}>
              <ArrowDown size={15} />
            </IconButton>
            <IconButton label="Center vertical" onClick={() => center("y")}>
              <AlignCenterVertical size={15} />
            </IconButton>
          </div>
          <div className="grid grid-cols-[1fr_auto] gap-2">
            <SelectInput
              label="Aspect"
              onChange={(value) => applyAspect(value as CanvasElement["aspectRatio"])}
              options={ASPECT_RATIO_OPTIONS}
              value={element.aspectRatio ?? "free"}
            />
            <button
              className="mt-5 h-9 rounded-sm border border-white/10 bg-white/[0.06] px-3 text-xs text-white/70"
              onClick={fitToWidth}
              type="button"
            >
              Full width
            </button>
          </div>
          <div className="grid grid-cols-4 gap-2">
            <IconButton label="Send back" onClick={() => onLayer("back")}>
              <Download size={15} />
            </IconButton>
            <IconButton label="Backward" onClick={() => onLayer("down")}>
              <ArrowDown size={15} />
            </IconButton>
            <IconButton label="Forward" onClick={() => onLayer("up")}>
              <ArrowUp size={15} />
            </IconButton>
            <IconButton label="Bring front" onClick={() => onLayer("front")}>
              <Layers size={15} />
            </IconButton>
          </div>
        </div>
      </PanelSection>

      <PanelSection title="Content">
        <div className="grid gap-3">
          {["text", "button", "password", "prompt", "scratch", "envelope", "countdown", "audio", "reaction", "youtube"].includes(element.type) && (
            <TextareaInput label="Text" onChange={(value) => onUpdateElement(element.id, { text: value })} value={element.text ?? ""} />
          )}
          {["text", "prompt"].includes(element.type) && (
            <TextareaInput label="Subtext" onChange={(value) => onUpdateElement(element.id, { subtext: value })} value={element.subtext ?? ""} />
          )}
          {["scratch", "envelope"].includes(element.type) && (
            <TextareaInput label="Reveal text" onChange={(value) => onUpdateElement(element.id, { revealText: value })} value={element.revealText ?? ""} />
          )}
          {["button"].includes(element.type) && (
            <TextInput label="Link" onChange={(value) => onUpdateElement(element.id, { href: value })} value={element.href ?? ""} />
          )}
          {element.type === "button" && (
            <SelectInput
              label="Icon"
              onChange={(value) => onUpdateElement(element.id, { icon: value || undefined })}
              options={["", "arrow", "heart"]}
              value={element.icon ?? ""}
            />
          )}
          {["image", "scratch", "youtube", "sticker"].includes(element.type) && (
            <TextInput
              label={element.type === "sticker" ? "Custom sticker URL" : "Source URL"}
              onChange={(value) => onUpdateElement(element.id, { src: value })}
              value={element.src ?? ""}
            />
          )}
          {["image", "scratch", "gallery", "sticker"].includes(element.type) && (
            <SelectInput
              label="Image fit"
              onChange={(value) => onUpdateElement(element.id, { fit: value as CanvasElement["fit"] })}
              options={["cover", "contain"]}
              value={element.fit ?? (element.type === "sticker" ? "contain" : "cover")}
            />
          )}
          {["image", "scratch", "gallery", "sticker"].includes(element.type) && (
            <div className="grid gap-3 rounded-sm border border-white/10 bg-white/[0.035] p-3">
              <div className="grid grid-cols-3 gap-2">
                {[
                  { label: "Top", x: 50, y: 0 },
                  { label: "Center", x: 50, y: 50 },
                  { label: "Bottom", x: 50, y: 100 },
                ].map((preset) => (
                  <button
                    className="h-8 rounded-sm border border-white/10 bg-white/[0.05] text-xs text-white/68"
                    key={preset.label}
                    onClick={() =>
                      onUpdateElement(element.id, {
                        objectPositionX: preset.x,
                        objectPositionY: preset.y,
                      })
                    }
                    type="button"
                  >
                    {preset.label}
                  </button>
                ))}
              </div>
              <RangeInput
                label="Crop X"
                max={100}
                min={0}
                onChange={(value) => onUpdateElement(element.id, { objectPositionX: value })}
                value={element.objectPositionX ?? 50}
              />
              <RangeInput
                label="Crop Y"
                max={100}
                min={0}
                onChange={(value) => onUpdateElement(element.id, { objectPositionY: value })}
                value={element.objectPositionY ?? 50}
              />
              <RangeInput
                label="Zoom"
                max={2.5}
                min={1}
                onChange={(value) => onUpdateElement(element.id, { imageScale: value })}
                step={0.05}
                value={element.imageScale ?? 1}
              />
            </div>
          )}
          {element.type === "youtube" && (
            <>
              <ToggleInput
                checked={Boolean(element.autoplay)}
                label="Autoplay"
                onChange={(value) => onUpdateElement(element.id, { autoplay: value, muted: value ? true : element.muted })}
              />
              <ToggleInput
                checked={element.muted ?? true}
                label="Muted"
                onChange={(value) => onUpdateElement(element.id, { muted: value })}
              />
              <ToggleInput
                checked={element.controls ?? true}
                label="Player controls"
                onChange={(value) => onUpdateElement(element.id, { controls: value })}
              />
              <NumberInput
                label="Start at seconds"
                min={0}
                onChange={(value) => onUpdateElement(element.id, { startTime: value })}
                value={element.startTime ?? 0}
              />
              <button
                className="h-9 rounded-sm border border-white/10 bg-white/[0.06] px-3 text-xs text-white/70"
                onClick={() =>
                  onUpdateElement(element.id, {
                    aspectRatio: "16:9",
                    height: Math.round(element.width / (16 / 9)),
                  })
                }
                type="button"
              >
                Fit video ratio
              </button>
            </>
          )}
          {["image", "scratch", "gallery"].includes(element.type) && <UploadButton label="Upload / add image" onUpload={uploadForSelection} />}
          {element.type === "sticker" && <UploadButton label="Upload custom sticker" onUpload={uploadForSelection} />}
          {["image", "scratch", "sticker"].includes(element.type) && element.src && (
            <button
              className="h-9 rounded-sm border border-white/10 bg-white/[0.06] px-3 text-xs text-white/70"
              onClick={() => onUpdateElement(element.id, { src: "" })}
              type="button"
            >
              {element.type === "sticker" ? "Remove custom sticker" : "Remove image"}
            </button>
          )}
          {element.type === "gallery" && Boolean(element.items?.length) && (
            <button
              className="h-9 rounded-sm border border-white/10 bg-white/[0.06] px-3 text-xs text-white/70"
              onClick={() => onUpdateElement(element.id, { items: [] })}
              type="button"
            >
              Clear gallery
            </button>
          )}
          {element.type === "gallery" && (
            <TextareaInput
              label="Gallery image URLs"
              onChange={(value) =>
                onUpdateElement(element.id, {
                  items: value
                    .split("\n")
                    .map((item) => item.trim())
                    .filter(Boolean),
                })
              }
              value={(element.items ?? []).join("\n")}
            />
          )}
          {element.type === "password" && (
            <>
              <TextInput label="Password" onChange={(value) => onUpdateElement(element.id, { password: value })} value={element.password ?? "143"} />
              <PageSelectInput
                label="Unlock page"
                onChange={(value) => onUpdateElement(element.id, { acceptedPageId: value || undefined })}
                options={pageOptions}
                value={element.acceptedPageId ?? ""}
              />
            </>
          )}
          {element.type === "prompt" && (
            <div className="grid grid-cols-2 gap-2">
              <PageSelectInput
                label="Yes page"
                onChange={(value) => onUpdateElement(element.id, { acceptedPageId: value || undefined })}
                options={pageOptions}
                value={element.acceptedPageId ?? ""}
              />
              <PageSelectInput
                label="No page"
                onChange={(value) => onUpdateElement(element.id, { declinedPageId: value || undefined })}
                options={pageOptions}
                value={element.declinedPageId ?? ""}
              />
            </div>
          )}
          {element.type === "countdown" && (
            <TextInput label="Date ISO" onChange={(value) => onUpdateElement(element.id, { date: value })} value={element.date ?? ""} />
          )}
          {element.type === "audio" && (
            <TextInput label="Audio URL" onChange={(value) => onUpdateElement(element.id, { audioUrl: value })} value={element.audioUrl ?? ""} />
          )}
          {element.type === "shape" && (
            <SelectInput label="Shape" onChange={(value) => onUpdateElement(element.id, { shape: value as CanvasElement["shape"] })} options={SHAPE_OPTIONS} value={element.shape ?? "rect"} />
          )}
          {element.type === "sticker" && (
            <>
              <SelectInput label="Sticker" onChange={(value) => onUpdateElement(element.id, { sticker: value as CanvasElement["sticker"] })} options={STICKER_OPTIONS} value={element.sticker ?? "flower"} />
              <SelectInput
                label="Animation"
                onChange={(value) => onUpdateElement(element.id, { effect: value as CanvasElement["effect"] })}
                options={["none", "float", "pulse", "drift"]}
                value={element.effect ?? "none"}
              />
            </>
          )}
        </div>
      </PanelSection>

      <PanelSection title="Style">
        <div className="grid gap-3">
          {["text", "button", "password", "prompt", "scratch", "envelope", "countdown", "audio", "reaction"].includes(element.type) && (
            <>
              <SelectInput label="Font" onChange={(value) => onUpdateElement(element.id, { fontFamily: value })} options={FONT_OPTIONS} value={element.fontFamily ?? "Geist"} />
              <NumberInput label="Font size" onChange={(value) => onUpdateElement(element.id, { fontSize: value })} value={element.fontSize ?? 16} />
              <NumberInput label="Font weight" max={900} min={100} onChange={(value) => onUpdateElement(element.id, { fontWeight: value })} step={50} value={element.fontWeight ?? 500} />
              <NumberInput label="Line height" onChange={(value) => onUpdateElement(element.id, { lineHeight: value })} step={0.05} value={element.lineHeight ?? 1.1} />
              <NumberInput label="Letter spacing" onChange={(value) => onUpdateElement(element.id, { letterSpacing: value })} step={0.1} value={element.letterSpacing ?? 0} />
              <SelectInput label="Align" onChange={(value) => onUpdateElement(element.id, { align: value as CanvasElement["align"] })} options={["left", "center", "right"]} value={element.align ?? "center"} />
            </>
          )}
          <ColorInput label="Text / sticker" onChange={(value) => onUpdateElement(element.id, { color: value })} value={element.color ?? "#201414"} />
          <TextInput label="Background" onChange={(value) => onUpdateElement(element.id, { background: value })} value={element.background ?? "transparent"} />
          <ColorInput label="Border" onChange={(value) => onUpdateElement(element.id, { borderColor: value })} value={element.borderColor ?? "#000000"} />
          <NumberInput label="Radius" onChange={(value) => onUpdateElement(element.id, { radius: value })} value={element.radius ?? 0} />
          <SelectInput
            label="Shadow"
            onChange={(value) => onUpdateElement(element.id, { shadow: value as CanvasElement["shadow"] })}
            options={["none", "soft", "lifted", "strong"]}
            value={element.shadow ?? "none"}
          />
          <NumberInput label="Opacity" max={1} min={0.1} onChange={(value) => onUpdateElement(element.id, { opacity: value })} step={0.05} value={element.opacity ?? 1} />
        </div>
      </PanelSection>
    </div>
  );
}

function TextInput({ label, onChange, value }: { label: string; onChange: (value: string) => void; value: string }) {
  return (
    <label className="grid gap-1 text-xs text-white/55">
      {label}
      <input className="h-9 rounded-sm border border-white/10 bg-white/[0.06] px-2 text-sm text-white outline-none" onChange={(event) => onChange(event.target.value)} value={value} />
    </label>
  );
}

function TextareaInput({ label, onChange, value }: { label: string; onChange: (value: string) => void; value: string }) {
  return (
    <label className="grid gap-1 text-xs text-white/55">
      {label}
      <textarea className="min-h-20 resize-y rounded-sm border border-white/10 bg-white/[0.06] p-2 text-sm leading-5 text-white outline-none" onChange={(event) => onChange(event.target.value)} value={value} />
    </label>
  );
}

function NumberInput({
  label,
  max,
  min,
  onChange,
  step = 1,
  value,
}: {
  label: string;
  max?: number;
  min?: number;
  onChange: (value: number) => void;
  step?: number;
  value: number;
}) {
  return (
    <label className="grid gap-1 text-xs text-white/55">
      {label}
      <input className="h-9 rounded-sm border border-white/10 bg-white/[0.06] px-2 text-sm text-white outline-none" max={max} min={min} onChange={(event) => onChange(Number(event.target.value))} step={step} type="number" value={value} />
    </label>
  );
}

function RangeInput({
  label,
  max,
  min,
  onChange,
  step = 1,
  value,
}: {
  label: string;
  max: number;
  min: number;
  onChange: (value: number) => void;
  step?: number;
  value: number;
}) {
  return (
    <label className="grid gap-1 text-xs text-white/55">
      <span className="flex items-center justify-between">
        {label}
        <span className="font-mono text-white/40">{Number.isInteger(value) ? value : value.toFixed(2)}</span>
      </span>
      <input
        className="h-9 accent-[#f5f2ec]"
        max={max}
        min={min}
        onChange={(event) => onChange(Number(event.target.value))}
        onInput={(event) => onChange(Number(event.currentTarget.value))}
        step={step}
        type="range"
        value={value}
      />
    </label>
  );
}

function SelectInput({
  label,
  onChange,
  options,
  value,
}: {
  label: string;
  onChange: (value: string) => void;
  options: readonly string[];
  value: string;
}) {
  return (
    <label className="grid gap-1 text-xs text-white/55">
      {label}
      <select className="h-9 rounded-sm border border-white/10 bg-[#242424] px-2 text-sm text-white outline-none" onChange={(event) => onChange(event.target.value)} value={value}>
        {options.map((option) => (
          <option key={option} value={option}>
            {option}
          </option>
        ))}
      </select>
    </label>
  );
}

function PageSelectInput({
  label,
  onChange,
  options,
  value,
}: {
  label: string;
  onChange: (value: string) => void;
  options: { label: string; value: string }[];
  value: string;
}) {
  return (
    <label className="grid gap-1 text-xs text-white/55">
      {label}
      <select
        className="h-9 rounded-sm border border-white/10 bg-[#242424] px-2 text-sm text-white outline-none"
        onChange={(event) => onChange(event.target.value)}
        value={value}
      >
        <option value="">None</option>
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </label>
  );
}

function ColorInput({ label, onChange, value }: { label: string; onChange: (value: string) => void; value: string }) {
  return (
    <label className="grid gap-1 text-xs text-white/55">
      {label}
      <div className="grid grid-cols-[42px_1fr] gap-2">
        <input className="h-9 w-full rounded-sm border border-white/10 bg-transparent" onChange={(event) => onChange(event.target.value)} type="color" value={value.startsWith("#") ? value : "#ffffff"} />
        <input className="h-9 rounded-sm border border-white/10 bg-white/[0.06] px-2 text-sm text-white outline-none" onChange={(event) => onChange(event.target.value)} value={value} />
      </div>
    </label>
  );
}

function ToggleInput({ checked, label, onChange }: { checked: boolean; label: string; onChange: (value: boolean) => void }) {
  return (
    <label className="flex items-center justify-between gap-3 text-sm text-white/70">
      {label}
      <input checked={checked} onChange={(event) => onChange(event.target.checked)} type="checkbox" />
    </label>
  );
}

function UploadButton({ label, onUpload }: { label: string; onUpload: (file: File | null) => void }) {
  return (
    <label className="flex h-10 cursor-pointer items-center justify-center gap-2 rounded-sm border border-white/10 bg-white/[0.06] text-sm text-white/75">
      <ImageIcon size={15} />
      {label}
      <input
        accept="image/*"
        className="hidden"
        onChange={(event) => {
          onUpload(event.target.files?.[0] ?? null);
          event.currentTarget.value = "";
        }}
        type="file"
      />
    </label>
  );
}
