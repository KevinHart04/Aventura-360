import styles from "./ProductTag.module.css";

interface ProductTagProps {
  text: string;
  color: "green" | "orange" | "blue";
}

export function ProductTag({ text, color }: ProductTagProps) {
  return <p className={styles[color]}>{text}</p>;
}
