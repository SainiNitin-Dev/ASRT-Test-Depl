import { Skeleton } from "@/components/ui/Feedback";

export default function Loading() {
  return (
    <div className="mx-auto min-h-[68vh] max-w-6xl px-4 pb-16 pt-32 sm:px-8">
      <Skeleton label="Loading page" rows={3} />
    </div>
  );
}