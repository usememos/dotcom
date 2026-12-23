import { ZoomInIcon } from "lucide-react";
import { BLOG_COLUMN_CLASS } from "@/features/editorial/lib/blog";

interface BlogPostHeroImageProps {
  alt: string;
  src: string;
  fullSrc?: string;
}

export function BlogPostHeroImage({ alt, src, fullSrc }: BlogPostHeroImageProps) {
  return (
    <div className={`${BLOG_COLUMN_CLASS} mt-10 sm:mt-12`}>
      {fullSrc ? (
        <a
          href={fullSrc}
          className="group block cursor-zoom-in rounded-lg focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-brand-600 dark:focus-visible:outline-brand-300"
        >
          <img src={src} alt={alt} fetchPriority="high" className="aspect-[auto_16/9] h-auto w-full rounded-lg" />
          <span className="mt-3 flex items-center gap-2 text-sm font-semibold text-brand-700 group-hover:underline dark:text-brand-300">
            <ZoomInIcon aria-hidden="true" className="size-4" />
            Open full-size image
          </span>
        </a>
      ) : (
        <img src={src} alt={alt} fetchPriority="high" className="h-56 w-full rounded-lg object-cover sm:h-72 lg:h-[30rem]" />
      )}
    </div>
  );
}
