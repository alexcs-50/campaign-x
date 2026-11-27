import { notFound } from "next/navigation";
import { Dashboard } from "../../components/dashboard";
import { Campaigns, Datasets } from "../../components/records";
import { Optimizer, Laboratory, Ranking } from "../../components/analysis";
import { Management, Visualizer } from "../../components/management";
export default async function Page({
  params,
}: {
  params: Promise<{ section?: string[] }>;
}) {
  const slug = (await params).section?.join("/") ?? "";
  switch (slug) {
    case "":
    case "dashboard":
      return <Dashboard />;
    case "analytics":
      return <Dashboard analytics />;
    case "campaigns":
      return <Campaigns />;
    case "datasets":
      return <Datasets />;
    case "ranking":
      return <Ranking />;
    case "optimizer":
      return <Optimizer key="optimizer" />;
    case "simulator":
      return <Optimizer key="simulator" scenario />;
    case "algorithm-lab":
      return <Laboratory />;
    case "visualizer":
      return <Visualizer />;
    case "history":
    case "reports":
    case "settings":
    case "documentation":
      return <Management key={slug} page={slug} />;
    default:
      notFound();
  }
}
