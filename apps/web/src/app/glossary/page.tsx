import Link from "next/link";

const GLOSSARY_TERMS = [
  {
    term: "Chainage (e.g. km 14+200)",
    plain: "Distance along a road from its starting point. For example, km 14+200 means 14 kilometres and 200 metres from the start of the road.",
  },
  {
    term: "Dig-Once Moratorium (5-Year Lockout)",
    plain: "A rule that stops non-emergency digging on a newly paved road for five years so public money is not wasted breaking up new asphalt.",
  },
  {
    term: "Co-Trenching / Shared Corridor",
    plain: "Water, electricity, and telecom teams laying their pipes and cables in the same trench before the road is paved, instead of digging separately.",
  },
  {
    term: "Right-of-Way Permit",
    plain: "Official permission for an agency or contractor to work on a public road or roadside strip.",
  },
  {
    term: "Conflict Detection / Overlap",
    plain: "When two agencies plan work on the same stretch of road at the same time, or when a dig is planned on a newly paved road.",
  },
  {
    term: "SLD99 (Sri Lanka Datum 1999 / EPSG:5234)",
    plain: "Sri Lanka's official national surveying coordinate system used by the Survey Department to pinpoint exact locations on land and utility maps.",
  },
  {
    term: "ISO 19115",
    plain: "An international standard for describing geographic maps and location data so different agencies can share maps reliably.",
  },
  {
    term: "OCDS (Open Contracting Data Standard)",
    plain: "An international format for publishing public project and contract details openly so citizens and auditors can follow how funds are spent.",
  },
] as const;

export default function GlossaryPage() {
  return (
    <main className="mx-auto w-full max-w-[var(--measure-prose)] px-4 py-10 sm:px-6">
      <div className="mb-8 flex items-center justify-between gap-4 border-b border-border pb-4">
        <div>
          <p className="data-text text-xs uppercase tracking-wider text-text-muted">
            Plain-Language Guide
          </p>
          <h1 className="mt-1 text-2xl font-bold text-text">
            Infrastructure &amp; Platform Glossary
          </h1>
          <p className="mt-2 text-base text-text-secondary">
            Simple explanations of terms used across INFRAOS roadworks, permits, and maps.
          </p>
        </div>
        <Link
          href="/"
          className="inline-flex min-h-11 items-center rounded-lg border border-border bg-surface px-4 text-sm font-semibold text-text hover:bg-surface-muted"
        >
          Back to Home
        </Link>
      </div>

      <dl className="space-y-4">
        {GLOSSARY_TERMS.map((item) => (
          <div
            key={item.term}
            className="rounded-xl border border-border bg-surface p-5"
          >
            <dt className="font-display text-lg font-semibold text-text">
              {item.term}
            </dt>
            <dd className="mt-1.5 text-base leading-relaxed text-text-secondary">
              {item.plain}
            </dd>
          </div>
        ))}
      </dl>
    </main>
  );
}
