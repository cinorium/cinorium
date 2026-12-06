import React from "react";
import Link from "next/link";
import { Download } from "lucide-react";
import { MoveDown } from "@/components/ui/icons";
import { slugifyHeading } from "@/lib/journal";
import { FaqAccordion, FaqItem } from "./ArticleFaq";

function getTextContent(children: React.ReactNode): string {
  if (typeof children === "string") return children;
  if (Array.isArray(children)) return children.map(getTextContent).join("");
  if (React.isValidElement(children) && children.props && (children.props as { children?: React.ReactNode }).children) {
    return getTextContent((children.props as { children: React.ReactNode }).children);
  }
  return "";
}

function CustomAnchor({
  href,
  children,
  target: explicitTarget,
  rel: explicitRel,
  className,
  ...props
}: React.AnchorHTMLAttributes<HTMLAnchorElement>) {
  const isDownload =
    props.download !== undefined ||
    Boolean(href && (href.endsWith(".pdf") || href.includes("/downloads/")));

  if (isDownload) {
    return (
      <span className="my-8 block not-prose">
        <a
          href={href}
          download={props.download ?? true}
          className="group relative flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-2xl border-2 border-black bg-amber-50/70 p-5 sm:p-6 shadow-xs transition-all duration-300 hover:-translate-y-0.5 hover:shadow-md hover:bg-amber-100/70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500"
          {...props}
        >
          <div className="flex items-start sm:items-center gap-4">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border-2 border-black bg-amber-400 text-black shadow-xs group-hover:scale-105 transition-transform">
              <Download className="h-6 w-6" aria-hidden="true" />
            </div>
            <div>
              <span className="inline-block text-[11px] font-bold uppercase tracking-wider text-amber-900 mb-0.5">
                Free Downloadable Resource (PDF)
              </span>
              <div className="font-heading text-base sm:text-lg font-bold tracking-tight text-gray-900 group-hover:text-black">
                {children}
              </div>
              <p className="text-xs text-gray-600 mt-0.5">
                Click to download this checklist directly to your device
              </p>
            </div>
          </div>

          <div className="shrink-0 pt-2 sm:pt-0">
            <span className="inline-flex items-center gap-2 rounded-xl bg-black px-4 py-2.5 text-xs sm:text-sm font-semibold text-white shadow-xs group-hover:bg-gray-900 transition-colors">
              <span>Download PDF</span>
              <Download className="h-4 w-4 text-amber-400 group-hover:translate-y-0.5 transition-transform" />
            </span>
          </div>
        </a>
      </span>
    );
  }

  // Determine external HTTP/HTTPS links
  const isExternal = Boolean(href && /^https?:\/\//i.test(href));

  // Explicit target overrides default; otherwise external links open in new tab (_blank),
  // and internal links open in same tab (undefined).
  const target = explicitTarget !== undefined ? explicitTarget : (isExternal ? "_blank" : undefined);

  // When target="_blank", ensure rel includes "noopener noreferrer"
  let rel = explicitRel;
  if (target === "_blank") {
    const relParts = new Set(explicitRel ? explicitRel.split(/\s+/).filter(Boolean) : []);
    relParts.add("noopener");
    relParts.add("noreferrer");
    rel = Array.from(relParts).join(" ");
  }

  const defaultClasses =
    "font-semibold text-gray-900 underline decoration-amber-400 decoration-2 underline-offset-4 transition-colors hover:text-amber-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500 rounded-xs";
  const combinedClassName = className ? `${defaultClasses} ${className}` : defaultClasses;

  // Internal route links use Next.js Link
  if (href?.startsWith("/")) {
    return (
      <Link
        href={href}
        target={target}
        rel={rel}
        className={combinedClassName}
        {...props}
      >
        {children}
      </Link>
    );
  }

  // External, anchor, mailto, etc. use standard <a>
  return (
    <a
      href={href}
      target={target}
      rel={rel}
      className={combinedClassName}
      {...props}
    >
      {children}
    </a>
  );
}

export const mdxComponents = {
  h2: ({ children, ...props }: React.HTMLAttributes<HTMLHeadingElement>) => {
    const text = getTextContent(children);
    const id = slugifyHeading(text);
    return (
      <h2
        id={id}
        className="group relative mb-4 mt-12 scroll-mt-28 font-heading text-2xl font-bold tracking-tight leading-tight text-gray-900 sm:text-3xl border-b border-black/10 pb-2.5"
        {...props}
      >
        <a
          href={`#${id}`}
          className="no-underline hover:text-amber-800 transition-colors"
        >
          {children}
        </a>
      </h2>
    );
  },

  h3: ({ children, ...props }: React.HTMLAttributes<HTMLHeadingElement>) => {
    const text = getTextContent(children);
    const id = slugifyHeading(text);
    return (
      <h3
        id={id}
        className="group mb-3 mt-8 scroll-mt-28 font-heading text-xl font-semibold tracking-tight text-gray-900 sm:text-2xl"
        {...props}
      >
        <a
          href={`#${id}`}
          className="no-underline hover:text-amber-800 transition-colors"
        >
          {children}
        </a>
      </h3>
    );
  },

  p: ({ children, ...props }: React.HTMLAttributes<HTMLParagraphElement>) => (
    <p className="mb-6 text-base leading-relaxed text-gray-700 sm:text-lg" {...props}>
      {children}
    </p>
  ),

  ul: ({ children, ...props }: React.HTMLAttributes<HTMLUListElement>) => (
    <ul className="mb-6 ml-6 list-disc space-y-2 text-base leading-relaxed text-gray-700 sm:text-lg" {...props}>
      {children}
    </ul>
  ),

  ol: ({ children, ...props }: React.HTMLAttributes<HTMLOListElement>) => (
    <ol className="mb-6 ml-6 list-decimal space-y-2 text-base leading-relaxed text-gray-700 sm:text-lg" {...props}>
      {children}
    </ol>
  ),

  li: ({ children, ...props }: React.HTMLAttributes<HTMLLIElement>) => (
    <li className="pl-1 text-gray-700" {...props}>
      {children}
    </li>
  ),

  blockquote: ({ children, ...props }: React.HTMLAttributes<HTMLQuoteElement>) => (
    <blockquote
      className="my-8 rounded-r-2xl border-l-4 border-amber-400 bg-amber-50/60 p-5 text-base leading-relaxed text-gray-800 italic sm:text-lg sm:p-6"
      {...props}
    >
      {children}
    </blockquote>
  ),

  table: ({ children, ...props }: React.TableHTMLAttributes<HTMLTableElement>) => (
    <div className="my-8 w-full overflow-x-auto rounded-2xl border-2 border-black bg-white shadow-xs">
      <table className="w-full min-w-[500px] border-collapse text-left text-sm" {...props}>
        {children}
      </table>
    </div>
  ),

  thead: ({ children, ...props }: React.HTMLAttributes<HTMLTableSectionElement>) => (
    <thead className="border-b-2 border-black bg-amber-50 font-heading font-bold tracking-tight text-gray-900" {...props}>
      {children}
    </thead>
  ),

  tbody: ({ children, ...props }: React.HTMLAttributes<HTMLTableSectionElement>) => (
    <tbody className="divide-y divide-gray-200" {...props}>
      {children}
    </tbody>
  ),

  tr: ({ children, ...props }: React.HTMLAttributes<HTMLTableRowElement>) => (
    <tr className="transition-colors hover:bg-gray-50/70" {...props}>
      {children}
    </tr>
  ),

  th: ({ children, ...props }: React.ThHTMLAttributes<HTMLTableCellElement>) => (
    <th className="p-3.5 font-semibold text-gray-900" {...props}>
      {children}
    </th>
  ),

  td: ({ children, ...props }: React.TdHTMLAttributes<HTMLTableCellElement>) => (
    <td className="p-3.5 text-gray-700 leading-normal" {...props}>
      {children}
    </td>
  ),

  pre: ({ children, ...props }: React.HTMLAttributes<HTMLPreElement>) => (
    <div className="my-6 overflow-x-auto rounded-2xl border-2 border-black bg-[#0b131e] p-5 text-gray-100 shadow-xs">
      <pre className="font-mono text-xs sm:text-sm" {...props}>
        {children}
      </pre>
    </div>
  ),

  code: ({ children, className, ...props }: React.HTMLAttributes<HTMLElement>) => {
    // If it's inside a pre block, let pre handle styling
    const isInline = !className?.includes("language-");
    if (isInline) {
      return (
        <code
          className="rounded-md border border-gray-200 bg-gray-100 px-1.5 py-0.5 font-mono text-xs sm:text-sm text-amber-950 font-medium"
          {...props}
        >
          {children}
        </code>
      );
    }
    return (
      <code className={className} {...props}>
        {children}
      </code>
    );
  },

  a: CustomAnchor,
  A: CustomAnchor,

  DownloadCard: ({
    href,
    title,
    description = "Click to download this resource directly to your device",
    badge = "Free Downloadable Resource (PDF)",
  }: {
    href: string;
    title: string;
    description?: string;
    badge?: string;
  }) => (
    <div className="my-8 not-prose">
      <a
        href={href}
        download
        className="group relative flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-2xl border-2 border-black bg-amber-50/70 p-5 sm:p-6 shadow-xs transition-all duration-300 hover:-translate-y-0.5 hover:shadow-md hover:bg-amber-100/70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500"
      >
        <div className="flex items-start sm:items-center gap-4">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border-2 border-black bg-amber-400 text-black shadow-xs group-hover:scale-105 transition-transform">
            <Download className="h-6 w-6" aria-hidden="true" />
          </div>
          <div>
            <span className="inline-block text-[11px] font-bold uppercase tracking-wider text-amber-900 mb-0.5">
              {badge}
            </span>
            <div className="font-heading text-base sm:text-lg font-bold tracking-tight text-gray-900 group-hover:text-black">
              {title}
            </div>
            {description && (
              <p className="text-xs text-gray-600 mt-0.5">
                {description}
              </p>
            )}
          </div>
        </div>

        <div className="shrink-0 pt-2 sm:pt-0">
          <span className="inline-flex items-center gap-2 rounded-xl bg-black px-4 py-2.5 text-xs sm:text-sm font-semibold text-white shadow-xs group-hover:bg-gray-900 transition-colors">
            <span>Download PDF</span>
            <Download className="h-4 w-4 text-amber-400 group-hover:translate-y-0.5 transition-transform" />
          </span>
        </div>
      </a>
    </div>
  ),

  hr: () => <hr className="my-10 border-black/10" />,

  details: ({ children, ...props }: React.HTMLAttributes<HTMLDetailsElement>) => (
    <details
      className="group my-4 overflow-hidden rounded-2xl border-2 border-black bg-white shadow-xs transition-all duration-200"
      {...props}
    >
      {children}
    </details>
  ),

  summary: ({ children, ...props }: React.HTMLAttributes<HTMLElement>) => (
    <summary
      className="flex cursor-pointer list-none select-none items-center justify-between p-5 sm:p-6 font-heading font-semibold text-lg text-gray-900 transition-colors hover:bg-gray-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-amber-500 [&::-webkit-details-marker]:hidden [&::marker]:hidden"
      {...props}
    >
      <span className="pr-4">{children}</span>
      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-black/10 bg-gray-100 text-gray-700 transition-all duration-200 group-open:rotate-180 group-open:bg-amber-400 group-open:text-black group-open:border-transparent">
        <MoveDown className="h-4 w-4" aria-hidden="true" />
      </span>
    </summary>
  ),

  FaqAnswer: ({ children }: { children: React.ReactNode }) => (
    <div className="border-t border-gray-100 px-6 pb-6 pt-4 text-sm leading-relaxed text-gray-600 sm:px-7 sm:pb-7 sm:text-base font-light [&>p]:mb-3 [&>p:last-child]:mb-0">
      {children}
    </div>
  ),

  FaqAccordion,
  FaqItem,
};

