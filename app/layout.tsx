import "./style.css";
import { Workspace } from "../components/workspace";
export const metadata = {
  title: "Campaign x | Campaign intelligence",
  description: "Campaign performance and budget allocation workspace",
};
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <Workspace>{children}</Workspace>
      </body>
    </html>
  );
}
