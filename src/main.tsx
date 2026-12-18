import { useState } from "react";
import { createRoot } from "react-dom/client";
import {
  FileText,
  Files,
  Scissors,
  ShieldCheck,
  UploadCloud,
  ArrowUp,
  X,
  ArrowRight,
} from "lucide-react";
import { combine, markdown } from "./pdf";
import "./style.css";

const modes = [
  {
    icon: FileText,
    title: "PDF para Markdown",
    hint: "Extraia o texto com referências por página.",
    action: "Converter em Markdown",
  },
  {
    icon: Files,
    title: "Unir PDFs",
    hint: "Combine documentos na ordem desejada.",
    action: "Unir e baixar",
  },
  {
    icon: Scissors,
    title: "Extrair páginas",
    hint: "Crie um PDF com as páginas escolhidas.",
    action: "Extrair e baixar",
  },
];

function download(blob: Blob, name: string) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 60000);
}

function Tool({ mode }: { mode: number }) {
  const [files, setFiles] = useState<File[]>([]);
  const [range, setRange] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [preview, setPreview] = useState("");
  const multi = mode === 1;
  const name = files[0]?.name.replace(/\.pdf$/i, "");
  function update(list: File[]) {
    setMessage("");
    setPreview("");
    setFiles(list);
  }
  function add(list: FileList) {
    if (!list.length || busy) return;
    if (!multi && list.length > 1) return setMessage("Escolha apenas um PDF.");
    if ([...list].some((f) => !/\.pdf$/i.test(f.name)))
      return setMessage("Selecione arquivos PDF.");
    update(multi ? [...files, ...list] : [...list]);
  }
  async function run() {
    setBusy(true);
    setMessage("");
    try {
      if (mode === 0) {
        const { text, blank } = await markdown(files[0]);
        setPreview(text);
        setMessage(
          blank
            ? `Páginas sem texto extraível: ${blank}. Pode ser necessário usar OCR.`
            : "Confira o texto e a ordem de leitura antes de usar.",
        );
      } else {
        download(
          await combine(files, multi ? undefined : range),
          multi ? "uniao.pdf" : name + "-paginas.pdf",
        );
        setMessage("Download iniciado.");
      }
    } catch (e) {
      setMessage(
        e instanceof Error && e.message.startsWith("Informe páginas")
          ? e.message
          : "Não foi possível ler o PDF. Verifique se está íntegro e sem senha.",
      );
    } finally {
      setBusy(false);
    }
  }
  return (
    <fieldset disabled={busy}>
      <label
        className="drop"
        onDragOver={(e) => e.preventDefault()}
        onDrop={(e) => {
          e.preventDefault();
          add(e.dataTransfer.files);
        }}
      >
        <input
          className="sr-only"
          type="file"
          accept=".pdf"
          multiple={multi}
          onChange={(e) => {
            add(e.target.files!);
            e.target.value = "";
          }}
        />
        <UploadCloud size={36} />
        <strong>{multi ? "Adicionar PDFs" : "Selecionar PDF"}</strong>
        <span>ou arraste {multi ? "os arquivos" : "o arquivo"} para cá</span>
      </label>
      {files.map((f, i) => (
        <div className="row" key={i}>
          <span className="truncate flex-1">
            {i + 1}. {f.name}
          </span>
          {i > 0 && (
            <button
              aria-label={"Subir " + f.name}
              onClick={() => {
                const next = [...files];
                next.splice(i, 1);
                next.splice(i - 1, 0, f);
                update(next);
              }}
            >
              <ArrowUp />
            </button>
          )}
          <button
            aria-label={"Remover " + f.name}
            onClick={() => update(files.filter((_, j) => i !== j))}
          >
            <X />
          </button>
        </div>
      ))}
      {mode === 2 && (
        <label className="block mt-5">
          Páginas na ordem desejada, sem repetição
          <input
            className="block border rounded p-2 w-full mt-2"
            placeholder="Ex. 1-3, 5"
            value={range}
            onChange={(e) => setRange(e.target.value)}
          />
        </label>
      )}
      <p>
        {mode === 0
          ? "Para PDFs com texto selecionável. Imagens e tabelas podem perder informações."
          : "O novo PDF pode perder assinaturas digitais e formulários. Guarde os originais."}
      </p>
      {!preview && (
        <button
          className="primary"
          disabled={files.length < (multi ? 2 : 1) || busy}
          onClick={run}
        >
          {busy ? "Processando…" : modes[mode].action}
          <ArrowRight size={18} />
        </button>
      )}
      <div role="status">{message}</div>
      {preview && (
        <>
          <textarea
            className="w-full my-4 border p-3 rounded h-60 font-mono text-sm"
            aria-label="Prévia Markdown"
            readOnly
            value={preview}
          />
          <button
            className="primary"
            onClick={() =>
              download(
                new Blob([preview], { type: "text/markdown" }),
                name + ".md",
              )
            }
          >
            Baixar Markdown
          </button>
        </>
      )}
    </fieldset>
  );
}

function App() {
  const [mode, setMode] = useState(0);
  return (
    <>
      <header>
        <div>
          <img width="36" src="./icon.svg" alt="" />
          Oficina PDF
          <small>
            <ShieldCheck size={18} /> Processamento local
          </small>
        </div>
      </header>
      <main>
        <h1>Ferramentas de PDF</h1>
        <div className="grid md:grid-cols-3 gap-3">
          {modes.map(({ title, hint, icon: Icon }, i) => (
            <button
              key={title}
              className="card"
              aria-pressed={mode === i}
              onClick={() => setMode(i)}
            >
              <Icon />
              <strong>{title}</strong>
              <span>{hint}</span>
            </button>
          ))}
        </div>
        <section>
          <Tool key={mode} mode={mode} />
        </section>
        <footer>
          Seus arquivos ficam neste dispositivo. Trocar de ferramenta limpa a
          seleção.
        </footer>
      </main>
    </>
  );
}
createRoot(document.getElementById("root")!).render(<App />);
