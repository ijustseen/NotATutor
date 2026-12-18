import Town from "../components/Town";
import "@fontsource/lilita-one/latin-400.css";
import "@fontsource/nunito/latin-700.css";
import "@fontsource/nunito/latin-900.css";
import "./style.css";
export const metadata = {
  title: "NotATutor",
  description: "Learn from your own material by teaching Minion.",
};
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <Town />
        {children}
      </body>
    </html>
  );
}
