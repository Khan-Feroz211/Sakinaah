import { Link } from 'wouter';
import { PageHead } from '@/components/shell';

export default function NotFound() {
  return (
    <div>
      <PageHead eyebrow="Not found" title="This path is not here" sub="Choose a section from the menu to continue." />
      <Link href="/" className="inline-flex rounded-full bg-primary px-4 py-2 text-sm text-primary-foreground">Back to today</Link>
    </div>
  );
}
