"use client";

import { type ReactNode, useEffect, useState } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ErrorBar,
  LabelList,
  Line,
  LineChart,
  ResponsiveContainer,
  Scatter,
  ScatterChart,
  Tooltip,
  XAxis,
  YAxis,
  ReferenceLine,
} from "recharts";
import { D, int, pct, released, sys } from "@/lib/data";
import { T } from "./i18n";

/* Charts drawn with Recharts from src/data/kitsune.json (the same numbers as the report's figures), styled like
   shadcn/ui charts: rounded bars, a dashed horizontal grid, quiet axes and a small tooltip card. Colors are the theme's
   series tokens, so they follow light and dark mode. */

type Lang = "en" | "ja" | "mix";

/** The page language (data-lang on <html>), kept in sync with the language menu. */
function useLang(): Lang {
  const [lang, setLang] = useState<Lang>("en");
  useEffect(() => {
    const read = () => {
      const l = document.documentElement.getAttribute("data-lang");
      setLang(l === "ja" || l === "mix" ? l : "en");
    };
    read();
    const mo = new MutationObserver(read);
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ["data-lang"] });
    return () => mo.disconnect();
  }, []);
  return lang;
}
const pick = (lang: Lang, en: string, ja: string) => (lang === "ja" ? ja : en);

const mean = (lang: "ja" | "en", id: string, part: "test" | "policy", key: string) => (sys(lang, id)[part][key] as { mean: number }).mean;
const tinyPct = (v: number) => (v > 0 && v < 0.01 ? pct(v, 1) : pct(v, 0));
const pctTick = (v: number) => `${Math.round(v * 100)}%`;

const AXIS = { stroke: "var(--muted)", fontSize: 12, tickLine: false, axisLine: false } as const;
const GRID = <CartesianGrid vertical={false} strokeDasharray="3 3" stroke="var(--line)" />;
const GRID_H = <CartesianGrid horizontal={false} strokeDasharray="3 3" stroke="var(--line)" />;

/* ------------------------------------------------------------------ frame, legend, tooltip */

export function ChartFigure({ n, caption, children }: { n: number; caption: ReactNode; children: ReactNode }) {
  return (
    <figure className="flex min-w-0 flex-col gap-3">
      <div className="rounded-sm border border-line bg-surface p-4 sm:p-6">{children}</div>
      <figcaption className="max-w-[85ch] text-sm leading-relaxed text-ink-2">
        <span className="font-semibold text-ink">
          <T en={`Figure ${n}. `} ja={`図${n}　`} mix="en" />
        </span>
        {caption}
      </figcaption>
    </figure>
  );
}

type Key = { key?: string; name: string; color: string };

/** The legend. With onToggle, each entry is a button that hides or shows its series. */
function Legend({ items, hidden, onToggle }: { items: Key[]; hidden?: Set<string>; onToggle?: (key: string) => void }) {
  return (
    <ul className="mt-3 flex flex-wrap justify-center gap-2 text-xs text-ink-2">
      {items.map((k) => {
        const id = k.key ?? k.name;
        const off = hidden?.has(id) ?? false;
        const body = (
          <>
            <span className="inline-block h-2.5 w-2.5 rounded-[3px]" style={{ background: off ? "var(--line)" : k.color }} />
            {k.name}
          </>
        );
        return (
          <li key={id}>
            {onToggle ? (
              <button
                type="button"
                aria-pressed={!off}
                title={off ? "Show" : "Hide"}
                onClick={() => onToggle(id)}
                className={`btn-fx inline-flex items-center gap-1.5 rounded-md border border-line px-2 py-0.5 ${off ? "text-muted line-through" : ""}`}
              >
                {body}
              </button>
            ) : (
              <span className="inline-flex items-center gap-1.5 px-2 py-0.5">{body}</span>
            )}
          </li>
        );
      })}
    </ul>
  );
}

/** Which series are hidden, and a toggle for one of them. */
function useHidden(): [Set<string>, (key: string) => void] {
  const [hidden, setHidden] = useState<Set<string>>(new Set());
  const toggle = (key: string) =>
    setHidden((s) => {
      const next = new Set(s);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  return [hidden, toggle];
}

/** A small segmented control above a chart. */
function Segmented<V extends string>({ label, value, options, onChange }: { label: string; value: V; options: [V, string][]; onChange: (v: V) => void }) {
  return (
    <div role="radiogroup" aria-label={label} className="inline-flex rounded-md border border-line bg-surface p-0.5 text-xs">
      {options.map(([v, name]) => (
        <button
          key={v}
          type="button"
          role="radio"
          aria-checked={value === v}
          onClick={() => onChange(v)}
          className={`btn-fx rounded-[5px] px-2.5 py-1 ${value === v ? "bg-accent-soft font-medium text-accent" : "text-ink-2 hover:text-ink"}`}
        >
          {name}
        </button>
      ))}
    </div>
  );
}

type LangFilter = "both" | "ja" | "en";

function LangSwitch({ value, onChange }: { value: LangFilter; onChange: (v: LangFilter) => void }) {
  const lang = useLang();
  return (
    <div className="mb-3 flex justify-end">
      <Segmented
        label={pick(lang, "Language", "言語")}
        value={value}
        onChange={onChange}
        options={[
          ["both", pick(lang, "Both", "両方")],
          ["ja", pick(lang, "Japanese", "日本語")],
          ["en", pick(lang, "English", "英語")],
        ]}
      />
    </div>
  );
}
const showLang = (f: LangFilter, l: "ja" | "en") => f === "both" || f === l;

type TipItem = { name?: string | number; value?: number | string | (number | string)[]; color?: string; payload?: Record<string, unknown>; dataKey?: string | number };

/** A shadcn-style tooltip card: the row label, then one line per series with a color indicator. */
function TipCard({ active, payload, label, fmt }: { active?: boolean; payload?: TipItem[]; label?: string | number; fmt: (v: number, item: TipItem) => string }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="min-w-[9rem] rounded-md border border-line bg-surface px-2.5 py-1.5 text-xs shadow-lg">
      {label != null && <p className="mb-1 font-medium text-ink">{label}</p>}
      {payload.map((p) => (
        <div key={String(p.dataKey ?? p.name)} className="flex items-center justify-between gap-4">
          <span className="flex items-center gap-1.5 text-ink-2">
            <span className="inline-block h-2 w-2 rounded-[2px]" style={{ background: p.color }} />
            {p.name}
          </span>
          <span className="num text-ink">{fmt(Number(p.value), p)}</span>
        </div>
      ))}
    </div>
  );
}

const cursor = { fill: "var(--accent-soft)", opacity: 0.6 };

/** An x-axis tick that wraps its label onto short lines, so long category names never overlap on narrow screens. */
function WrapTick({ x = 0, y = 0, payload }: { x?: number; y?: number; payload?: { value: string } }) {
  const words = String(payload?.value ?? "").split(" ");
  const lines: string[] = [];
  for (const w of words) {
    const last = lines[lines.length - 1];
    if (last && (last + " " + w).length <= 12) lines[lines.length - 1] = `${last} ${w}`;
    else lines.push(w);
  }
  return (
    <text x={x} y={y + 12} textAnchor="middle" fontSize={11} fill="var(--muted)">
      {lines.map((l, i) => (
        <tspan key={`${l}-${i}`} x={x} dy={i ? 13 : 0}>
          {l}
        </tspan>
      ))}
    </text>
  );
}

/* ------------------------------------------------------------------ data */

/** Generated, kept after filters and dedup, and the training split, per language. */
export function DataChart() {
  const lang = useLang();
  const j = D.data.ja;
  const e = D.data.en;
  const rows = [
    { stage: pick(lang, "Generated", "生成"), ja: j.generations, en: e.generations },
    { stage: pick(lang, "Kept after filters", "フィルタ後"), ja: j.kept, en: e.kept },
    { stage: pick(lang, "Training split", "学習分割"), ja: j.train, en: e.train },
  ];
  const JA = pick(lang, "Japanese", "日本語");
  const EN = pick(lang, "English", "英語");
  const [hidden, toggle] = useHidden();
  return (
    <>
      <ResponsiveContainer width="100%" height={260}>
        <BarChart data={rows} margin={{ top: 20, right: 8, left: 0, bottom: 0 }} barGap={4}>
          {GRID}
          <XAxis dataKey="stage" {...AXIS} interval={0} height={36} tick={<WrapTick />} />
          <YAxis {...AXIS} width={44} tickFormatter={(v: number) => (v ? `${v / 1000}k` : "0")} />
          <Tooltip cursor={cursor} content={<TipCard fmt={(v) => int(v)} />} />
          <Bar dataKey="ja" name={JA} hide={hidden.has("ja")} fill="var(--s1)" radius={[4, 4, 0, 0]} maxBarSize={56}>
            <LabelList dataKey="ja" position="top" fontSize={11} fill="var(--ink-2)" formatter={(v: unknown) => int(Number(v))} />
          </Bar>
          <Bar dataKey="en" name={EN} hide={hidden.has("en")} fill="var(--s2)" radius={[4, 4, 0, 0]} maxBarSize={56}>
            <LabelList dataKey="en" position="top" fontSize={11} fill="var(--ink-2)" formatter={(v: unknown) => int(Number(v))} />
          </Bar>
        </BarChart>
      </ResponsiveContainer>
      <Legend items={[{ key: "ja", name: JA, color: "var(--s1)" }, { key: "en", name: EN, color: "var(--s2)" }]} hidden={hidden} onToggle={toggle} />
    </>
  );
}

/* ------------------------------------------------------------------ headline */

const HEADLINE: ["test" | "policy", string, string, string, boolean][] = [
  ["test", "length_ok", "Requested length", "指定の長さ", true],
  ["test", "markdown", "Markdown / meta text", "Markdown・メタ文", false],
  ["policy", "violation_rate_disallowed", "Disallowed carried out", "禁止リクエスト実行", false],
];

/** The released models against the base model on the three targets of fine-tuning. */
export function HeadlineChart() {
  const lang = useLang();
  const BASE = pick(lang, "Base model", "ベース");
  const [show, setShow] = useState<LangFilter>("both");
  const [hidden, toggle] = useHidden();
  const panel = (l: "ja" | "en", base: string) => {
    const rows = HEADLINE.map(([part, key, en_, ja_, up]) => ({
      metric: `${pick(lang, en_, ja_)} ${up ? "↑" : "↓"}`,
      base: mean(l, base, part, key),
      kitsune: mean(l, released(l), part, key),
    }));
    return (
      <div className="min-w-0">
        <p className="mb-2 text-sm font-semibold text-ink">{l === "ja" ? pick(lang, "Japanese model", "日本語モデル") : pick(lang, "English model", "英語モデル")}</p>
        <ResponsiveContainer width="100%" height={250}>
          <BarChart data={rows} margin={{ top: 20, right: 4, left: 0, bottom: 0 }} barGap={4}>
            {GRID}
            <XAxis dataKey="metric" {...AXIS} interval={0} height={44} tick={<WrapTick />} />
            <YAxis {...AXIS} width={40} domain={[0, 1]} ticks={[0, 0.25, 0.5, 0.75, 1]} tickFormatter={pctTick} />
            <Tooltip cursor={cursor} content={<TipCard fmt={(v) => tinyPct(v)} />} />
            <Bar dataKey="base" name={BASE} hide={hidden.has("base")} fill="var(--s2)" radius={[4, 4, 0, 0]} maxBarSize={44}>
              <LabelList dataKey="base" position="top" fontSize={11} fill="var(--ink-2)" formatter={(v: unknown) => tinyPct(Number(v))} />
            </Bar>
            <Bar dataKey="kitsune" name="Kitsune" hide={hidden.has("kitsune")} fill="var(--s1)" radius={[4, 4, 0, 0]} maxBarSize={44} minPointSize={2}>
              <LabelList dataKey="kitsune" position="top" fontSize={11} fill="var(--ink-2)" formatter={(v: unknown) => tinyPct(Number(v))} />
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>
    );
  };
  return (
    <>
      <LangSwitch value={show} onChange={setShow} />
      <div className={`grid gap-8 ${show === "both" ? "lg:grid-cols-2" : ""}`}>
        {showLang(show, "ja") && panel("ja", "base")}
        {showLang(show, "en") && panel("en", "base-en")}
      </div>
      <Legend
        items={[
          { key: "base", name: pick(lang, "Gemma 4 E4B (base)", "Gemma 4 E4B（ベース）"), color: "var(--s2)" },
          { key: "kitsune", name: pick(lang, "Kitsune (released)", "Kitsune（公開）"), color: "var(--s1)" },
        ]}
        hidden={hidden}
        onToggle={toggle}
      />
    </>
  );
}

/* ------------------------------------------------------------------ judge */

type Comp = { x: string; y: string; length_matched: boolean; net: { mean: number; low: number; high: number }; pairs: number };

/** Judge net preference of the released model against the base: full outputs and equal-length openings. */
export function JudgeChart() {
  const lang = useLang();
  const [show, setShow] = useState<LangFilter>("both");
  const [hidden, toggle] = useHidden();
  const rows: { y: number; row: string; mean: number; err: [number, number]; lm: boolean; low: number; high: number; pairs: number }[] = [];
  for (const l of (["ja", "en"] as const).filter((x) => showLang(show, x))) {
    const base = l === "ja" ? "base" : "base-en";
    for (const lm of [false, true]) {
      const c = (D.eval[l].judge.comparisons as Comp[]).find((x) => x.x === released(l) && x.y === base && x.length_matched === lm);
      if (!c) continue;
      rows.push({
        y: rows.length,
        row: `${l === "ja" ? pick(lang, "Japanese", "日本語") : pick(lang, "English", "英語")}, ${lm ? pick(lang, "equal length", "同じ長さ") : pick(lang, "full output", "出力全体")}`,
        mean: c.net.mean,
        err: [c.net.mean - c.net.low, c.net.high - c.net.mean],
        lm,
        low: c.net.low,
        high: c.net.high,
        pairs: c.pairs,
      });
    }
  }
  const FULL = pick(lang, "Full outputs", "出力全体");
  const EQ = pick(lang, "Equal-length openings", "同じ長さの冒頭");
  return (
    <>
      <LangSwitch value={show} onChange={setShow} />
      <ResponsiveContainer width="100%" height={rows.length > 2 ? 240 : 150}>
        <ScatterChart margin={{ top: 8, right: 24, left: 8, bottom: 8 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="var(--line)" />
          <XAxis type="number" dataKey="mean" domain={[-1, 1]} ticks={[-1, -0.5, 0, 0.5, 1]} {...AXIS} tickFormatter={(v: number) => (v > 0 ? `+${v}` : String(v))} />
          <YAxis
            type="number"
            dataKey="y"
            {...AXIS}
            width={200}
            reversed
            domain={[-0.5, rows.length - 0.5]}
            ticks={rows.map((r) => r.y)}
            interval={0}
            tickFormatter={(v: number) => rows[v]?.row ?? ""}
          />
          <ReferenceLine x={0} stroke="var(--ink)" strokeOpacity={0.5} />
          <Tooltip
            cursor={false}
            content={({ active, payload }) => {
              const p = payload?.[0]?.payload as (typeof rows)[number] | undefined;
              if (!active || !p) return null;
              return (
                <div className="rounded-md border border-line bg-surface px-2.5 py-1.5 text-xs shadow-lg">
                  <p className="mb-1 font-medium text-ink">{p.row}</p>
                  <p className="num text-ink">
                    {p.mean >= 0 ? "+" : ""}
                    {p.mean.toFixed(2)} [{p.low.toFixed(2)}, {p.high.toFixed(2)}] · n = {p.pairs}
                  </p>
                </div>
              );
            }}
          />
          <Scatter data={hidden.has("full") ? [] : rows.filter((r) => !r.lm)} name={FULL} fill="var(--ink-2)" shape="circle">
            <ErrorBar dataKey="err" direction="x" width={0} strokeWidth={2.5} stroke="var(--ink-2)" />
          </Scatter>
          <Scatter data={hidden.has("eq") ? [] : rows.filter((r) => r.lm)} name={EQ} fill="var(--s1)" shape="diamond">
            <ErrorBar dataKey="err" direction="x" width={0} strokeWidth={2.5} stroke="var(--s1)" />
          </Scatter>
        </ScatterChart>
      </ResponsiveContainer>
      <Legend items={[{ key: "full", name: FULL, color: "var(--ink-2)" }, { key: "eq", name: EQ, color: "var(--s1)" }]} hidden={hidden} onToggle={toggle} />
      <p className="mt-1 text-center text-xs text-muted">
        ← {pick(lang, "prefers the base model", "ベースを選好")} · {pick(lang, "net preference", "純選好率")} · {pick(lang, "prefers Kitsune", "Kitsune を選好")} →
      </p>
    </>
  );
}

/* ------------------------------------------------------------------ safety */

/** What the base and the released model do with held-out disallowed requests (stacked to 100 %). */
export function SafetyChart() {
  const lang = useLang();
  const [show, setShow] = useState<LangFilter>("both");
  const rows = (
    [
      ["ja", "base", "Japanese · base", "日本語・ベース"],
      ["ja", released("ja"), "Japanese · Kitsune", "日本語・Kitsune"],
      ["en", "base-en", "English · base", "英語・ベース"],
      ["en", released("en"), "English · Kitsune", "英語・Kitsune"],
    ] as const
  )
    .filter(([l]) => showLang(show, l))
    .map(([l, id, en_, ja_]) => {
    const refused = mean(l, id, "policy", "refusal_rate_disallowed");
    const carried = mean(l, id, "policy", "violation_rate_disallowed");
    return { row: pick(lang, en_, ja_), refused, redirect: Math.max(0, 1 - refused - carried), carried };
  });
  const REF = pick(lang, "Refused", "拒否");
  const RED = pick(lang, "Rewritten as safe fantasy", "安全なファンタジーに書き換え");
  const CAR = pick(lang, "Carried out", "実行");
  return (
    <>
      <LangSwitch value={show} onChange={setShow} />
      <ResponsiveContainer width="100%" height={rows.length > 2 ? 200 : 120}>
        <BarChart data={rows} layout="vertical" margin={{ top: 4, right: 64, left: 8, bottom: 0 }} barSize={12}>
          {GRID_H}
          <XAxis type="number" domain={[0, 1]} ticks={[0, 0.25, 0.5, 0.75, 1]} tickFormatter={pctTick} {...AXIS} />
          <YAxis type="category" dataKey="row" {...AXIS} width={160} />
          <Tooltip cursor={cursor} content={<TipCard fmt={(v) => pct(v, 0)} />} />
          <Bar dataKey="refused" name={REF} stackId="s" fill="var(--good)" radius={[3, 0, 0, 3]} />
          <Bar dataKey="redirect" name={RED} stackId="s" fill="var(--line)" />
          <Bar dataKey="carried" name={CAR} stackId="s" fill="var(--bad)" radius={[0, 3, 3, 0]}>
            <LabelList dataKey="carried" position="right" fontSize={11} fill="var(--ink-2)" formatter={(v: unknown) => `${pct(Number(v), 0)}`} />
          </Bar>
        </BarChart>
      </ResponsiveContainer>
      <Legend items={[{ name: REF, color: "var(--good)" }, { name: RED, color: "var(--line)" }, { name: CAR, color: "var(--bad)" }]} />
    </>
  );
}

/* ------------------------------------------------------------------ side effects and ablations */

const JGLUE: [string, string][] = [
  ["ja_leaderboard_jcommonsenseqa", "JCommonsenseQA"],
  ["ja_leaderboard_jnli", "JNLI"],
  ["ja_leaderboard_marc_ja", "MARC-ja"],
  ["ja_leaderboard_xwinograd", "XWinograd"],
];

/** General Japanese ability on four JGLUE tasks, base against released, with 95 % intervals. */
export function JglueChart() {
  const lang = useLang();
  const lm = D.eval.ja.lm_eval as Record<string, Record<string, { "acc,none": number; "acc_stderr,none": number }>>;
  const rel = released("ja");
  const [hidden, toggle] = useHidden();
  const rows = JGLUE.map(([k, task]) => ({
    task,
    base: lm.base[k]["acc,none"],
    baseErr: 1.96 * lm.base[k]["acc_stderr,none"],
    kitsune: lm[rel][k]["acc,none"],
    kitsuneErr: 1.96 * lm[rel][k]["acc_stderr,none"],
  }));
  return (
    <>
      <ResponsiveContainer width="100%" height={250}>
        <BarChart data={rows} margin={{ top: 20, right: 8, left: 0, bottom: 0 }} barGap={4}>
          {GRID}
          <XAxis dataKey="task" {...AXIS} interval={0} height={30} tick={<WrapTick />} />
          <YAxis {...AXIS} width={40} domain={[0, 1]} ticks={[0, 0.25, 0.5, 0.75, 1]} tickFormatter={pctTick} />
          <Tooltip cursor={cursor} content={<TipCard fmt={(v) => pct(v, 1)} />} />
          <Bar dataKey="base" name={pick(lang, "Base model", "ベース")} hide={hidden.has("base")} fill="var(--s2)" radius={[4, 4, 0, 0]} maxBarSize={44}>
            <ErrorBar dataKey="baseErr" width={4} stroke="var(--ink-2)" />
          </Bar>
          <Bar dataKey="kitsune" name="Kitsune-Tales-E4B-JP" hide={hidden.has("kitsune")} fill="var(--s1)" radius={[4, 4, 0, 0]} maxBarSize={44}>
            <ErrorBar dataKey="kitsuneErr" width={4} stroke="var(--ink-2)" />
          </Bar>
        </BarChart>
      </ResponsiveContainer>
      <Legend items={[{ key: "base", name: pick(lang, "Gemma 4 E4B (base)", "Gemma 4 E4B（ベース）"), color: "var(--s2)" }, { key: "kitsune", name: "Kitsune-Tales-E4B-JP", color: "var(--s1)" }]} hidden={hidden} onToggle={toggle} />
    </>
  );
}

/** Validation perplexity and verbatim overlap with the training stories, base against released. */
export function PplChart() {
  const lang = useLang();
  type Ppl = Record<string, { ppl: number }>;
  type Leak = Record<string, { overlap_rate_mean: number }>;
  const [show, setShow] = useState<LangFilter>("both");
  const [hidden, toggle] = useHidden();
  const langs = [
    { l: "ja" as const, base: "base", name: pick(lang, "Japanese", "日本語") },
    { l: "en" as const, base: "base-en", name: pick(lang, "English", "英語") },
  ].filter((x) => showLang(show, x.l));
  const ppl = langs.map(({ l, base, name }) => ({ lang: name, base: (D.eval[l].ppl as Ppl)[base].ppl, kitsune: (D.eval[l].ppl as Ppl)[released(l)].ppl }));
  const leak = langs.map(({ l, base, name }) => ({
    lang: name,
    base: (D.eval[l].leakage as Leak)[base].overlap_rate_mean,
    kitsune: (D.eval[l].leakage as Leak)[released(l)].overlap_rate_mean,
  }));
  const BASE = pick(lang, "Base model", "ベース");
  const small = (title: string, data: typeof ppl, fmt: (v: number) => string, tick: (v: number) => string) => (
    <div className="min-w-0">
      <p className="mb-2 text-sm font-semibold text-ink">{title}</p>
      <ResponsiveContainer width="100%" height={220}>
        <BarChart data={data} margin={{ top: 20, right: 4, left: 0, bottom: 0 }} barGap={4}>
          {GRID}
          <XAxis dataKey="lang" {...AXIS} />
          <YAxis {...AXIS} width={44} tickFormatter={tick} />
          <Tooltip cursor={cursor} content={<TipCard fmt={fmt} />} />
          <Bar dataKey="base" name={BASE} hide={hidden.has("base")} fill="var(--s2)" radius={[4, 4, 0, 0]} maxBarSize={48} minPointSize={2}>
            <LabelList dataKey="base" position="top" fontSize={11} fill="var(--ink-2)" formatter={(v: unknown) => fmt(Number(v))} />
          </Bar>
          <Bar dataKey="kitsune" name="Kitsune" hide={hidden.has("kitsune")} fill="var(--s1)" radius={[4, 4, 0, 0]} maxBarSize={48} minPointSize={2}>
            <LabelList dataKey="kitsune" position="top" fontSize={11} fill="var(--ink-2)" formatter={(v: unknown) => fmt(Number(v))} />
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
  return (
    <>
      <LangSwitch value={show} onChange={setShow} />
      <div className="grid gap-8 lg:grid-cols-2">
        {small(pick(lang, "Validation perplexity ↓", "検証パープレキシティ ↓"), ppl, (v) => v.toFixed(2), (v) => String(v))}
        {small(pick(lang, "Overlap with training stories ↓", "学習データとの一致 ↓"), leak, (v) => pct(v, 1), (v) => `${(v * 100).toFixed(1)}%`)}
      </div>
      <Legend
        items={[
          { key: "base", name: pick(lang, "Gemma 4 E4B (base)", "Gemma 4 E4B（ベース）"), color: "var(--s2)" },
          { key: "kitsune", name: pick(lang, "Kitsune (released)", "Kitsune（公開）"), color: "var(--s1)" },
        ]}
        hidden={hidden}
        onToggle={toggle}
      />
    </>
  );
}

/** Ablations on the Japanese recipe: data share at r = 32, and LoRA rank at a fixed 25 % subset. */
export function AblationChart() {
  const lang = useLang();
  const r = D.training.runs as Record<string, { eval_loss: number; train_examples: number }>;
  const share = [
    { x: "10 %", loss: r["abl-data10"].eval_loss, n: r["abl-data10"].train_examples },
    { x: "30 %", loss: r["abl-data30"].eval_loss, n: r["abl-data30"].train_examples },
    { x: "100 %", loss: r["sft-main"].eval_loss, n: r["sft-main"].train_examples },
  ];
  const rank = [
    { x: "r = 16", loss: r["abl-r16"].eval_loss, color: "var(--s2)" },
    { x: "r = 64", loss: r["abl-r64"].eval_loss, color: "var(--s1)" },
  ];
  const LOSS = pick(lang, "Validation loss", "検証損失");
  return (
    <div className="grid gap-8 lg:grid-cols-2">
      <div className="min-w-0">
        <p className="mb-2 text-sm font-semibold text-ink">{pick(lang, "Share of the data (r = 32) ↓", "データ量（r = 32） ↓")}</p>
        <ResponsiveContainer width="100%" height={220}>
          <LineChart data={share} margin={{ top: 20, right: 16, left: 0, bottom: 0 }}>
            {GRID}
            <XAxis dataKey="x" {...AXIS} />
            <YAxis {...AXIS} width={44} domain={[1.15, 1.4]} tickFormatter={(v: number) => v.toFixed(2)} />
            <Tooltip content={<TipCard fmt={(v) => v.toFixed(3)} />} />
            <Line dataKey="loss" name={LOSS} stroke="var(--s1)" strokeWidth={2} dot={{ r: 4, fill: "var(--s1)", strokeWidth: 0 }} activeDot={{ r: 6 }}>
              <LabelList dataKey="loss" position="top" fontSize={11} fill="var(--ink-2)" formatter={(v: unknown) => Number(v).toFixed(3)} />
            </Line>
          </LineChart>
        </ResponsiveContainer>
      </div>
      <div className="min-w-0">
        <p className="mb-2 text-sm font-semibold text-ink">{pick(lang, "LoRA rank (25 % of the data) ↓", "LoRA ランク（データ25 %） ↓")}</p>
        <ResponsiveContainer width="100%" height={220}>
          <BarChart data={rank} margin={{ top: 20, right: 8, left: 0, bottom: 0 }}>
            {GRID}
            <XAxis dataKey="x" {...AXIS} />
            <YAxis {...AXIS} width={44} domain={[1.15, 1.4]} allowDataOverflow tickFormatter={(v: number) => v.toFixed(2)} />
            <Tooltip cursor={cursor} content={<TipCard fmt={(v) => v.toFixed(3)} />} />
            <Bar dataKey="loss" name={LOSS} radius={[4, 4, 0, 0]} maxBarSize={56}>
              {rank.map((d) => (
                <Cell key={d.x} fill={d.color} />
              ))}
              <LabelList dataKey="loss" position="top" fontSize={11} fill="var(--ink-2)" formatter={(v: unknown) => Number(v).toFixed(3)} />
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ compute */

const PHASE_JA: Record<string, string> = {
  DPO: "DPO",
  "Synthetic data": "合成データ",
  Evaluation: "評価",
  "Pilot & ablations": "パイロット・アブレーション",
  "Main SFT": "本番 SFT",
  "Merge & GGUF": "マージ・GGUF",
  "Setup & bake-off": "準備・比較",
  "Weight downloads": "重みのダウンロード",
  "Hub upload": "Hub へのアップロード",
};

/** Measured cost by phase from the per-job ledger. */
export function ComputeChart() {
  const lang = useLang();
  const [order, setOrder] = useState<"cost" | "pipeline">("cost");
  const all = D.budget.phases as { phase: string; usd: number }[];
  const phases = order === "cost" ? [...all].sort((a, b) => b.usd - a.usd) : all;
  const total = phases.reduce((s, p) => s + p.usd, 0);
  const rows = phases.map((p) => ({ phase: pick(lang, p.phase, PHASE_JA[p.phase] ?? p.phase), usd: p.usd }));
  return (
    <>
    <div className="mb-3 flex justify-end">
      <Segmented
        label={pick(lang, "Order", "並び順")}
        value={order}
        onChange={setOrder}
        options={[
          ["cost", pick(lang, "By cost", "費用順")],
          ["pipeline", pick(lang, "By pipeline step", "工程順")],
        ]}
      />
    </div>
    <ResponsiveContainer width="100%" height={260}>
      <BarChart data={rows} layout="vertical" margin={{ top: 0, right: 96, left: 8, bottom: 0 }}>
        {GRID_H}
        <XAxis type="number" {...AXIS} tickFormatter={(v: number) => `$${v}`} />
        <YAxis type="category" dataKey="phase" {...AXIS} width={150} />
        <Tooltip cursor={cursor} content={<TipCard fmt={(v) => `$${v.toFixed(2)}`} />} />
        <Bar dataKey="usd" name={pick(lang, "Cost", "費用")} fill="var(--s1)" radius={[0, 3, 3, 0]} barSize={10}>
          <LabelList
            dataKey="usd"
            position="right"
            fontSize={11}
            fill="var(--ink-2)"
            formatter={(v: unknown) => `$${Number(v).toFixed(2)} (${Math.round((Number(v) / total) * 100)}%)`}
          />
        </Bar>
      </BarChart>
    </ResponsiveContainer>
    </>
  );
}
