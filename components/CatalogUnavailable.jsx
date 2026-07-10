import Panel from './ui/Panel';
import PageTitle from './ui/PageTitle';

/**
 * Shown when the catalog cannot be read -- almost always because Supabase has
 * not been provisioned yet. Honest about the cause rather than pretending the
 * store is simply empty.
 */
export default function CatalogUnavailable() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-16">
      <Panel className="space-y-4 p-10 text-center">
        <PageTitle>Catalog Unavailable</PageTitle>
        <p className="text-sm text-zinc-300">
          The product catalog could not be loaded. This usually means the database
          has not been configured yet.
        </p>
        <p className="text-xs text-zinc-400">
          See <code className="text-red-400">docs/SUPABASE_SETUP.md</code>.
        </p>
      </Panel>
    </div>
  );
}
