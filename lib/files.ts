import { maxChars } from "./material";
export async function readMaterial(file: File) {
  if (file.size > 12 * 1024 * 1024)
    throw new Error("Please choose a file under 12 MB.");
  const ext = file.name.split(".").pop()?.toLowerCase();
  let text = "";
  if (ext === "pdf") {
    const { extractText } = await import("unpdf");
    const result = await extractText(new Uint8Array(await file.arrayBuffer()), {
      mergePages: false,
    });
    text = result.text.join("\n\n");
  } else if (ext === "docx") {
    const { unzipSync, strFromU8 } = await import("fflate");
    const entries = unzipSync(new Uint8Array(await file.arrayBuffer()), {
      filter: (e) =>
        e.name === "word/document.xml" && e.originalSize < 16000000,
    });
    if (entries["word/document.xml"]) {
      const doc = new DOMParser().parseFromString(
        strFromU8(entries["word/document.xml"]),
        "application/xml",
      );
      text = Array.from(
        doc.getElementsByTagNameNS("*", "p"),
        (p) => p.textContent,
      ).join("\n");
    }
  } else if (ext && ["txt", "md", "markdown"].includes(ext)) {
    text = await file.text();
  } else throw new Error("Use a TXT, Markdown, DOCX or PDF file.");
  text = text.replace(/\u0000/g, "").trim();
  if (!text || !/[\p{L}\p{N}]/u.test(text))
    throw new Error(
      "No readable text. For a scanned document, use a text version.",
    );
  if (text.length > maxChars)
    throw new Error(
      "Please split this material into parts under 80,000 characters.",
    );
  return text;
}
