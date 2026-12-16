import Markdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { OpeningList } from "@/components/OpeningList";
import { getOpening, listOpenings } from "@/lib/openings";

// Tailwind's reset strips heading and list styles, so they are restored here.
const markdownStyles =
  "space-y-3 text-sm break-words [&_h1]:text-lg [&_h1]:font-semibold [&_h2]:text-base [&_h2]:font-semibold [&_h3]:font-semibold [&_ul]:list-disc [&_ul]:pl-5 [&_ol]:list-decimal [&_ol]:pl-5 [&_a]:underline [&_table]:block [&_table]:overflow-x-auto [&_th]:border [&_th]:px-2 [&_td]:border [&_td]:px-2";

export function OpeningPicker({ jobId }: { jobId?: string }) {
  const opening = jobId ? getOpening(jobId) : null;

  return (
    <section className="space-y-4 rounded-lg border border-neutral-300 bg-white p-6">
      <h2 className="text-lg font-semibold">Choose an opening</h2>
      {jobId && !opening && (
        <p role="status" className="rounded-md border border-amber-300 bg-amber-50 p-3 text-sm">
          Opening not found. Please choose one from the list.
        </p>
      )}
      <OpeningList openings={listOpenings()} previewId={opening?.id ?? null} />
      {opening && (
        <article className="max-h-96 overflow-y-auto border-t border-neutral-200 pt-4">
          <div className={markdownStyles}>
            <Markdown remarkPlugins={[remarkGfm]}>{opening.description}</Markdown>
          </div>
        </article>
      )}
    </section>
  );
}
