import chevronIcon from "../../assets/icon-chevron-right.svg";
import styles from "./Pagination.module.css";

const VISIBLE_PAGES = 4;

interface PaginationProps {
  page: number;
  totalPages: number;
}

export function Pagination({ page, totalPages }: PaginationProps) {
  if (totalPages <= 1) {
    return null;
  }

  const first = Math.max(1, Math.min(page - 1, totalPages - VISIBLE_PAGES + 1));
  const last = Math.min(totalPages, first + VISIBLE_PAGES - 1);
  const pages = Array.from(
    { length: last - first + 1 },
    (_, index) => first + index,
  );

  return (
    <nav className={styles.pagination} aria-label="Páginas">
      {pages.map((number) => (
        <a
          key={number}
          className={styles.link}
          href={`?pagina=${String(number)}`}
          aria-current={number === page ? "page" : undefined}
        >
          {number}
        </a>
      ))}
      {last < totalPages && <span className={styles.ellipsis}>...</span>}
      {page < totalPages && (
        <a
          className={styles.link}
          href={`?pagina=${String(page + 1)}`}
          aria-label="Página siguiente"
        >
          <img src={chevronIcon} alt="" width={20} height={20} />
        </a>
      )}
    </nav>
  );
}
