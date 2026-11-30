import { SettingsView } from "@/components/settings/settings-view";
import { pageMetadata } from "@/lib/i18n/server";

export const generateMetadata = () => pageMetadata("settings");

export default function SettingsPage() {
  return <SettingsView />;
}
