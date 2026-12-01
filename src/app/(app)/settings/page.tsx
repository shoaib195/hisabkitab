import { SettingsView } from "@/components/settings/settings-view";
import { RequireBookAccess } from "@/components/books/require-book-access";
import { pageMetadata } from "@/lib/i18n/server";

export const generateMetadata = () => pageMetadata("settings");

export default function SettingsPage() {
  return (
    <RequireBookAccess permission="settings">
      <SettingsView />
    </RequireBookAccess>
  );
}
