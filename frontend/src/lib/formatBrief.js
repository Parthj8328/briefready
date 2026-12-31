const PRIORITY_ORDER = {
  high: 0,
  medium: 1,
  low: 2,
};

export function getPrioritisedQuestions(items) {
  if (!Array.isArray(items)) return [];
  return items
    .filter((item) => item.status !== "confirmed" && item.question && item.question.trim())
    .map((item, index) => ({ ...item, _order: index }))
    .sort((a, b) => {
      const pDiff = (PRIORITY_ORDER[a.priority] ?? 9) - (PRIORITY_ORDER[b.priority] ?? 9);
      return pDiff !== 0 ? pDiff : a._order - b._order;
    });
}

export function formatBriefText(sections, deliverables) {
  const lines = ["PROJECT BRIEF", "=============", ""];

  for (const section of sections) {
    const editedTag = section.edited ? " (Edited)" : "";
    const statusTag = section.confirmed ? "Confirmed" : "To be confirmed";
    const value = section.value.trim() || "To be confirmed";
    lines.push(`${section.label} [${statusTag}]${editedTag}: ${value}`);
  }

  lines.push("", "DELIVERABLES CHECKLIST", "----------------------", "");

  for (const item of deliverables) {
    const box = item.checked ? "[x]" : "[ ]";
    const editedTag = item.edited ? " (Edited)" : "";
    const text = item.text.trim() || "To be confirmed";
    lines.push(`${box} ${item.label}${editedTag}: ${text}`);
  }

  return lines.join("\n");
}

export function formatQuestionsText(questions) {
  if (!questions || questions.length === 0) {
    return "FOLLOW-UP QUESTIONS\n===================\n\nNo follow-up questions needed.";
  }

  const lines = ["FOLLOW-UP QUESTIONS FOR CLIENT", "==============================", ""];
  let number = 1;

  for (const priority of ["high", "medium", "low"]) {
    const group = questions.filter((q) => q.priority === priority);
    if (group.length === 0) continue;

    lines.push(`${priority.toUpperCase()} PRIORITY`);
    for (const item of group) {
      const statusLabel = item.status === "unclear" ? "Unclear" : "Missing";
      lines.push(`${number}. [${statusLabel} - ${item.category}] ${item.question.trim()}`);
      number += 1;
    }
    lines.push("");
  }

  return lines.join("\n").trimEnd();
}

export function formatFullText(sections, deliverables, questions) {
  return `${formatBriefText(sections, deliverables)}\n\n${formatQuestionsText(questions)}`;
}

export async function copyTextToClipboard(text) {
  if (navigator.clipboard && typeof navigator.clipboard.writeText === "function") {
    await navigator.clipboard.writeText(text);
    return;
  }

  const textarea = document.createElement("textarea");
  textarea.value = text;
  textarea.setAttribute("readonly", "");
  textarea.style.position = "fixed";
  textarea.style.opacity = "0";
  document.body.appendChild(textarea);
  textarea.select();
  const copied = document.execCommand("copy");
  document.body.removeChild(textarea);
  if (!copied) {
    throw new Error("Copy failed. Please select and copy the text manually.");
  }
}
