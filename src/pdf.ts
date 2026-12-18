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

export async function openPdf(file: File) {
  const pdf = await import("pdfjs-dist");
  const worker = await import("pdfjs-dist/build/pdf.worker.min.mjs?url");
  pdf.GlobalWorkerOptions.workerSrc = worker.default;
  return pdf.getDocument({ data: await file.arrayBuffer() });
}
export async function markdown(file: File) {
  const task = await openPdf(file);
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

async function addRaster(
  doc: PDFDocument,
  canvas: HTMLCanvasElement,
  w: number,
  h: number,
  quality: number,
) {
  const blob = await new Promise<Blob | null>((resolve) =>
    canvas.toBlob(resolve, "image/jpeg", quality),
  );
  if (!blob) throw Error("JPEG");
  const img = await doc.embedJpg(await blob.arrayBuffer());
  const scale = Math.min(w / img.width, h / img.height);
  const width = img.width * scale,
    height = img.height * scale;
  doc
    .addPage([w, h])
    .drawImage(img, { x: (w - width) / 2, y: (h - height) / 2, width, height });
  canvas.width = 0;
}

async function save(doc: PDFDocument) {
  return new Blob([new Uint8Array(await doc.save())], {
    type: "application/pdf",
  });
}

export async function imagesPdf(files: File[]) {
  const doc = await PDFDocument.create();
  for (const file of files) {
    const img = await createImageBitmap(file);
    const canvas = document.createElement("canvas");
    const scale = Math.min(1, 3508 / Math.max(img.width, img.height));
    canvas.width = Math.max(1, Math.round(img.width * scale));
    canvas.height = Math.max(1, Math.round(img.height * scale));
    const ctx = canvas.getContext("2d")!;
    ctx.fillStyle = "white";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    img.close();
    const wide = canvas.width > canvas.height;
    await addRaster(doc, canvas, wide ? 842 : 595, wide ? 595 : 842, 0.94);
  }
  return save(doc);
}

export async function compress(
  file: File,
  level: number,
  progress: (s: string) => void,
) {
  const task = await openPdf(file);
  try {
    const input = await task.promise;
    const output = await PDFDocument.create();
    for (let i = 1; i <= input.numPages; i++) {
      progress(`Processando página ${i} de ${input.numPages}…`);
      const page = await input.getPage(i);
      const { width, height } = page.getViewport({ scale: 1 });
      const scale = Math.min(
        [180, 140, 96][level] / 72,
        4096 / Math.max(width, height),
      );
      const viewport = page.getViewport({ scale });
      const canvas = document.createElement("canvas");
      canvas.width = Math.ceil(viewport.width);
      canvas.height = Math.ceil(viewport.height);
      await page.render({ canvas, viewport }).promise;
      await addRaster(output, canvas, width, height, [0.87, 0.72, 0.5][level]);
      page.cleanup();
    }
    return await save(output);
  } finally {
    await task.destroy();
  }
}
