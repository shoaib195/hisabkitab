import { HistoryView } from "@/components/history/history-view";
import { RequireBookAccess } from "@/components/books/require-book-access";
import { pageMetadata } from "@/lib/i18n/server";

export const generateMetadata = () => pageMetadata("history");

export default function HistoryPage() {
  return (
    <RequireBookAccess permission="transactions">
      <HistoryView />
    </RequireBookAccess>
  );
}
