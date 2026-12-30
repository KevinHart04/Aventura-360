import { useEffect, useId, useRef } from "react";

import styles from "./DisableDialog.module.css";

interface DisableDialogProps {
  productName: string;
  onClose: () => void;
  onConfirm: () => void;
}

export function DisableDialog({
  productName,
  onClose,
  onConfirm,
}: DisableDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleId = useId();

  useEffect(() => {
    const dialog = dialogRef.current;
    if (dialog && !dialog.open) {
      dialog.showModal();
    }
  }, []);

  function close() {
    dialogRef.current?.close();
  }

  return (
    <dialog
      ref={dialogRef}
      className={styles.dialog}
      aria-labelledby={titleId}
      onClose={onClose}
    >
      <h2 id={titleId} className={styles.title}>
        ¿Deshabilitar {productName}?
      </h2>
      <p className={styles.text}>Va a dejar de verse en la tienda.</p>
      <ul className={styles.list}>
        <li>No se borra: queda en la lista como deshabilitado.</li>
        <li>Se conserva el historial asociado.</li>
        <li>Podés volver a habilitarlo cuando quieras.</li>
      </ul>
      <div className={styles.buttons}>
        <button className={styles.cancel} type="button" onClick={close}>
          Cancelar
        </button>
        <button
          className={styles.confirm}
          type="button"
          onClick={() => {
            close();
            onConfirm();
          }}
        >
          Deshabilitar
        </button>
      </div>
    </dialog>
  );
}
