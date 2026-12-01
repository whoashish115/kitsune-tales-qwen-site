"use client";

import { useEffect, useState } from "react";
import { T } from "./i18n";

/* A notice for browsers that lack what the page relies on (CSS color-mix and cascade layers, ResizeObserver).
   Current Chrome, Edge, Firefox and Safari pass; older ones see the page with plainer colors and are told why. */

function supported(): boolean {
  try {
    return (
      typeof window.ResizeObserver === "function" &&
      CSS.supports("color", "color-mix(in srgb, red 50%, blue)") &&
      CSS.supports("selector(:has(*))")
    );
  } catch {
    return false;
  }
}

export function BrowserNotice() {
  const [show, setShow] = useState(false);
  useEffect(() => {
    let dismissed = false;
    try {
      dismissed = sessionStorage.getItem("kitsune-old-browser") === "1";
    } catch {
      /* storage can be unavailable */
    }
    if (!dismissed && !supported()) setShow(true);
  }, []);
  if (!show) return null;
  return (
    <div role="status" className="border-b border-line bg-gold-soft px-4 py-2 text-center text-sm text-gold-ink">
      <T
        en="This browser is missing features the page uses, so some colors and charts may look wrong. A current Chrome, Edge, Firefox or Safari shows it as intended."
        ja="このブラウザは本ページが使う機能に対応していないため、色やグラフが正しく表示されない場合があります。最新の Chrome・Edge・Firefox・Safari をお使いください。"
        mix="en"
      />{" "}
      <button
        type="button"
        className="ml-2 underline underline-offset-2"
        onClick={() => {
          setShow(false);
          try {
            sessionStorage.setItem("kitsune-old-browser", "1");
          } catch {
            /* storage can be unavailable */
          }
        }}
      >
        <T en="Dismiss" ja="閉じる" mix="en" />
      </button>
    </div>
  );
}
