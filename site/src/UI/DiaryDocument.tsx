import React from "react";
import { DiaryNode } from "../Services/api/diaryApi";

function renderNode(node: DiaryNode, key: number): React.ReactNode {
  if (!node || typeof node !== "object") return null;
  if (node.type === "text") {
    let text: React.ReactNode = typeof node.text === "string" ? node.text : "";
    if (node.marks?.some(mark => mark.type === "bold")) text = <strong>{text}</strong>;
    if (node.marks?.some(mark => mark.type === "italic")) text = <em>{text}</em>;
    return <React.Fragment key={key}>{text}</React.Fragment>;
  }
  const children = Array.isArray(node.content) ? node.content.map(renderNode) : null;
  switch (node.type) {
    case "doc": return <React.Fragment key={key}>{children}</React.Fragment>;
    case "paragraph": return <p key={key}>{children}</p>;
    case "bulletList": return <ul key={key}>{children}</ul>;
    case "orderedList": return <ol key={key} start={typeof node.attrs?.start === "number" ? node.attrs.start : 1}>{children}</ol>;
    case "listItem": return <li key={key}>{children}</li>;
    case "hardBreak": return <br key={key} />;
    default: return null;
  }
}

export default function DiaryDocument({ document }: { document: DiaryNode }) {
  return <>{renderNode(document, 0)}</>;
}
