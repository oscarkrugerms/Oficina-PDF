import test from "node:test";
import assert from "node:assert/strict";
import { pages, combine } from "../src/pdf.ts";
import { PDFDocument } from "pdf-lib";

test("intervalos, ordem e duplicatas", () => {
  assert.deepEqual(pages("4, 1-3, 2", 4), [3, 0, 1, 2]);
  for (const invalid of ["", "0", "5", "2-1", "3,", "a"])
    assert.throws(() => pages(invalid, 4));
});
test("união e extração preservam a ordem das páginas", async () => {
  const doc = await PDFDocument.create();
  for (const width of [100, 200]) doc.addPage([width, 300]);
  const file = new Blob([await doc.save()]);
  const merged = await combine([file, file]);
  const selected = await combine([merged], "4,1");
  const result = await PDFDocument.load(await selected.arrayBuffer());
  assert.deepEqual(
    result.getPages().map((p) => p.getWidth()),
    [200, 100],
  );
});
