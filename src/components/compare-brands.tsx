"use client";

import { useState } from "react";
import { BRANDS, CHECKED, ROWS, US } from "@/lib/compare";
import { BrandIcon } from "./brand-icon";
import { LogoMark } from "./logo";

// Wide screens show every brand at once; narrower ones compare UML Studio with the one you use now.
export function CompareBrands() {
  const [id, setId] = useState(BRANDS[0].id);
  const them = BRANDS.find((b) => b.id === id)!;
  const us = "bg-accent/[0.07] font-medium";
  return (
    <>
      <div className="hidden overflow-hidden rounded-2xl border border-line bg-bg lg:block">
        <table className="w-full table-fixed text-left text-[13px] leading-snug">
          <caption className="sr-only">UML Studio compared with six other diagram tools</caption>
          <thead>
            <tr className="border-b border-line align-bottom">
              <td className="w-[11%] p-3" />
              <th scope="col" className={`w-[15%] p-3 text-sm ${us}`}><LogoMark size={26} /><span className="mt-2 block font-semibold">UML Studio</span></th>
              {BRANDS.map((b) => (
                <th key={b.id} scope="col" className="p-3 text-sm font-semibold"><BrandIcon id={b.id} size={24} /><span className="mt-2 block">{b.name}</span></th>
              ))}
            </tr>
          </thead>
          <tbody>
            {ROWS.map((row) => (
              <tr key={row.key} className="border-b border-line align-top last:border-0">
                <th scope="row" className="p-3 font-normal text-fg/70">{row.label}</th>
                <td className={`p-3 ${us}`}>{US[row.key]}</td>
                {BRANDS.map((b) => <td key={b.id} className="p-3 text-fg/80">{b.cells[row.key]}</td>)}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="lg:hidden">
        <p id="compare-pick" className="text-center font-medium">What do you use now?</p>
        <div role="group" aria-labelledby="compare-pick" className="mt-3 grid grid-cols-3 gap-2">
          {BRANDS.map((b) => (
            <button key={b.id} type="button" aria-pressed={b.id === id} onClick={() => setId(b.id)}
              className={`flex h-[68px] flex-col items-center justify-center gap-1.5 rounded-xl border bg-bg text-[13px] font-medium ${b.id === id ? "border-accent ring-1 ring-accent" : "border-line"}`}>
              <BrandIcon id={b.id} /> {b.name}
            </button>
          ))}
        </div>
        <div className="mt-4 overflow-hidden rounded-2xl border border-line bg-bg">
          <table className="w-full table-fixed text-left text-sm leading-snug">
            <caption className="sr-only">UML Studio compared with {them.name}</caption>
            <thead>
              <tr className="border-b border-line">
                <th scope="col" className={`p-3 ${us}`}><span className="flex items-center gap-2 font-semibold"><LogoMark size={22} /> UML Studio</span></th>
                <th scope="col" className="p-3"><span className="flex items-center gap-2 font-semibold"><BrandIcon id={them.id} /> {them.name}</span></th>
              </tr>
            </thead>
            {ROWS.map((row) => (
              <tbody key={row.key} className="border-b border-line last:border-0">
                <tr><th scope="rowgroup" colSpan={2} className="px-3 pt-3 text-[13px] font-normal text-fg/70">{row.label}</th></tr>
                <tr className="align-top">
                  <td className="px-3 pb-3 pt-0.5 font-medium">{US[row.key]}</td>
                  <td className="px-3 pb-3 pt-0.5">{them.cells[row.key]}</td>
                </tr>
              </tbody>
            ))}
          </table>
        </div>
      </div>

      <p className="mt-4 text-center text-[13px] text-fg/70">
        Checked {CHECKED}, prices billed yearly:{" "}
        {BRANDS.map((b, i) => <span key={b.id}>{i > 0 && ", "}<a href={b.source} className="underline underline-offset-2 hover:text-fg">{b.name}</a></span>)}.
        Names and logos belong to their owners.
      </p>
    </>
  );
}
