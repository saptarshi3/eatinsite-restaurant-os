import { Link } from "react-router-dom";
import { PageHeader } from "@/components/common/ui";

export function CrmDemoAccessNotice() {
  return (
    <div className="mx-auto max-w-[1440px] space-y-4">
      <PageHeader
        title="Customers & CRM"
        subtitle="Customer profiles, loyalty settings, and marketing consent."
      />
      <section className="card p-5" aria-labelledby="crm-demo-access-title">
        <h2 id="crm-demo-access-title" className="text-base font-semibold text-ink-900">
          Sign in to open the live CRM
        </h2>
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-ink-600">
          The no-sign-in demo does not include staff credentials. Customer information and CRM
          settings are protected, so this demo workspace cannot load or change them.
        </p>
        <Link to="/login" className="btn-primary mt-4 inline-flex">
          Go to sign in
        </Link>
      </section>
    </div>
  );
}
