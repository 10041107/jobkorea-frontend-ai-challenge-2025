import React from "react";
import { motion, AnimatePresence } from "framer-motion";

type Props = {
  items: string[];
  selected?: Set<string>;
  onToggle?: (v: string) => void;
};
export default function PillRow({ items, selected, onToggle }: Props) {
  return (
    <div className="pillRow">
      {items.map((txt) => {
        const active = !!selected?.has(txt);
        return (
          <motion.button
            key={txt}
            layout
            whileTap={{ scale: 0.96 }}
            whileHover={!active ? { backgroundColor: "#F7F7F9" } : undefined}
            className={`pill ${active ? "active" : ""}`}
            onClick={() => onToggle?.(txt)}
          >
            {txt}
          </motion.button>
        );
      })}
    </div>
  );
}
