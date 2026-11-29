import Link from 'next/link';
import {
  ShieldCheck,
  Award,
  CheckCircle2,
  ArrowRight,
  Layers,
  Clock,
  Building2,
  Sparkles,
  Lock,
  LayoutDashboard,
} from 'lucide-react';

const CERTIFICATIONS = [
  'SOC 2 Type II Certified',
  'ISO 27001 Compliant',
  'AWS Advanced Tier Partner',
  'HIPAA Ready Architecture',
];

const SERVICE_BLOCKS = [
  {
    id: 'cloud-migration',
    title: 'Zero-Downtime Cloud Migration',
    timeline: '4–6 Weeks',
    price: '₹22,30,000',
    accent: 'border-t-indigo-600',
    description:
      'End-to-end workload assessment, containerization, and cutover to AWS or GCP with automated rollback safeguards.',
    deliverables: [
      'Infrastructure-as-Code (Terraform) blueprint',
      'Automated CI/CD deployment pipelines',
      '99.95% uptime SLA during cutover',
    ],
  },
  {
    id: 'security-hardening',
    title: 'Enterprise Security & SOC 2 Readiness',
    timeline: '3 Weeks',
    price: '₹17,20,000',
    accent: 'border-t-emerald-500',
    description:
      'IAM least-privilege audit, KMS encryption, automated vulnerability scanning, and compliance evidence collection.',
    deliverables: [
      'Full cloud posture & IAM gap report',
      'Automated CloudTrail & SIEM alerting',
      'Auditor-ready SOC 2 control mapping',
    ],
  },
  {
    id: 'ai-data-pipeline',
    title: 'Production AI & Data Lakehouse',
    timeline: '5 Weeks',
    price: '₹29,75,000',
    accent: 'border-t-slate-800',
    description:
      'Scalable event ingestion, vector search indexing, and governed LLM integration with strict PII redaction.',
    deliverables: [
      'Real-time ETL & warehouse schema',
      'Private RAG API with evaluation suite',
      'Cost & latency observability dashboard',
    ],
  },
];

const CASE_STUDIES = [
  {
    client: 'FinLedger Corp',
    industry: 'B2B FinTech',
    metric: '64% Faster Deployments',
    summary:
      'Migrated 18 legacy microservices to containerized Kubernetes clusters with zero transaction downtime and full SOC 2 audit sign-off.',
  },
  {
    client: 'MedSync Health',
    industry: 'Healthcare SaaS',
    metric: '₹1.3 Cr Annual Cloud Savings',
    summary:
      'Re-architected HIPAA-compliant data pipelines and rightsized compute workloads while cutting API p95 latency by 48%.',
  },
];

export default function CapabilityPassportPage() {
  return (
    <div className="space-y-8">
      {/* Dark Gradient Hero / Verified Vendor Header */}
      <section className="bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 text-white rounded-2xl p-6 sm:p-8 shadow-lg border border-slate-800">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
          <div className="space-y-3">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 border border-white/15 text-xs font-semibold text-emerald-300">
              <span className="relative flex h-2 w-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
                <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-400" />
              </span>
              Verified B2B Capability Passport • SHA-256 Ready
            </div>

            <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight">
              ApexCloud Consulting
            </h1>

            <p className="text-sm sm:text-base text-slate-300 max-w-2xl leading-relaxed">
              Enterprise cloud engineering, security compliance, and AI infrastructure partner.
              Select modular capability blocks below to generate a cryptographically sealed
              SHA-256 Digital Deal Room in seconds.
            </p>
          </div>

          <div className="flex flex-wrap sm:flex-nowrap gap-3 shrink-0">
            <Link
              href="/dashboard"
              className="inline-flex items-center justify-center gap-2 px-4 py-3 rounded-xl border border-white/20 bg-white/10 text-white text-sm font-semibold hover:bg-white/20 transition"
            >
              <LayoutDashboard className="w-4 h-4" />
              Live Ledger
            </Link>
            <Link
              href="/builder"
              className="inline-flex items-center justify-center gap-2 bg-indigo-500 text-white px-5 py-3 rounded-xl text-sm font-semibold hover:bg-indigo-400 transition shadow-md"
            >
              Build Proposal from Blocks
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </div>

        {/* Certification Badges */}
        <div className="mt-6 pt-6 border-t border-white/10 flex flex-wrap gap-2.5">
          {CERTIFICATIONS.map((cert) => (
            <span
              key={cert}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/10 border border-white/15 text-xs font-medium text-slate-200"
            >
              <Award className="w-3.5 h-3.5 text-indigo-300" />
              {cert}
            </span>
          ))}
        </div>
      </section>

      {/* Quick Value Strip */}
      <section className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-sm flex items-center gap-3.5">
          <div className="p-2.5 rounded-xl bg-indigo-50 text-indigo-600 shrink-0">
            <Layers className="w-5 h-5" />
          </div>
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Modular Scope
            </p>
            <p className="text-sm font-bold text-slate-900">
              3 Fixed-Price Capability Blocks
            </p>
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-sm flex items-center gap-3.5">
          <div className="p-2.5 rounded-xl bg-emerald-50 text-emerald-600 shrink-0">
            <Lock className="w-5 h-5" />
          </div>
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Contract Integrity
            </p>
            <p className="text-sm font-bold text-slate-900">
              OTP + SHA-256 Tamper Detection
            </p>
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-sm flex items-center gap-3.5">
          <div className="p-2.5 rounded-xl bg-slate-100 text-slate-800 shrink-0">
            <ShieldCheck className="w-5 h-5" />
          </div>
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Enterprise Trust
            </p>
            <p className="text-sm font-bold text-slate-900">
              4 Audited Compliance Standards
            </p>
          </div>
        </div>
      </section>

      {/* Modular Service Blocks */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-xl font-bold text-slate-900 flex items-center gap-2">
              <Layers className="w-5 h-5 text-indigo-600" />
              Verified Capability Blocks
            </h2>
            <p className="text-sm text-slate-600">
              Pre-scoped, fixed-price modules ready to assemble into a live contract.
            </p>
          </div>
          <Link
            href="/builder"
            className="text-sm font-semibold text-indigo-600 hover:text-indigo-700 inline-flex items-center gap-1"
          >
            Open Builder <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {SERVICE_BLOCKS.map((block) => (
            <div
              key={block.id}
              className={`bg-white border border-slate-200 border-t-4 ${block.accent} rounded-2xl p-6 flex flex-col justify-between shadow-sm hover:shadow-md transition-all`}
            >
              <div className="space-y-3">
                <div className="flex items-center justify-between text-xs font-semibold">
                  <span className="inline-flex items-center gap-1 text-slate-500">
                    <Clock className="w-3.5 h-3.5" />
                    {block.timeline}
                  </span>
                  <span className="text-indigo-700 bg-indigo-50 border border-indigo-100 px-2.5 py-1 rounded-lg font-bold">
                    {block.price}
                  </span>
                </div>
                <h3 className="text-lg font-bold text-slate-900">{block.title}</h3>
                <p className="text-sm text-slate-600 leading-relaxed">
                  {block.description}
                </p>
                <ul className="space-y-2 pt-2">
                  {block.deliverables.map((item) => (
                    <li
                      key={item}
                      className="flex items-start gap-2 text-xs text-slate-700"
                    >
                      <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="mt-6 pt-4 border-t border-slate-100">
                <Link
                  href="/builder"
                  className="w-full inline-flex items-center justify-center gap-1.5 text-sm font-semibold text-indigo-700 bg-indigo-50 hover:bg-indigo-600 hover:text-white py-2.5 rounded-xl transition"
                >
                  Include in Proposal
                  <ArrowRight className="w-4 h-4" />
                </Link>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Verified Case Studies */}
      <section className="space-y-4">
        <h2 className="text-xl font-bold text-slate-900 flex items-center gap-2">
          <Sparkles className="w-5 h-5 text-indigo-600" />
          Verified Delivery Proof
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {CASE_STUDIES.map((study) => (
            <div
              key={study.client}
              className="bg-white border border-slate-200 border-l-4 border-l-emerald-500 rounded-2xl p-6 shadow-sm hover:shadow-md transition-shadow space-y-3"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
                  <Building2 className="w-4 h-4 text-indigo-500" />
                  {study.client}
                  <span className="text-xs font-medium text-slate-500">
                    • {study.industry}
                  </span>
                </div>
                <span className="text-xs font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-3 py-1 rounded-full">
                  {study.metric}
                </span>
              </div>
              <p className="text-sm text-slate-600 leading-relaxed">{study.summary}</p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
