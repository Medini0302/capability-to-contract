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
    <div className="space-y-8">
      {/* Verified Vendor Header */}
      <section className="bg-white border border-[#D6C8BC] rounded-xl p-6 sm:p-8">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-6">
          <div className="space-y-3">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#F7E3DC] border border-[#E2B2A3] text-[#7E2F1E] text-xs font-semibold">
              <ShieldCheck className="w-4 h-4 text-[#B85D43]" />
              Verified B2B Capability Passport
            </div>
            <h1 className="text-3xl font-bold tracking-tight text-[#1C1512]">
              ApexCloud Consulting
            </h1>
            <p className="text-sm sm:text-base text-[#4E4039] max-w-2xl leading-relaxed">
              Enterprise cloud engineering, security compliance, and AI infrastructure partner.
              Select modular capability blocks below to generate a cryptographically sealed
              SHA-256 Digital Deal Room in seconds.
            </p>
          </div>

          <div className="flex flex-col sm:flex-row gap-3 shrink-0">
            <Link
              href="/builder"
              className="inline-flex items-center justify-center gap-2 bg-[#1C1512] text-white px-5 py-3 rounded-lg text-sm font-semibold hover:bg-[#332620] transition-colors"
            >
              Build Proposal from Blocks
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </div>

        {/* Certification Badges */}
        <div className="mt-6 pt-6 border-t border-[#E8DDD3] flex flex-wrap gap-2.5">
          {CERTIFICATIONS.map((cert) => (
            <span
              key={cert}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#F6F1EB] border border-[#D6C8BC] text-xs font-semibold text-[#2E231D]"
            >
              <Award className="w-3.5 h-3.5 text-[#B85D43]" />
              {cert}
            </span>
          ))}
        </div>
      </section>

      {/* Modular Service Blocks */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-xl font-bold text-[#1C1512] flex items-center gap-2">
              <Layers className="w-5 h-5 text-[#B85D43]" />
              Verified Capability Blocks
            </h2>
            <p className="text-sm text-[#4E4039]">
              Pre-scoped, fixed-price modules ready to assemble into a live contract.
            </p>
          </div>
          <Link
            href="/builder"
            className="text-sm font-semibold text-[#7E2F1E] hover:text-[#1C1512] inline-flex items-center gap-1 transition-colors"
          >
            Open Builder <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {SERVICE_BLOCKS.map((block) => (
            <div
              key={block.id}
              className="bg-white border border-[#D6C8BC] rounded-xl p-6 flex flex-col justify-between hover:border-[#B85D43] transition-colors"
            >
              <div className="space-y-3">
                <div className="flex items-center justify-between text-xs font-bold">
                  <span className="inline-flex items-center gap-1 text-[#4E4039]">
                    <Clock className="w-3.5 h-3.5" />
                    {block.timeline}
                  </span>
                  <span className="text-[#7E2F1E] bg-[#F7E3DC] border border-[#E2B2A3] px-2.5 py-1 rounded-md tabular-nums">
                    {block.price}
                  </span>
                </div>
                <h3 className="text-lg font-bold text-[#1C1512]">{block.title}</h3>
                <p className="text-sm text-[#4E4039] leading-relaxed">
                  {block.description}
                </p>
                <ul className="space-y-2 pt-2">
                  {block.deliverables.map((item) => (
                    <li
                      key={item}
                      className="flex items-start gap-2 text-xs font-medium text-[#2E231D]"
                    >
                      <CheckCircle2 className="w-4 h-4 text-[#2C6E49] shrink-0 mt-0.5" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="mt-6 pt-4 border-t border-[#E8DDD3]">
                <Link
                  href="/builder"
                  className="w-full inline-flex items-center justify-center gap-1.5 text-sm font-semibold text-[#1C1512] hover:text-[#7E2F1E] transition-colors"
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
        <h2 className="text-xl font-bold text-[#1C1512] flex items-center gap-2">
          <Sparkles className="w-5 h-5 text-[#B85D43]" />
          Verified Delivery Proof
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {CASE_STUDIES.map((study) => (
            <div
              key={study.client}
              className="bg-white border border-[#D6C8BC] rounded-xl p-6 space-y-3"
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-sm font-bold text-[#1C1512]">
                  <Building2 className="w-4 h-4 text-[#5A4B44]" />
                  {study.client}
                  <span className="text-xs font-medium text-[#5A4B44]">
                    • {study.industry}
                  </span>
                </div>
                <span className="text-xs font-semibold text-[#1E462E] bg-[#DCECE2] border border-[#A8CEB6] px-2.5 py-1 rounded-full">
                  {study.metric}
                </span>
              </div>
              <p className="text-sm text-[#4E4039] leading-relaxed">{study.summary}</p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}