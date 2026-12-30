import { useState } from "react";

import { setProductActive } from "../../api/adminProducts";
import type {
  AdminProduct,
  ProductChangeResult,
} from "../../api/adminProducts";
import { DisableDialog } from "./DisableDialog";
import styles from "./ProductAction.module.css";

const LABELS = {
  enable: { idle: "Habilitar", saving: "Habilitando…" },
  disable: { idle: "Deshabilitar", saving: "Deshabilitando…" },
};

interface ProductActionProps {
  product: AdminProduct;
  onResult: (product: AdminProduct, result: ProductChangeResult) => void;
}

export function ProductAction({ product, onResult }: ProductActionProps) {
  const [confirming, setConfirming] = useState(false);
  const [saving, setSaving] = useState(false);
  const action = product.is_active ? "disable" : "enable";
  const label = LABELS[action][saving ? "saving" : "idle"];

  async function save() {
    setSaving(true);
    const result = await setProductActive(product.id, !product.is_active);
    setSaving(false);
    onResult(product, result);
  }

  function handleClick() {
    if (saving) {
      return;
    }
    if (product.is_active) {
      setConfirming(true);
    } else {
      void save();
    }
  }

  return (
    <>
      {/* NOTE: aria-disabled y no disabled, que haría perder el foco del teclado */}
      <button
        className={styles[action]}
        type="button"
        aria-label={`${label} ${product.name}`}
        aria-disabled={saving}
        onClick={handleClick}
      >
        {label}
      </button>
      {confirming ? (
        <DisableDialog
          productName={product.name}
          onClose={() => {
            setConfirming(false);
          }}
          onConfirm={() => void save()}
        />
      ) : null}
    </>
  );
}
