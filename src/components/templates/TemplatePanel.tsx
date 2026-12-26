import { BrandMark } from "@/components/BrandMark";
import { stackLabel, type StackValue } from "@/lib/templates/stack";
import { cn } from "@/lib/utils";

/**
 * The local branded preview for an official template without a screenshot or usable README image (Ruling 11): the
 * template name and stack on the brand colours. Pure markup: no image request of any kind.
 */
export function TemplatePanel({ name, stack, className }: { name: string; stack: StackValue; className?: string }) {
  return (
    <div
      role="img"
      aria-label={`${name}, an official ${stackLabel(stack)} template`}
      data-template-panel=""
      className={cn(
        "relative flex h-full w-full flex-col justify-between overflow-hidden bg-ink p-4 text-paper sm:p-5",
        className,
      )}
    >
      <BrandMark className="h-6 w-6 text-paper [--brand-amber:#ffb224]" />
      <div className="relative min-w-0">
        <p className="truncate text-2xl font-semibold tracking-tight sm:text-3xl">{name}</p>
        <p className="mt-1 text-xs text-paper/75">
          {stackLabel(stack)}, official template
        </p>
      </div>
    </div>
  );
}
