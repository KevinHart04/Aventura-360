import { Activities } from "./Activities";
import { FeaturedProducts } from "./FeaturedProducts";
import { Hero } from "./Hero";
import styles from "./HomePage.module.css";
import { Ticker } from "./Ticker";

export function HomePage() {
  return (
    <main className={styles.page}>
      <Hero />
      <Ticker />
      <Activities />
      <FeaturedProducts />
    </main>
  );
}
