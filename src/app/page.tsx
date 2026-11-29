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
    <div className="space-y-9">
      {/* Verified Vendor Header */}
      <section className="bg-white border border-[#E6DDD5] rounded-xl p-6 sm:p-8">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-6">
          <div className="space-y-3">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#F5E5E0] text-[#7A3E30] text-xs font-semibold">
              <ShieldCheck className="w-4 h-4 text-[#C87D6B]" />
              Verified B2B Capability Passport
            </div>
            <h1 className="text-3xl font-bold tracking-tight text-[#241C18]">
              ApexCloud Consulting
            </h1>
            <p className="text-sm sm:text-base text-[#6E5E56] max-w-2xl leading-relaxed">
              Enterprise cloud engineering, security compliance, and AI infrastructure partner.
              Select modular capability blocks below to generate a cryptographically sealed
              SHA-256 Digital Deal Room in seconds.
            </p>
          </div>

          <div className="flex flex-col sm:flex-row gap-3 shrink-0">
            <Link
              href="/builder"
              className="inline-flex items-center justify-center gap-2 bg-[#241C18] text-white px-5 py-3 rounded-lg text-sm font-medium hover:bg-[#3A2D26] transition-colors"
            >
              Build Proposal from Blocks
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </div>

        {/* Certification Badges */}
        <div className="mt-6 pt-6 border-t border-[#EFE9E2] flex flex-wrap gap-2.5">
          {CERTIFICATIONS.map((cert) => (
            <span
              key={cert}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#FAF7F4] border border-[#E6DDD5] text-xs font-medium text-[#4A3D37]"
            >
              <Award className="w-3.5 h-3.5 text-[#C87D6B]" />
              {cert}
            </span>
          ))}
        </div>
      </section>

      {/* Modular Service Blocks */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-xl font-bold text-[#241C18] flex items-center gap-2">
              <Layers className="w-5 h-5 text-[#C87D6B]" />
              Verified Capability Blocks
            </h2>
            <p className="text-sm text-[#6E5E56]">
              Pre-scoped, fixed-price modules ready to assemble into a live contract.
            </p>
          </div>
          <Link
            href="/builder"
            className="text-sm font-semibold text-[#7A3E30] hover:text-[#241C18] inline-flex items-center gap-1 transition-colors"
          >
            Open Builder <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {SERVICE_BLOCKS.map((block) => (
            <div
              key={block.id}
              className="bg-white border border-[#E6DDD5] rounded-xl p-6 flex flex-col justify-between hover:border-[#C87D6B] transition-colors"
            >
              <div className="space-y-3">
                <div className="flex items-center justify-between text-xs font-semibold">
                  <span className="inline-flex items-center gap-1 text-[#7A6A62]">
                    <Clock className="w-3.5 h-3.5" />
                    {block.timeline}
                  </span>
                  <span className="text-[#7A3E30] bg-[#F5E5E0] px-2.5 py-1 rounded-md tabular-nums">
                    {block.price}
                  </span>
                </div>
                <h3 className="text-lg font-bold text-[#241C18]">{block.title}</h3>
                <p className="text-sm text-[#6E5E56] leading-relaxed">
                  {block.description}
                </p>
                <ul className="space-y-2 pt-2">
                  {block.deliverables.map((item) => (
                    <li
                      key={item}
                      className="flex items-start gap-2 text-xs text-[#4A3D37]"
                    >
                      <CheckCircle2 className="w-4 h-4 text-[#4B775A] shrink-0 mt-0.5" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="mt-6 pt-4 border-t border-[#EFE9E2]">
                <Link
                  href="/builder"
                  className="w-full inline-flex items-center justify-center gap-1.5 text-sm font-semibold text-[#241C18] hover:text-[#7A3E30] transition-colors"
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
        <h2 className="text-xl font-bold text-[#241C18] flex items-center gap-2">
          <Sparkles className="w-5 h-5 text-[#C87D6B]" />
          Verified Delivery Proof
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {CASE_STUDIES.map((study) => (
            <div
              key={study.client}
              className="bg-white border border-[#E6DDD5] rounded-xl p-6 space-y-3"
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-sm font-semibold text-[#241C18]">
                  <Building2 className="w-4 h-4 text-[#8C7A70]" />
                  {study.client}
                  <span className="text-xs font-normal text-[#7A6A62]">
                    • {study.industry}
                  </span>
                </div>
                <span className="text-xs font-semibold text-[#2E543C] bg-[#E3EFE7] px-2.5 py-1 rounded-full">
                  {study.metric}
                </span>
              </div>
              <p className="text-sm text-[#6E5E56] leading-relaxed">{study.summary}</p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}

