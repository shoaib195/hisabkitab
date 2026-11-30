import { AnalyticsView } from "@/components/analytics/analytics-view";
import { pageMetadata } from "@/lib/i18n/server";

export const generateMetadata = () => pageMetadata("analytics");

export default function AnalyticsPage() {
  return <AnalyticsView />;
}
