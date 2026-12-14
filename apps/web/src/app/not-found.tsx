import Link from "next/link";
import { StatePanel } from "@/components/ui/Feedback";

export default function NotFound() {
  return (
    <div className="grid min-h-[68vh] place-items-center px-4 pb-16 pt-32 sm:px-8">
      <StatePanel
        heading="h1"
        title="Page not found"
        className="w-full max-w-lg"
        action={<Link href="/" className="asrt-button asrt-button--primary">Back to ASRT home</Link>}
      >
        This address may have changed. Head back to the home page to find your way.
      </StatePanel>
    </div>
  );
}