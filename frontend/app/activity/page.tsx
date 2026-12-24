"use client";
import { clock, useStore } from "@/components/store";
import { Empty, Line, Timeline } from "@/components/timeline";
import { Card, Page, ReportTabs, Table } from "@/components/ui";

export default function Activity() {
  const { analysis: a } = useStore();
  return (
    <Page title="Steps report" lead="What the AI recognized, when, and how sure it was.">
      <ReportTabs />
      {!a ? <Empty what="the recognized activity, step sequence and confidence" /> : <div className="mt-8 space-y-6">
        <Card title="Activity"><Table head={["Recipe", "Mean probability"]} rows={a.activity.map((x) => [x.task, `${(x.p * 100).toFixed(1)}%`])} bold={0} /></Card>
        <Card title="Step timeline"><Timeline a={a} /></Card>
        <Card title="Confidence in the decoded label, every 2 seconds"><Line data={a.conf} label="Confidence over time" /></Card>
        <Card title="Step transitions"><Table head={["Step", "From", "To", "Confidence"]} rows={a.segments.map((s) => [s.name, clock(s.start * a.dt), clock(s.end * a.dt), `${Math.round(s.confidence * 100)}%`])} /></Card>
      </div>}
    </Page>
  );
}
