import Link from "next/link";
import { FaPlaneDeparture } from "react-icons/fa";
import { MdErrorOutline } from "react-icons/md";

export default function NotFound() {
  return (
    <div className="tb-fullscreen-gradient">
      {/* Decorative animated blobs in the background */}
      <div className="absolute -top-24 -left-16 w-80 h-80 bg-blue-400/40 rounded-full mix-blend-screen blur-3xl animate-blob" />
      <div className="absolute top-1/3 -right-20 w-80 h-80 bg-yellow-300/40 rounded-full mix-blend-screen blur-3xl animate-blob animation-delay-2000" />
      <div className="absolute -bottom-32 left-10 w-80 h-80 bg-sky-300/40 rounded-full mix-blend-screen blur-3xl animate-blob animation-delay-4000" />

      <main className="tb-glass-card text-center">
        <div className="flex justify-center mb-4">
          <span className="tb-pill-label">
            <MdErrorOutline className="text-red-500 text-lg" />
            Lost in transit
          </span>
        </div>

        <div className="flex justify-center mb-4">
          <div className="w-16 h-16 rounded-full bg-blue-600 text-white flex items-center justify-center shadow-lg shadow-blue-500/40">
            <FaPlaneDeparture className="text-2xl -rotate-45" />
          </div>
        </div>

        <h1 className="text-3xl font-bold text-slate-900 mb-2">
          Page not found
        </h1>
        <p className="text-slate-600 text-sm mb-4">
          The page you&apos;re looking for has either departed, changed gates, or
          never existed. But your journey with TicketBook doesn&apos;t have to end
          here.
        </p>

        <div className="flex items-center justify-center gap-2 mb-6">
          <span className="tb-danger-chip text-xs">Error 404</span>
          <span className="text-[11px] text-slate-500">
            Non‑existent or mistyped URL detected
          </span>
        </div>

        <div className="flex flex-wrap items-center justify-center gap-3 mb-3">
          <Link href="/" className="tb-primary-btn">
            Go home
          </Link>
          <Link href="/" className="tb-secondary-btn">
            Register
          </Link>
          <Link href="https://3pb7s6xw-3000.inc1.devtunnels.ms/login" className="tb-secondary-btn">
            Login
          </Link>
        </div>

        <p className="text-[11px] text-slate-400">
          Tip: Check the URL for spelling or head back to the main terminal to
          start a fresh search.
        </p>
      </main>
    </div>
  );
}

