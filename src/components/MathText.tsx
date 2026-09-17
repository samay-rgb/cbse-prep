"use client";

import { useMemo } from "react";
import { InlineMath } from "react-katex";

type Segment = { type: "text" | "math"; value: string };

const MATH_PATTERN = /\$([^$]+)\$/g;

function parseMath(text: string): Segment[] {
  const segments: Segment[] = [];
  const pattern = new RegExp(MATH_PATTERN.source, "g");
  let lastIndex = 0;
  let match: RegExpExecArray | null;

  while ((match = pattern.exec(text)) !== null) {
    if (match.index > lastIndex) {
      segments.push({ type: "text", value: text.slice(lastIndex, match.index) });
    }
    segments.push({ type: "math", value: match[1] });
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
      {segments.map((segment, i) =>
        segment.type === "math" ? (
          <InlineMath key={i} math={segment.value} />
        ) : (
          <span key={i}>{segment.value}</span>
        )
      )}
    </span>
  );
}