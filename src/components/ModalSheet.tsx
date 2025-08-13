import React from "react";
import { AnimatePresence, motion } from "framer-motion";

type Props = { open: boolean; onClose: () => void; title: string; children: React.ReactNode; };
export default function ModalSheet({ open, onClose, title, children }: Props) {
  return (
    <AnimatePresence>
      {open && (
        <>
          <motion.div
            className="sheetMask"
            initial={{ opacity: 0 }} animate={{ opacity: 0.45 }} exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            onClick={onClose}
          />
          <motion.div
            className="sheet"
            initial={{ y: "100%" }} animate={{ y: 0 }} exit={{ y: "100%" }}
            transition={{ type: "spring", stiffness: 300, damping: 28, mass: 0.8 }}
          >
            <div className="sheetHeader">
              <div className="sheetTitle">{title}</div>
              <button className="sheetClose" onClick={onClose}>✕</button>
            </div>
            <div className="sheetBody">{children}</div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
