import React from 'react';
import { CheckCircle2, Shield, Sparkles } from 'lucide-react';
import { Logo } from '../components/common/Logo';

export function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-slate-50 flex flex-col lg:flex-row">
      {/* Left Brand / Overview Panel */}
      <div className="relative hidden lg:flex lg:w-[44%] xl:w-[42%] flex-col justify-between bg-slate-900 p-10 text-white overflow-hidden">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_right,rgba(79,70,229,0.28),transparent_55%)] pointer-events-none" />
        <div className="relative z-10">
          <Logo variant="light" showTagline size="lg" />
          <div className="mt-12 space-y-5 max-w-md">
            <div className="inline-flex items-center gap-2 rounded-full border border-indigo-400/30 bg-indigo-500/15 px-3 py-1 text-xs font-medium text-indigo-200">
              <Sparkles className="h-3.5 w-3.5" />
              <span>Next-Gen Campus Living Platform</span>
            </div>
            <h1 className="text-3xl font-bold tracking-tight leading-snug">
              Unified Hostel Operations, Built for Residents, Wardens & Admins.
            </h1>
            <p className="text-sm text-slate-300 leading-relaxed">
              VITStay centralizes room allocations, maintenance tracking, digital outpasses, visitor
              verification, mess planning, and campus notices into one role-scoped workspace.
            </p>
          </div>
        </div>

        <div className="relative z-10 space-y-4">
          <div className="grid gap-3">
            {[
              {
                title: 'Role-Based Access Control',
                desc: 'Scoped dashboards and backend API authorization for Student, Warden, and Admin portals.',
              },
              {
                title: 'Real-Time Block Intelligence',
                desc: 'Live occupancy metrics, pending approvals, and maintenance status across hostel wings.',
              },
            ].map((item) => (
              <div
                key={item.title}
                className="flex items-start gap-3 rounded-xl border border-white/10 bg-white/5 p-3.5"
              >
                <CheckCircle2 className="h-4 w-4 text-indigo-400 mt-0.5 shrink-0" />
                <div>
                  <p className="text-xs font-semibold text-white">{item.title}</p>
                  <p className="mt-0.5 text-xs text-slate-300 leading-relaxed">{item.desc}</p>
                </div>
              </div>
            ))}
          </div>
          <div className="flex items-center gap-2 text-xs text-slate-400 pt-2">
            <Shield className="h-3.5 w-3.5 text-indigo-400" />
            <span>Hackathon Demo Foundation • Prompt 1 Architecture</span>
          </div>
        </div>
      </div>

      {/* Right Login Panel */}
      <div className="flex flex-1 flex-col justify-center px-4 py-8 sm:px-6 lg:px-12">
        <div className="mx-auto w-full max-w-md">
          <div className="mb-8 flex justify-center lg:hidden">
            <Logo variant="dark" showTagline size="lg" />
          </div>
          {children}
        </div>
      </div>
    </div>
  );
}
