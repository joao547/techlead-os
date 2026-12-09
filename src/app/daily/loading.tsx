import { Card, CardContent, CardHeader } from "@/components/ui/card";

function Block({ className }: { className: string }) {
  return <div className={`animate-pulse rounded-md bg-surface-container-high ${className}`} />;
}

export default function Loading() {
  return (
    <div className="mx-auto w-full max-w-7xl px-4 py-6 md:px-6 md:py-8 space-y-6">
      <div className="space-y-2"><Block className="h-4 w-28" /><Block className="h-10 w-64" /><Block className="h-4 w-96 max-w-full" /></div>
      <Card><CardHeader><Block className="h-6 w-44" /></CardHeader><CardContent className="space-y-3"><Block className="h-10 w-full" /><Block className="h-24 w-full" /></CardContent></Card>
    </div>
  );
}
