import Markdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { OpeningList } from "@/components/OpeningList";
import { Eyebrow } from "@/components/ui/Eyebrow";
import { getOpening, listOpenings } from "@/lib/openings";

// Tailwind's reset strips heading and list styles, so they are restored here.
const markdownStyles =
  "space-y-3 text-sm break-words [&_h1]:text-lg [&_h1]:font-semibold [&_h2]:text-base [&_h2]:font-semibold [&_h3]:font-semibold [&_ul]:list-disc [&_ul]:pl-5 [&_ol]:list-decimal [&_ol]:pl-5 [&_a]:underline [&_table]:block [&_table]:overflow-x-auto [&_th]:border [&_th]:px-2 [&_td]:border [&_td]:px-2";

export function OpeningPicker({ jobId }: { jobId?: string }) {
  const opening = jobId ? getOpening(jobId) : null;
  const openings = listOpenings();

  return (
    <section className="min-w-0 space-y-4">
      <div className="flex flex-wrap items-baseline justify-between gap-3">
        <h2 className="text-[17px] font-medium">Opening</h2>
        <Eyebrow>{openings.length} open roles</Eyebrow>
      </div>
      {jobId && !opening && (
        <p role="status" className="rounded-xl border border-neutral-200 p-3 text-sm">
          Opening not found. Please choose one from the list.
        </p>
      )}
      <OpeningList
        openings={openings}
        previewId={opening?.id ?? null}
        preview={
          opening && (
            <article tabIndex={0} className="max-h-96 overflow-y-auto pb-4">
              <div className={markdownStyles}>
                <Markdown remarkPlugins={[remarkGfm]}>{opening.description}</Markdown>
              </div>
            </article>
          )
        }
      />
    </section>
  );
}
