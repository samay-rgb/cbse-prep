"use client";

import { useMemo } from "react";
import { InlineMath } from "react-katex";

type Segment = { type: "text" | "inline" | "block"; value: string };

const TOKEN_PATTERN = /\$\$([\s\S]+?)\$\$|\\\$|\$([^$]+?)\$/g;

function parseMath(text: string): Segment[] {
  const segments: Segment[] = [];
  const pattern = new RegExp(TOKEN_PATTERN.source, "g");
  let lastIndex = 0;
  let match: RegExpExecArray | null;

  while ((match = pattern.exec(text)) !== null) {
    if (match.index > lastIndex) {
      segments.push({ type: "text", value: text.slice(lastIndex, match.index) });
    }

    if (match[1] !== undefined) {
      segments.push({ type: "block", value: match[1] });
    } else if (match[0] === "\\$") {
      segments.push({ type: "text", value: "$" });
    } else {
      segments.push({ type: "inline", value: match[2] });
    }

    lastIndex = match.index + match[0].length;
  }

  if (lastIndex < text.length) {
    segments.push({ type: "text", value: text.slice(lastIndex) });
  }

  return segments.length > 0 ? segments : [{ type: "text", value: text }];
}

export default function MathText({
  text,
  className,
}: {
  text: string;
  className?: string;
}) {
  const segments = useMemo(() => parseMath(text), [text]);

  return (
    <span className={className}>
      {segments.map((segment, i) => {
        if (segment.type === "inline") {
          return <InlineMath key={i} math={segment.value} />;
        }
        if (segment.type === "block") {
          return (
            <span key={i} className="my-2 block overflow-x-auto text-center">
              <InlineMath math={segment.value} />
            </span>
          );
        }
        return <span key={i}>{segment.value}</span>;
      })}
    </span>
  );
}