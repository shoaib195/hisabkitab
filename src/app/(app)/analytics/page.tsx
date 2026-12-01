import { AnalyticsView } from "@/components/analytics/analytics-view";
import { RequireBookAccess } from "@/components/books/require-book-access";
import { pageMetadata } from "@/lib/i18n/server";

export const generateMetadata = () => pageMetadata("analytics");

export default function AnalyticsPage() {
  return (
    <RequireBookAccess permission="analytics">
      <AnalyticsView />
    </RequireBookAccess>
  );
}
