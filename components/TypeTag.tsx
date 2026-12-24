import { cn } from "@/lib/utils";

/** Silueta del tipo en un solo color; hereda `currentColor`. */
export function TypeGlyph({ type, className }: { type: string; className?: string }) {
    const url = `url(/icons/types/${type.toLowerCase()}.svg)`;

    return (
        <span
            aria-hidden="true"
            className={cn("inline-block h-4 w-4 shrink-0 bg-current", className)}
            style={{
                maskImage: url,
                WebkitMaskImage: url,
                maskSize: "contain",
                WebkitMaskSize: "contain",
                maskRepeat: "no-repeat",
                WebkitMaskRepeat: "no-repeat",
                maskPosition: "center",
                WebkitMaskPosition: "center",
            }}
        />
    );
}

/** Tipo siempre con silueta y nombre: no depende del color para entenderse. */
export function TypeTag({ type, label }: { type: string; label: string }) {
    return (
        <span className="inline-flex items-center gap-1.5 rounded-full border border-zinc-300 px-2.5 py-1 text-xs font-semibold text-zinc-800 dark:border-zinc-700 dark:text-zinc-200">
            <TypeGlyph type={type} className="h-3.5 w-3.5" />
            {label}
        </span>
    );
}
