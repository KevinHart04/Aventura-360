import { ComingSoon } from "../../layout/ComingSoon";
import styles from "./FavoriteButton.module.css";

interface FavoriteButtonProps {
  productName: string;
  highlighted?: boolean;
}

// TODO: guardar en favoritos cuando exista esa función
export function FavoriteButton({
  productName,
  highlighted = false,
}: FavoriteButtonProps) {
  return (
    <div className={styles.position}>
      <ComingSoon name={`Guardar ${productName} en favoritos`}>
        <span className={highlighted ? styles.highlighted : styles.heart} />
      </ComingSoon>
    </div>
  );
}
