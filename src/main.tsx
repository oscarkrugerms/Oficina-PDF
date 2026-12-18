import { useState } from "react";
import { createRoot } from "react-dom/client";
import {
  FileText,
  Files,
  Images,
  Shrink,
  Scissors,
  ShieldCheck,
  UploadCloud,
  ArrowUp,
  X,
  ArrowRight,
} from "lucide-react";
import { compress, imagesPdf, combine, markdown } from "./pdf";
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
  {
    icon: Shrink,
    title: "Comprimir PDF",
    hint: "Reduza o tamanho de digitalizações.",
    action: "Comprimir e baixar",
  },
  {
    icon: Images,
    title: "Imagens para PDF",
    hint: "Reúna JPG, PNG e WebP em um PDF.",
    action: "Criar e baixar PDF",
  },
];

function download(blob: Blob, name: string) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 60000);
}

function Tool({
  mode,
  busy,
  setBusy,
}: {
  mode: number;
  busy: boolean;
  setBusy: (v: boolean) => void;
}) {
  const [files, setFiles] = useState<File[]>([]);
  const [range, setRange] = useState("");

  const [message, setMessage] = useState("");
  const [preview, setPreview] = useState("");
  const images = mode === 4;
  const multi = mode === 1 || images;
  const [level, setLevel] = useState(1);
  const pattern = images ? /\.(jpe?g|png|webp)$/i : /\.pdf$/i;
  const name = files[0]?.name.replace(/\.pdf$/i, "");
  function update(list: File[]) {
    setMessage("");
    setPreview("");
    setFiles(list);
  }
  function add(list: FileList) {
    if (!list.length || busy) return;
    if (!multi && list.length > 1) return setMessage("Escolha apenas um PDF.");
    if ([...list].some((f) => !pattern.test(f.name)))
      return setMessage(
        images ? "Selecione JPG, PNG ou WebP." : "Selecione arquivos PDF.",
      );
    update(multi ? [...files, ...list] : [...list]);
  }
  async function run() {
    setBusy(true);
    setMessage("");
    try {
      if (images) {
        download(await imagesPdf(files), "imagens.pdf");
        setMessage("Download iniciado.");
      } else if (mode === 3) {
        const file = files[0];
        const result = await compress(file, level, setMessage);
        if (result.size >= file.size)
          return setMessage(
            "O resultado não ficou menor. Mantenha o original ou tente uma compressão mais forte.",
          );
        download(result, name + "-comprimido.pdf");
        const size = (n: number) => n.toLocaleString("pt-BR") + " bytes";
        setMessage(
          size(file.size) +
            " → " +
            size(result.size) +
            " • redução de " +
            ((1 - result.size / file.size) * 100).toFixed(1) +
            "%",
        );
      } else if (mode === 0) {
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
          : images
            ? "Não foi possível converter as imagens. Verifique os formatos e o tamanho."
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
          accept={images ? ".jpg,.jpeg,.png,.webp" : ".pdf"}
          multiple={multi}
          onChange={(e) => {
            add(e.target.files!);
            e.target.value = "";
          }}
        />
        <UploadCloud size={36} />
        <strong>
          {images
            ? "Adicionar imagens"
            : multi
              ? "Adicionar PDFs"
              : "Selecionar PDF"}
        </strong>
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
      {mode === 3 && (
        <label className="block mt-5">
          Compressão
          <select
            className="border p-2 rounded ml-3"
            value={level}
            onChange={(e) => setLevel(Number(e.target.value))}
          >
            <option value="0">Leve</option>
            <option value="1">Equilibrada</option>
            <option value="2">Forte</option>
          </select>
        </label>
      )}
      <p>
        {images
          ? "Uma imagem por página A4, com orientação automática e fundo branco. Use as setas para ordenar."
          : mode === 3
            ? "Para digitalizações. Converte cada página em imagem, com perda de qualidade, texto pesquisável, links, formulários e assinaturas digitais. Guarde o original e confira a legibilidade."
            : mode === 0
              ? "Para PDFs com texto selecionável. Imagens e tabelas podem perder informações."
              : "O novo PDF pode perder assinaturas digitais e formulários. Guarde os originais."}
      </p>
      {!preview && (
        <button
          className="primary"
          disabled={files.length < (mode === 1 ? 2 : 1) || busy}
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
  const [busy, setBusy] = useState(false);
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
              disabled={busy}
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
          <Tool busy={busy} setBusy={setBusy} key={mode} mode={mode} />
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
