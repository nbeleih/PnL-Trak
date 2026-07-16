import Link from "next/link";
import { Fragment } from "react";

/**
 * Minimal, safe renderer for assistant markdown: paragraphs, bullets,
 * headings, **bold**, and [label](url) links. Everything is emitted as
 * React elements (never HTML), and only same-app (/app/…) links become
 * navigable — anything else renders as plain text.
 */

const LINK_RE = /\[([^\]]+)\]\((\/app\/[^)\s]+)\)/g;
const BOLD_RE = /\*\*([^*]+)\*\*/g;

function renderInline(text: string, keyPrefix: string): React.ReactNode[] {
  const nodes: React.ReactNode[] = [];
  let index = 0;
  let match: RegExpExecArray | null;
  LINK_RE.lastIndex = 0;
  let i = 0;
  while ((match = LINK_RE.exec(text)) !== null) {
    if (match.index > index) {
      nodes.push(renderBold(text.slice(index, match.index), `${keyPrefix}-t${i}`));
    }
    nodes.push(
      <Link
        key={`${keyPrefix}-l${i}`}
        href={match[2]}
        className="font-medium underline underline-offset-4"
      >
        {match[1]}
      </Link>
    );
    index = match.index + match[0].length;
    i++;
  }
  if (index < text.length) {
    nodes.push(renderBold(text.slice(index), `${keyPrefix}-tail`));
  }
  return nodes;
}

function renderBold(text: string, key: string): React.ReactNode {
  const parts = text.split(BOLD_RE);
  if (parts.length === 1) return <Fragment key={key}>{text}</Fragment>;
  return (
    <Fragment key={key}>
      {parts.map((part, i) =>
        i % 2 === 1 ? <strong key={i}>{part}</strong> : part
      )}
    </Fragment>
  );
}

export function RichText({ text }: { text: string }) {
  const blocks = text.split(/\n{2,}/).filter((b) => b.trim());
  return (
    <div className="space-y-2">
      {blocks.map((block, blockIndex) => {
        const lines = block.split("\n").filter((l) => l.trim());
        const isList = lines.every((l) => /^\s*[-•*]\s+/.test(l));
        if (isList) {
          return (
            <ul key={blockIndex} className="list-disc space-y-1 pl-5">
              {lines.map((line, lineIndex) => (
                <li key={lineIndex}>
                  {renderInline(
                    line.replace(/^\s*[-•*]\s+/, ""),
                    `${blockIndex}-${lineIndex}`
                  )}
                </li>
              ))}
            </ul>
          );
        }
        const heading = block.match(/^(#{1,4})\s+(.*)$/);
        if (heading && lines.length === 1) {
          return (
            <p key={blockIndex} className="pt-1 font-semibold">
              {renderInline(heading[2], `${blockIndex}-h`)}
            </p>
          );
        }
        return (
          <p key={blockIndex} className="whitespace-pre-wrap">
            {lines.map((line, lineIndex) => (
              <Fragment key={lineIndex}>
                {lineIndex > 0 ? <br /> : null}
                {renderInline(line, `${blockIndex}-${lineIndex}`)}
              </Fragment>
            ))}
          </p>
        );
      })}
    </div>
  );
}
