"use client";
import { useEffect, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { Activity } from "lucide-react";
import { number } from "./data";
export function Title({
  eyebrow,
  title,
  desc,
  children,
}: {
  eyebrow: string;
  title: string;
  desc: string;
  children?: React.ReactNode;
}) {
  return (
    <div className="heading">
      <div>
        <small className="eyebrow">
          <span /> {eyebrow}
        </small>
        <h1>{title}</h1>
        <p>{desc}</p>
      </div>
      <div className="actions">{children}</div>
    </div>
  );
}
export function Tile({
  label,
  value,
  detail,
  icon,
}: {
  label: string;
  value: string;
  detail: string;
  icon?: React.ReactNode;
}) {
  const reduced = useReducedMotion(),
    [shown, set] = useState(value);
  useEffect(() => {
    const match = value.match(/^([^\d-]*)(-?[\d,.]+)(%?)$/);
    if (!match || reduced) return;
    let frame = 0;
    const start = performance.now(),
      target = Number(match[2].replaceAll(",", ""));
    const draw = (t: number) => {
      const p = Math.min(1, (t - start) / 340);
      set(p === 1 ? value : match[1] + number(target * p) + match[3]);
      if (p < 1) frame = requestAnimationFrame(draw);
    };
    frame = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(frame);
  }, [value, reduced]);
  return (
    <motion.article
      initial={reduced ? false : { opacity: 0.7, y: 3 }}
      animate={{ opacity: 1, y: 0 }}
      className="tile"
    >
      <div className="tilehead">
        {label}
        <span>{icon ?? <Activity size={16} />}</span>
      </div>
      <strong>{reduced || value === "—" ? value : shown}</strong>
      <small>{detail}</small>
    </motion.article>
  );
}
export function Table({
  headers,
  rows,
}: {
  headers: string[];
  rows: (string | number | React.ReactNode)[][];
}) {
  return (
    <div className="tablewrap">
      <table>
        <thead>
          <tr>
            {headers.map((x) => (
              <th key={x}>{x}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((r, i) => (
            <tr key={i}>
              {r.map((v, j) => (
                <td key={j}>{v}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
      {!rows.length && <p className="empty">No matching records.</p>}
    </div>
  );
}
export function Select({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: string;
  options: readonly string[];
  onChange: (v: string) => void;
}) {
  return (
    <label>
      {label}
      <select
        aria-label={label}
        value={value}
        onChange={(e) => onChange(e.target.value)}
      >
        {options.map((s) => (
          <option key={s}>{s}</option>
        ))}
      </select>
    </label>
  );
}
export function Notice({ text }: { text: string }) {
  return text ? (
    <p className="notice" role="status">
      {text}
    </p>
  ) : null;
}
