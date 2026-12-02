"use client";

import { ChartFigure, ComputeChart } from "./charts";
import { type ReactNode, useEffect, useState } from "react";
import { D, type Lang, LANGS, usd } from "@/lib/data";
import { T, TB } from "./i18n";
import { Icon, type IconName } from "./icons";
import { Card, Ext, Pill, Section, Sub } from "./ui";

const L = D.project.links;

/* ================================================================== 5. samples */

export function Samples() {
  const [lang, setLang] = useState<Lang>("en");
  const [i, setI] = useState(0);
  useEffect(() => {
    if (document.documentElement.getAttribute("data-lang") === "ja") setLang("ja");
  }, []);
  const list = D.samples[lang === "ja" ? "jp" : "en"] as {
    prompt_id: string;
    genres: string[];
    title: string;
    format: string;
    passage: string | null;
    text: string;
    translation_en?: string;
  }[];
  const s = list[Math.min(i, list.length - 1)];
  const gname = (g: string) => D.project.genres.find((x: { ja: string }) => x.ja === g)?.en_prompt ?? g;
  const fname = (f: string) => D.project.formats.find((x: { ja: string }) => x.ja === f)?.en ?? f;
  return (
    <Section
      id="samples"
      n="5"
      title={<T en="Samples" ja="出力例" />}
      lede={
        <TB
          en={
            <p>
              Seed-0 outputs of the released models on held-out prompts, one random pick per format (seeded), not chosen for quality.
              The Japanese samples come with an English translation that keeps the model&apos;s slips. To write your own, use the{" "}
              <Ext href={L.space}>demo</Ext>.
            </p>
          }
          ja={
            <p>
              公開モデルの未使用プロンプトに対するシード0の出力です。形式ごとにシード固定で無作為に選び、品質では選んでいません。日本語の例には、モデルの誤りを残したままの英訳を付けています。自分で試すには
              <Ext href={L.space}>デモ</Ext>をどうぞ。
            </p>
          }
        />
      }
    >
      <div className="flex flex-wrap items-center gap-3">
        <div role="tablist" aria-label="Model language" className="inline-flex rounded-md border border-line bg-surface p-1 text-sm">
          {LANGS.map((l) => (
            <button
              key={l.id}
              role="tab"
              aria-selected={lang === l.id}
              onClick={() => {
                setLang(l.id);
                setI(0);
              }}
              className={`btn-fx rounded-md px-3.5 py-1 ${lang === l.id ? "bg-accent text-paper" : "text-ink-2 hover:text-ink"}`}
            >
              {l.label}
            </button>
          ))}
        </div>
        <div className="flex flex-wrap gap-2">
          {list.map((x, k) => (
            <button
              key={x.prompt_id}
              onClick={() => setI(k)}
              className={`btn-fx num rounded-md border px-3 py-1 text-xs ${k === i ? "border-accent text-accent" : "border-line text-ink-2 hover:text-ink"}`}
            >
              {fname(x.format)} <span className="text-muted">{x.prompt_id.split("-").pop()}</span>
            </button>
          ))}
        </div>
      </div>
      <article className="flex h-[34rem] flex-col rounded-sm border border-line bg-surface">
        <div className="flex min-h-0 min-w-0 flex-1 flex-col gap-4 p-6 sm:p-8">
          <header className="flex flex-col gap-2">
            <h3 className="font-serif text-xl font-bold leading-snug sm:text-2xl" lang={lang}>
              {s.title}
            </h3>
            <div className="flex flex-wrap gap-2">
              {s.genres.map((g) => (
                <Pill key={g}>{lang === "ja" ? `${g} / ${gname(g)}` : gname(g)}</Pill>
              ))}
              <Pill tone="gold">{lang === "ja" ? `${s.format} / ${fname(s.format)}` : fname(s.format)}</Pill>
            </div>
          </header>
          {s.passage && (
            <details className="rounded-md bg-wash p-3 text-sm text-ink-2">
              <summary className="cursor-pointer text-muted">
                <T en="Passage given to continue" ja="続きを書くための本文" mix="side" />
              </summary>
              <p className="mt-2 whitespace-pre-line">{s.passage}</p>
            </details>
          )}
          <div className={`grid min-h-0 flex-1 gap-8 overflow-y-auto overscroll-contain thin-scroll border-t border-line pt-5 pr-2 ${lang === "ja" && s.translation_en ? "xl:grid-cols-2" : ""}`}>
            <div className={`min-w-0 max-w-[68ch] whitespace-pre-line font-serif text-[1.02rem] leading-8 text-ink ${lang === "en" ? "dropcap" : ""}`} lang={lang}>
              {s.text}
            </div>
            {lang === "ja" && s.translation_en && (
              <div className="min-w-0 border-t border-line pt-6 xl:border-l xl:border-t-0 xl:pl-8 xl:pt-0">
                <p className="mb-3 text-sm text-muted">
                  <T en="English translation" ja="英訳" mix="side" />
                </p>
                <div className="whitespace-pre-line text-[0.95rem] leading-7 text-ink-2" lang="en">
                  {s.translation_en}
                </div>
              </div>
            )}
          </div>
        </div>
      </article>
    </Section>
  );
}

/* ================================================================== 6. links, usage, compute, limitations */

type Row = { en: string; ja: string; links: [string, string][] };

/** One card per platform; each row is a label followed by compact link chips. */
function PlatformCard({ name, icon, host, en, ja, rows, className = "" }: { name: string; icon: IconName; host: string; en: string; ja: string; rows: Row[]; className?: string }) {
  return (
    <Card className={`flex flex-col gap-4 ${className}`}>
      <div className="flex flex-col gap-1">
        <div className="flex flex-wrap items-baseline justify-between gap-x-3">
          <h3 className="flex items-center gap-2 text-lg font-semibold tracking-tight">
            <Icon name={icon} size={18} className="text-accent" />
            {name}
          </h3>
          <span className="num text-xs text-muted">{host}</span>
        </div>
        <p className="text-sm text-ink-2">
          <T en={en} ja={ja} />
        </p>
      </div>
      <dl className="flex flex-col gap-2.5 border-t border-line pt-4">
        {rows.map((r) => (
          <div key={r.en} className="grid grid-cols-[5.5rem_minmax(0,1fr)] items-start gap-3">
            <dt className="pt-0.5 text-sm text-muted">
              <T en={r.en} ja={r.ja} mix="en" />
            </dt>
            <dd className="flex flex-wrap gap-1.5">
              {r.links.map(([label, href]) => (
                <a
                  key={href}
                  href={href}
                  target="_blank"
                  rel="noreferrer"
                  className="btn-fx rounded-md border border-line px-2.5 py-0.5 text-xs text-ink-2 hover:text-accent"
                >
                  {label}
                </a>
              ))}
            </dd>
          </div>
        ))}
      </dl>
    </Card>
  );
}

/** A code block with a small header: its label and a copy button. */
function CodeBlock({ label, code }: { label: ReactNode; code: string }) {
  const [state, setState] = useState<"idle" | "copied" | "failed">("idle");
  const copy = async () => {
    let ok = false;
    try {
      await navigator.clipboard.writeText(code);
      ok = true;
    } catch {
      // Clipboard API blocked (insecure context, permissions, older browsers): fall back to a hidden textarea.
      try {
        const ta = document.createElement("textarea");
        ta.value = code;
        ta.setAttribute("readonly", "");
        ta.style.position = "fixed";
        ta.style.opacity = "0";
        document.body.appendChild(ta);
        ta.select();
        ok = document.execCommand("copy");
        ta.remove();
      } catch {
        ok = false;
      }
    }
    setState(ok ? "copied" : "failed");
    setTimeout(() => setState("idle"), ok ? 1600 : 4000);
  };
  const copied = state === "copied";
  return (
    <div className="flex min-w-0 flex-col overflow-hidden rounded-sm border border-line bg-wash">
      <div className="flex items-center justify-between gap-3 border-b border-line bg-surface px-3 py-1.5">
        <span className="text-xs text-muted">{label}</span>
        <button
          type="button"
          onClick={copy}
          aria-label="Copy code"
          className="btn-fx inline-flex items-center gap-1.5 rounded-md border border-line px-2 py-0.5 text-xs text-ink-2 hover:text-accent"
        >
          <Icon name={copied ? "check" : "copy"} size={13} className={copied ? "text-accent" : ""} />
          {copied ? <T en="Copied" ja="コピー済み" mix="en" /> : <T en="Copy" ja="コピー" mix="en" />}
        </button>
      </div>
      {state === "failed" && (
        <p role="alert" className="border-b border-line bg-gold-soft px-3 py-1.5 text-xs text-gold-ink">
          <T en="Couldn't copy here. Select the text and copy it with Ctrl+C (⌘C on a Mac)." ja="コピーできませんでした。テキストを選択して Ctrl+C（Mac は ⌘C）でコピーしてください。" mix="en" />
        </p>
      )}
      <pre className="num thin-scroll overflow-x-auto p-4 text-xs leading-relaxed text-ink-2">{code}</pre>
    </div>
  );
}

const BIBTEX = `@misc{kumar2026kitsunetales,
  title  = {Kitsune Tales: Fantasy Light-Novel Fine-Tunes
            of Gemma 4 E4B in Japanese and English},
  author = {Kumar, Ashish},
  year   = {2026},
  url    = {${L.github}}
}`;

const TRANSFORMERS = `from transformers import AutoModelForCausalLM, AutoTokenizer

repo = "${L.models.en.merged.replace("https://huggingface.co/", "")}"
tok = AutoTokenizer.from_pretrained(repo)
model = AutoModelForCausalLM.from_pretrained(
    repo, torch_dtype="bfloat16", device_map="auto")

messages = [
    {"role": "system", "content": SYSTEM_PROMPT},  # in the model card
    {"role": "user", "content": "Genres: Slow Life, High Fantasy\\n"
        "Title: A Kicked-Out Summoner Wants a Quiet Life in the Frontier\\n"
        "Format: synopsis"},
]
ids = tok.apply_chat_template(messages, add_generation_prompt=True,
                              return_tensors="pt").to(model.device)
out = model.generate(ids, max_new_tokens=700, do_sample=True,
                     temperature=0.8, top_p=0.95, repetition_penalty=1.05)
print(tok.decode(out[0, ids.shape[1]:], skip_special_tokens=True))`;

const LLAMA_CPP = `llama-cli -m Kitsune-Tales-E4B-EN-Q4_K_M.gguf -st \\
  --temp 0.8 --top-p 0.95 -n 700 -p \\
'<|turn>system
You write original, general-audience fantasy light novels ...<turn|>
<|turn>user
Genres: Magical Girl
Title: Magical Girl Lumina Is Late Again Today
Format: synopsis<turn|>
<|turn>model
'`;

export function Resources() {
  const platforms = [
    {
      name: "Hugging Face",
      icon: "hf" as IconName,
      host: "hf.co/whoashish115",
      en: "Weights, GGUF files, adapters, datasets and the demo.",
      ja: "重み・GGUF・アダプタ・データセット・デモ。",
      rows: [
        { en: "Japanese", ja: "日本語", links: [["Model", L.models.jp.merged], ["GGUF", L.models.jp.gguf], ["LoRA", L.models.jp.lora], ["Dataset", L.datasets.jp]] },
        { en: "English", ja: "英語", links: [["Model", L.models.en.merged], ["GGUF", L.models.en.gguf], ["LoRA", L.models.en.lora], ["Dataset", L.datasets.en]] },
        { en: "Demo", ja: "デモ", links: [["Space", L.space]] },
      ] as Row[],
    },
    {
      name: "GitHub",
      icon: "github" as IconName,
      host: "github.com/whoashish115",
      en: "Pipeline, training, evaluation, the report and this site.",
      ja: "パイプライン・学習・評価・レポート・本サイト。",
      rows: [
        { en: "Code", ja: "コード", links: [["kitsune-tales-qwen", L.github]] },
        { en: "Report", ja: "レポート", links: [["REPORT.md", `${L.github}/blob/main/REPORT.md`]] },
        { en: "Site", ja: "サイト", links: [["kitsune-tales-qwen-site", L.site_repo]] },
      ] as Row[],
    },
    {
      name: "Weights & Biases",
      icon: "wandb" as IconName,
      host: "wandb.ai/whoashish115-base",
      en: "Trainer logs and system metrics for every run.",
      ja: "全実行の学習ログとシステム指標。",
      rows: [{ en: "Runs", ja: "実行", links: [["kitsune-tales", L.wandb]] }] as Row[],
    },
  ];
  const limits: [string, string, string, string][] = [
    ["No human evaluation", "人手評価なし", "Quality rests on rule-based metrics and one LLM judge whose full-output verdicts are confounded by length.", "品質の評価はルールベースの指標と1つの LLM 評価に依拠し、出力全体での判定は長さに交絡しています。"],
    ["Synthetic-data ceiling", "合成データの上限", "Everything was learned from two larger models, including their clichés; the Japanese models lose clearly to the 35B teacher.", "学習内容はすべて2つの大型モデル由来で、その常套句も含みます。日本語モデルは35Bの教師に明確に及びません。"],
    ["Lexicon-based safety", "語彙ベースの安全性評価", "Filters miss paraphrases and flag idioms; hateful framing that avoids listed terms is undercounted.", "フィルタは言い換えを見逃し慣用句を誤検出します。リスト外の語によるヘイト表現は過小評価されます。"],
    ["Japanese model without DPO", "日本語モデルは DPO なし", "The Japanese release is SFT only; DPO with safety pairs was validated in English and not rerun for Japanese.", "日本語の公開モデルは SFT のみ。安全ペア付き DPO は英語で検証し、日本語では再実行していません。"],
  ];
  return (
    <Section id="resources" n="6" title={<T en="Resources" ja="リソース" />}>
      <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-[1.35fr_1fr_1fr]">
        {platforms.map((p, i) => (
          <PlatformCard key={p.name} {...p} className={i === 0 ? "md:col-span-2 lg:col-span-1" : ""} />
        ))}
      </div>
      <p className="-mt-6 text-xs text-muted">
        <T
          en="Everything is Apache-2.0: the base model, the generators, the code, the adapters, the merged weights and the datasets."
          ja="ベースモデル・生成モデル・コード・アダプタ・マージ済み重み・データセットはすべて Apache-2.0 です。"
        />
      </p>
      <Sub n="6.1" title={<T en="Run it" ja="使い方" />} />
      <div className="grid gap-6 lg:grid-cols-2">
        <CodeBlock label="Python · Transformers" code={TRANSFORMERS} />
        <CodeBlock label={<T en="Shell · llama.cpp, 4-bit GGUF on CPU" ja="シェル · llama.cpp（4ビット GGUF、CPU）" mix="en" />} code={LLAMA_CPP} />
      </div>
      <Sub n="6.2" title={<T en="Compute" ja="計算資源" />}>
        <T
          en={`All jobs ran on rented cloud GPUs: H100s for generation, training and judging, CPUs for data processing. Before each GPU job, a budget guard compared the billed total plus 1.25 times the job's estimate with a fixed limit. Total billed: ${usd(D.budget.total_billed)}.`}
          ja={`全ジョブをクラウド GPU で実行しました（生成・学習・評価は H100、データ処理は CPU）。GPU ジョブの起動前ごとに、請求額とジョブ見積もりの1.25倍の合計を固定の上限と比較しています。総請求額：${usd(D.budget.total_billed)}。`}
        />
      </Sub>
      <ChartFigure n={8} caption={<T en="Measured cost by phase from the per-job ledger." ja="ジョブ台帳から集計したフェーズ別の費用。" />}>
        <ComputeChart />
      </ChartFigure>
      <Sub n="6.3" title={<T en="Limitations" ja="限界" />} />
      <dl className="grid gap-x-10 gap-y-5 sm:grid-cols-2">
        {limits.map(([h, hj, d, dj]) => (
          <div key={h} className="flex flex-col gap-1 border-t border-line pt-3">
            <dt className="font-semibold text-ink">
              <T en={h} ja={hj} mix="side" />
            </dt>
            <dd className="text-sm text-ink-2">
              <T en={d} ja={dj} />
            </dd>
          </div>
        ))}
      </dl>
      <Sub n="6.4" title={<T en="Citation" ja="引用" />} />
      <CodeBlock label="BibTeX" code={BIBTEX} />
    </Section>
  );
}

export function Footer() {
  return (
    <footer className="border-t border-line">
      <p className="mx-auto max-w-[82rem] border-x border-line px-5 py-8 text-sm text-ink-2 sm:px-8">
        <span className="font-semibold text-ink">Kitsune Tales</span> · <Ext href={L.author.github}>Ashish Kumar</Ext> · <Ext href={`${L.site_repo}/blob/main/LICENSE`}>Apache-2.0</Ext> · 2026
      </p>
    </footer>
  );
}
