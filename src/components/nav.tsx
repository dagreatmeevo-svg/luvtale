import Link from "next/link";
import { Sparkles } from "lucide-react";

export function Nav() {
  return (
    <header className="sticky top-0 z-40 border-b border-line bg-[rgba(245,242,236,0.78)] backdrop-blur-xl">
      <div className="container-shell flex h-16 items-center justify-between gap-4">
        <Link href="/" className="flex items-center gap-2 font-semibold tracking-tight">
          <span className="grid size-8 place-items-center rounded-sm bg-[#141414] text-[#f5f2ec]">
            <Sparkles size={16} strokeWidth={1.8} />
          </span>
          <span>Luvtale</span>
        </Link>
        <nav className="flex items-center gap-1 text-sm text-muted">
          <Link className="rounded-sm px-3 py-2 hover:bg-black/5" href="/gallery">
            Templates
          </Link>
          <Link className="rounded-sm px-3 py-2 hover:bg-black/5" href="/dashboard">
            Dashboard
          </Link>
          <Link className="rounded-sm px-3 py-2 hover:bg-black/5" href="/auth">
            Login
          </Link>
        </nav>
      </div>
    </header>
  );
}
