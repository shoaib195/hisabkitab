import { HistoryView } from "@/components/history/history-view";
import { pageMetadata } from "@/lib/i18n/server";

export const generateMetadata = () => pageMetadata("history");

export default function HistoryPage() {
  return <HistoryView />;
}
