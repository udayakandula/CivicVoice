import {
  ArrowRight,
  Bus,
  Building,
  CheckCircle2,
  Droplets,
  Lightbulb,
  Mic,
  ShieldCheck,
  Trash2,
  Wrench,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { VoiceAssistant } from '../components/voice/VoiceAssistant.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { useLanguage } from '../context/LanguageContext.jsx';
import { SERVICE_MODULES } from '../utils/constants.js';

const MODULE_ICONS = {
  ROAD: Wrench,
  WATER: Droplets,
  SANITATION: Trash2,
  STREETLIGHT: Lightbulb,
  TRANSPORT: Bus,
  FACILITY: Building,
};

export function LandingPage() {
  const { language, t } = useLanguage();
  const { isAuthenticated } = useAuth();

  return (
    <div className="space-y-16 pb-16">
      {/* Hero + Voice Assistant Section */}
      <section className="bg-gradient-to-b from-navy-900 via-navy-900 to-slate-50 pt-8 pb-6 text-white sm:pt-12">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <div className="grid items-start gap-8 lg:grid-cols-12">
            <div className="space-y-5 lg:col-span-5 lg:pt-4">
              <div className="inline-flex items-center gap-2 rounded-full border border-teal-400/40 bg-teal-500/15 px-3.5 py-1.5 text-xs font-bold uppercase tracking-wider text-teal-200">
                <Mic className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Voice-First Civic Services &bull; Telugu &bull; Hindi &bull; English</span>
              </div>

              <h1 className="text-3xl font-extrabold tracking-tight text-white sm:text-5xl">
                {t.tagline}
              </h1>

              <p className="text-base leading-relaxed text-slate-200 sm:text-lg">
                {t.heroSubtitle}
              </p>

              <div className="flex flex-wrap gap-3 pt-2">
                <a href="#voice-assistant" className="civic-btn-primary">
                  <Mic className="h-5 w-5" aria-hidden="true" />
                  <span>{t.cta.speakNow}</span>
                </a>
                <Link
                  to={isAuthenticated ? '/dashboard' : '/services/roads'}
                  className="inline-flex items-center gap-2 rounded-xl border border-slate-400/50 bg-navy-800/80 px-5 py-3 text-base font-semibold text-white transition hover:bg-navy-800 min-h-[48px]"
                >
                  <span>{isAuthenticated ? t.cta.citizenPortal : t.cta.tryManual}</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              </div>

              <div className="grid grid-cols-2 gap-3 pt-3 text-xs text-slate-300">
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 text-teal-400 shrink-0" aria-hidden="true" />
                  <span>Confirm before submitting</span>
                </div>
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 text-teal-400 shrink-0" aria-hidden="true" />
                  <span>Typed fallback always ready</span>
                </div>
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 text-teal-400 shrink-0" aria-hidden="true" />
                  <span>Verified schedules & routes</span>
                </div>
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 text-teal-400 shrink-0" aria-hidden="true" />
                  <span>Live status notifications</span>
                </div>
              </div>
            </div>

            <div id="voice-assistant" className="lg:col-span-7 text-navy-900">
              <VoiceAssistant />
            </div>
          </div>
        </div>
      </section>

      {/* Six Service Modules */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6" aria-labelledby="services-heading">
        <div className="mb-8 text-center">
          <h2 id="services-heading" className="text-2xl font-extrabold text-navy-900 sm:text-3xl">
            {t.servicesTitle}
          </h2>
          <p className="mt-2 text-base text-slate-600">{t.servicesSubtitle}</p>
        </div>

        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {SERVICE_MODULES.map((mod) => {
            const Icon = MODULE_ICONS[mod.key] || Wrench;
            return (
              <Link
                key={mod.key}
                to={mod.route}
                className="civic-card group flex flex-col justify-between p-6 transition hover:-translate-y-0.5 hover:border-civic-teal"
              >
                <div>
                  <div
                    className={`inline-flex h-12 w-12 items-center justify-center rounded-2xl border ${mod.accent}`}
                  >
                    <Icon className="h-6 w-6" aria-hidden="true" />
                  </div>
                  <h3 className="mt-4 text-xl font-bold text-navy-900 group-hover:text-civic-teal">
                    {mod.title[language] || mod.title['en-IN']}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-slate-600">
                    {mod.summary[language] || mod.summary['en-IN']}
                  </p>
                </div>
                <span className="mt-5 inline-flex items-center gap-1.5 text-sm font-bold text-civic-teal">
                  <span>Open Service</span>
                  <ArrowRight className="h-4 w-4 transition group-hover:translate-x-1" aria-hidden="true" />
                </span>
              </Link>
            );
          })}
        </div>
      </section>

      {/* How It Works */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6" aria-labelledby="how-heading">
        <div className="rounded-3xl border border-slate-200 bg-white p-6 sm:p-10">
          <h2 id="how-heading" className="text-center text-2xl font-extrabold text-navy-900 sm:text-3xl">
            {t.howItWorks.title}
          </h2>
          <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {t.howItWorks.steps.map((step) => (
              <div key={step.title} className="rounded-2xl bg-slate-50 p-5 border border-slate-100">
                <h3 className="font-bold text-navy-900">{step.title}</h3>
                <p className="mt-2 text-sm text-slate-600">{step.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Accessibility & Privacy Banner */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6">
        <div className="flex flex-col justify-between gap-6 rounded-3xl bg-navy-900 p-6 text-white sm:flex-row sm:items-center sm:p-10">
          <div className="max-w-2xl space-y-2">
            <div className="flex items-center gap-2 text-teal-300 font-bold text-sm">
              <ShieldCheck className="h-5 w-5" aria-hidden="true" />
              <span>Inclusive & Privacy-First Design</span>
            </div>
            <h2 className="text-2xl font-extrabold">{t.accessibility.title}</h2>
            <p className="text-sm text-slate-200">{t.accessibility.desc}</p>
          </div>
          <div className="flex flex-wrap gap-3 shrink-0">
            <Link to="/privacy" className="civic-btn-primary">
              Privacy & Data Rights
            </Link>
            <Link
              to="/register"
              className="inline-flex items-center justify-center rounded-xl border border-slate-500 px-5 py-3 text-base font-semibold text-white hover:bg-navy-800"
            >
              Create Citizen Account
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
