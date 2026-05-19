"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import {
  ArrowDown,
  ArrowUp,
  ArrowUpRight,
  CalendarDays,
  Copy,
  Download,
  GalleryHorizontal,
  Grid3X3,
  Heart,
  Image as ImageIcon,
  Layers,
  LetterText,
  LockKeyhole,
  MessageCircleHeart,
  MousePointer2,
  Music2,
  Paintbrush,
  Plus,
  Redo2,
  Save,
  Send,
  Sparkles,
  Square,
  Trash2,
  Type,
  Undo2,
  Video,
} from "lucide-react";
import { CanvasRenderer } from "@/components/canvas-renderer";
import {
  CANVAS_PRESETS,
  FONT_OPTIONS,
  SHAPE_OPTIONS,
  STICKER_OPTIONS,
  createCanvasSite,
  createElement,
  getActiveCanvasPage,
  withActiveCanvasPage,
} from "@/lib/canvas";
import { createWebsiteFromTemplate, getTemplate } from "@/lib/templates";
import {
  findWebsite,
  publishWebsite,
  saveWebsite,
  setStoredPlan,
  uploadImage,
} from "@/lib/website-store";
import type {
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

  useEffect(() => {
    const siteId = params.get("id");
    const templateId = (params.get("template") as TemplateId | null) ?? "blank";
    setStoredPlan("paid");

    if (siteId) {
      findWebsite(siteId).then((existing) => {
        window.requestAnimationFrame(() => {
          if (existing) {
            setSite(ensureCanvas(existing));
          } else {
            setStatus("Site was not found. A new full-access draft was created.");
            setSite(createWebsiteFromTemplate("blank", "paid"));
          }
        });
      });
      return;
    }

    const frame = window.requestAnimationFrame(() => {
      setSite(createWebsiteFromTemplate(getTemplate(templateId).id, "paid"));
    });
    return () => window.cancelAnimationFrame(frame);
  }, [params]);

  const canvas = site?.canvas;
  const activePage = canvas ? getActiveCanvasPage(canvas) : null;
  const selectedElement = useMemo(() => {
    if (!activePage || !selectedId) {
      return null;
    }

    return activePage.elements.find((element) => element.id === selectedId) ?? null;
  }, [activePage, selectedId]);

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
    updateCanvas((currentCanvas) => withActiveCanvasPage(currentCanvas, (page) => ({ ...page, ...patch })), record);
  }

  function updateElement(elementId: string, patch: Partial<CanvasElement>, record = true) {
    updateCanvas(
      (currentCanvas) =>
        withActiveCanvasPage(currentCanvas, (page) => ({
          ...page,
          elements: page.elements.map((element) =>
            element.id === elementId ? { ...element, ...patch } : element,
          ),
        })),
      record,
    );
  }

  function addElement(type: CanvasElementType) {
    if (!activePage) {
      return;
    }

    const maxZ = Math.max(0, ...activePage.elements.map((element) => element.z));
    const next = createElement(type, maxZ + 1);
    updateCanvas((currentCanvas) =>
      withActiveCanvasPage(currentCanvas, (page) => ({
        ...page,
        elements: [...page.elements, next],
      })),
    );
    setSelectedId(next.id);
  }

  function deleteSelected() {
    if (!selectedId) {
      return;
    }

    updateCanvas((currentCanvas) =>
      withActiveCanvasPage(currentCanvas, (page) => ({
        ...page,
        elements: page.elements.filter((element) => element.id !== selectedId),
      })),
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
    updateCanvas((currentCanvas) =>
      withActiveCanvasPage(currentCanvas, (page) => ({
        ...page,
        elements: [...page.elements, copyElement],
      })),
    );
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

  function updateCanvasSettings(patch: Partial<CanvasSite["settings"]>) {
    updateCanvas((currentCanvas) => ({
      ...currentCanvas,
      settings: { ...currentCanvas.settings, ...patch },
    }));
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

  async function uploadForSelection(file: File | null) {
    if (!file || !site) {
      return;
    }

    setBusy(true);
    try {
      const imageUrl = await uploadImage(file, site.id);
      if (selectedElement?.type === "image" || selectedElement?.type === "scratch") {
        updateElement(selectedElement.id, { src: imageUrl });
      } else if (selectedElement?.type === "gallery") {
        updateElement(selectedElement.id, {
          items: [...(selectedElement.items ?? []), imageUrl],
        });
      } else {
        updatePage({ backgroundImage: imageUrl });
      }
      setStatus("Image added.");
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
      setStatus(`Published at /site/${published.slug}`);
    } catch (error) {
      setStatus(error instanceof Error ? error.message : "Publish failed.");
    } finally {
      setBusy(false);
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
    <main className="grid h-screen grid-rows-[56px_1fr] overflow-hidden bg-[#111111] text-[#f5f2ec]">
      <header className="flex items-center justify-between border-b border-white/10 bg-[#171717] px-3">
        <div className="flex min-w-0 items-center gap-3">
          <Link className="grid size-9 place-items-center rounded-sm bg-[#f5f2ec] text-[#141414]" href="/">
            <Sparkles size={16} />
          </Link>
          <div className="min-w-0">
            <input
              className="w-[220px] bg-transparent text-sm font-semibold outline-none"
              onChange={(event) => commit((current) => ({ ...current, title: event.target.value }))}
              value={site.title}
            />
            <div className="flex items-center gap-2 font-mono text-[11px] text-white/45">
              <span>/site/</span>
              <input
                className="w-[170px] bg-transparent outline-none"
                onChange={(event) => commit((current) => ({ ...current, slug: event.target.value }))}
                value={site.slug}
              />
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2">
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
              href={`/site/${site.slug}`}
            >
              <ArrowUpRight size={16} />
            </Link>
          )}
        </div>
      </header>

      <div className="grid min-h-0 grid-cols-[280px_1fr_340px]">
        <aside className="min-h-0 overflow-y-auto border-r border-white/10 bg-[#171717]">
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
                <button
                  className={`flex items-center justify-between rounded-sm border px-3 py-2 text-left text-sm ${
                    page.id === activePage.id
                      ? "border-[#f5f2ec]/40 bg-[#f5f2ec] text-[#141414]"
                      : "border-white/10 bg-white/[0.04] text-white/75"
                  }`}
                  key={page.id}
                  onClick={() => setActivePage(page.id)}
                  type="button"
                >
                  <span>{page.name}</span>
                  <span className="font-mono text-xs opacity-60">{index + 1}</span>
                </button>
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

        <section className="min-h-0 overflow-auto bg-[#222]">
          <div className="flex min-h-full flex-col items-center gap-4 p-8">
            {status && (
              <div className="w-full max-w-[760px] rounded-sm border border-white/10 bg-[#171717] px-3 py-2 text-sm text-white/70">
                {status}
              </div>
            )}
            <div className="flex w-full max-w-[760px] items-center justify-between text-xs text-white/45">
              <span className="inline-flex items-center gap-2">
                <Grid3X3 size={14} />
                Snap grid 5px
              </span>
              <span>Live result matches publish</span>
            </div>
            <CanvasRenderer
              canvas={canvas}
              editable
              onElementChange={(elementId, patch) => updateElement(elementId, patch)}
              onNavigatePage={setActivePage}
              onSelect={setSelectedId}
              page={activePage}
              selectedId={selectedId}
              showChrome
              site={site}
            />
          </div>
        </section>

        <aside className="min-h-0 overflow-y-auto border-l border-white/10 bg-[#171717]">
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
            <UploadButton label="Set background image" onUpload={uploadForSelection} />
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

  return (
    <div>
      <PanelSection title={`${element.type} properties`}>
        <div className="grid gap-3">
          <div className="grid grid-cols-2 gap-2">
            <NumberInput label="X" onChange={(value) => onUpdateElement(element.id, { x: value })} value={element.x} />
            <NumberInput label="Y" onChange={(value) => onUpdateElement(element.id, { y: value })} value={element.y} />
            <NumberInput label="W" onChange={(value) => onUpdateElement(element.id, { width: value })} value={element.width} />
            <NumberInput label="H" onChange={(value) => onUpdateElement(element.id, { height: value })} value={element.height} />
          </div>
          <NumberInput label="Rotate" onChange={(value) => onUpdateElement(element.id, { rotate: value })} value={element.rotate} />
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
          {["text", "button", "password", "prompt", "scratch", "envelope", "countdown", "audio", "reaction"].includes(element.type) && (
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
          {["image", "scratch", "youtube"].includes(element.type) && (
            <TextInput label="Source URL" onChange={(value) => onUpdateElement(element.id, { src: value })} value={element.src ?? ""} />
          )}
          {["image", "scratch", "gallery"].includes(element.type) && <UploadButton label="Upload / add image" onUpload={uploadForSelection} />}
          {element.type === "password" && (
            <TextInput label="Password" onChange={(value) => onUpdateElement(element.id, { password: value })} value={element.password ?? "143"} />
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
            <SelectInput label="Sticker" onChange={(value) => onUpdateElement(element.id, { sticker: value as CanvasElement["sticker"] })} options={STICKER_OPTIONS} value={element.sticker ?? "flower"} />
          )}
        </div>
      </PanelSection>

      <PanelSection title="Style">
        <div className="grid gap-3">
          {["text", "button", "password", "prompt", "scratch", "envelope", "countdown", "audio", "reaction"].includes(element.type) && (
            <>
              <SelectInput label="Font" onChange={(value) => onUpdateElement(element.id, { fontFamily: value })} options={FONT_OPTIONS} value={element.fontFamily ?? "Geist"} />
              <NumberInput label="Font size" onChange={(value) => onUpdateElement(element.id, { fontSize: value })} value={element.fontSize ?? 16} />
              <NumberInput label="Line height" onChange={(value) => onUpdateElement(element.id, { lineHeight: value })} step={0.05} value={element.lineHeight ?? 1.1} />
              <SelectInput label="Align" onChange={(value) => onUpdateElement(element.id, { align: value as CanvasElement["align"] })} options={["left", "center", "right"]} value={element.align ?? "center"} />
            </>
          )}
          <ColorInput label="Text / sticker" onChange={(value) => onUpdateElement(element.id, { color: value })} value={element.color ?? "#201414"} />
          <TextInput label="Background" onChange={(value) => onUpdateElement(element.id, { background: value })} value={element.background ?? "transparent"} />
          <ColorInput label="Border" onChange={(value) => onUpdateElement(element.id, { borderColor: value })} value={element.borderColor ?? "#000000"} />
          <NumberInput label="Radius" onChange={(value) => onUpdateElement(element.id, { radius: value })} value={element.radius ?? 0} />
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
      <input accept="image/*" className="hidden" onChange={(event) => onUpload(event.target.files?.[0] ?? null)} type="file" />
    </label>
  );
}
