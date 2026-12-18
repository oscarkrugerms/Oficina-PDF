import { PDFDocument } from "pdf-lib";

export function pages(input: string, total: number) {
  const result = new Set<number>();
  for (const part of input.split(",")) {
    const match = /^(\d+)(?:\s*-\s*(\d+))?$/.exec(part.trim());
    const start = Number(match?.[1]);
    const end = Number(match?.[2] ?? start);
    if (!start || end < start || end > total) {
      throw Error(`Informe páginas entre 1 e ${total}. Exemplo: 1-3, 5`);
    }
    for (let i = start; i <= end; i++) result.add(i - 1);
  }
  return [...result];
}

export async function combine(files: Blob[], selection?: string) {
  const output = await PDFDocument.create();
  for (const file of files) {
    const source = await PDFDocument.load(await file.arrayBuffer());
    const indices =
      selection === undefined
        ? source.getPageIndices()
        : pages(selection, source.getPageCount());
    for (const page of await output.copyPages(source, indices))
      output.addPage(page);
  }
  return new Blob([new Uint8Array(await output.save())], {
    type: "application/pdf",
  });
}

export async function markdown(file: File) {
  const pdf = await import("pdfjs-dist");
  const worker = await import("pdfjs-dist/build/pdf.worker.min.mjs?url");
  pdf.GlobalWorkerOptions.workerSrc = worker.default;
  const task = pdf.getDocument({ data: await file.arrayBuffer() });
  const lines = ["# " + file.name.replace(/[\r\n]/g, " ")];
  let blank = 0;
  try {
    const doc = await task.promise;
    for (let i = 1; i <= doc.numPages; i++) {
      const page = await doc.getPage(i);
      const { items } = await page.getTextContent();
      let body = "";
      for (const item of items) {
        if ("str" in item) body += item.str + (item.hasEOL ? "\n" : " ");
      }
      if (!body.trim()) blank++;
      lines.push(
        "## Página " + i,
        body.trim() || "[Sem texto extraível. Verifique o original.]",
      );
      page.cleanup();
    }
    return { text: lines.join("\n\n") + "\n", blank };
  } finally {
    await task.destroy();
  }
}
