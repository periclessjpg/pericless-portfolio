import Link from "next/link";
import { GALLERY_CATEGORIES, getGallery } from "../lib/artworks";
import { KEY_ARTS_SLUG } from "../lib/artwork-names";
import { localHref } from "../lib/locale";
import { getTexts } from "../lib/texts";
import { editable } from "../lib/texts-defaults";
import BlurText from "./BlurText";
import DrawLine from "./motion/DrawLine";
import Reveal from "./motion/Reveal";
import { blackFade, container, focusRing, titleLarge } from "./styles";

// ───────────── RÉGLAGES ─────────────
// (Classes Tailwind écrites en entier : Tailwind ne génère que celles qu'il trouve telles quelles.)
const SETTINGS = {
  /** Espace au-dessus et au-dessous du contenu : règle la hauteur de la bande (téléphone, puis ordinateur). */
  padding: "pt-20 pb-14 md:pt-24 md:pb-16",
  /** Hauteur du fondu noir qui descend sur le haut de la première image. */
  fadeHeight: "h-40 md:h-72",
  /** Intensité du grain (0 = aucun ; reste très discret en dessous de 0,08). */
  grainOpacity: 0.05,
};

/** Grain en CSS pur : bruit SVG en data URI, répété (aucune image ni dépendance). */
const GRAIN =
  "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='160' height='160'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='2' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E\")";

type IndexEntry = { key: string; label: string; href: string; count: number };

/**
 * Entrées de l'index, lues depuis les dossiers de public/artworks/ (rien n'est écrit en dur) :
 * pour chaque catégorie, ses cartes dans l'ordre de sa page (Key Arts puis un filtre par
 * sous-dossier), ou la catégorie seule si elle n'a pas de sous-dossier (Illustration).
 */
async function getIndexEntries(keyArts: string): Promise<IndexEntry[]> {
  const entries: IndexEntry[] = [];
  for (const category of GALLERY_CATEGORIES) {
    const gallery = getGallery(category);
    if (gallery.filters.length === 0) {
      entries.push({ key: category, label: gallery.label, href: await localHref(`/${category}`), count: gallery.all.length });
      continue;
    }
    entries.push({
      key: `${category}/${KEY_ARTS_SLUG}`,
      // Si une autre catégorie a aussi des Key Arts, son nom est ajouté pour les distinguer.
      label: category === "concept-art" ? keyArts : `${gallery.label} · ${keyArts}`,
      href: await localHref(`/${category}/${KEY_ARTS_SLUG}`),
      count: gallery.unfiltered.length,
    });
    for (const filter of gallery.filters) {
      entries.push({
        key: `${category}/${filter.slug}`,
        label: filter.label,
        href: await localHref(`/${category}/${filter.slug}`),
        count: filter.artworks.length,
      });
    }
  }
  return entries;
}

/** Soulignement qui se dessine de gauche à droite au survol et au focus clavier du lien parent (group). */
function HoverLine() {
  return (
    <span
      aria-hidden="true"
      className="absolute inset-x-0 -bottom-1 h-px origin-left scale-x-0 bg-neutral-100 transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-x-100 group-focus-visible:scale-x-100 motion-reduce:transition-none"
    />
  );
}

/**
 * Bande de transition de l'accueil, entre le hero et la première grande image :
 * grand titre "Selected Works" + ligne qui se dessine, index des catégories
 * (à droite sur ordinateur, dessous sur téléphone), puis fondu avec léger grain
 * qui descend sur le haut de l'image suivante.
 */
export default async function SectionIntro({ titleId }: { titleId: string }) {
  const t = await getTexts();
  const entries = await getIndexEntries(t["gallery.keyArts"]);
  const grainStyle = { backgroundImage: GRAIN, opacity: SETTINGS.grainOpacity };

  return (
    // relative z-10 : le fondu passe par-dessus le haut de l'image suivante.
    <div className="relative z-10 bg-neutral-950">
      {/* Grain très discret sur la bande ; il apparaît progressivement sous le hero (pas de bord net) */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 [mask-image:linear-gradient(to_bottom,transparent,black_40%)]"
        style={grainStyle}
      />

      <div className={`${container} ${SETTINGS.padding} relative grid gap-10 md:grid-cols-12 md:items-end md:gap-8`}>
        <div className="md:col-span-7">
          <BlurText
            as="h2"
            id={titleId}
            textKey="home.selectedWorks.title"
            className={`${titleLarge} text-neutral-100`}
          >
            {t["home.selectedWorks.title"]}
          </BlurText>
          <DrawLine className="mt-6 md:mt-8" />
        </div>

        <Reveal delay={0.3} className="md:col-span-4 md:col-start-9">
          <nav aria-label={t["home.selectedWorks.index"]}>
            <ol>
              {entries.map((entry, index) => (
                <li key={entry.key}>
                  <Link href={entry.href} className={`group flex items-baseline gap-4 py-1 ${focusRing}`}>
                    <span className="w-6 shrink-0 text-xs tabular-nums text-neutral-400">
                      {String(index + 1).padStart(2, "0")}
                    </span>
                    <span className="relative text-sm uppercase tracking-[0.2em] text-neutral-100">
                      {entry.label}
                      <HoverLine />
                    </span>
                    <span className="ml-auto pl-4 text-xs tabular-nums text-neutral-400">
                      {entry.count > 0 ? `(${entry.count})` : t["common.comingSoon"]}
                    </span>
                  </Link>
                </li>
              ))}
            </ol>
            {/* Dernière entrée, plus discrète : toutes les œuvres (/projects) */}
            <Link
              href={await localHref("/projects")}
              className={`group mt-4 inline-flex items-baseline gap-2 text-xs uppercase tracking-[0.2em] text-neutral-400 transition-colors duration-300 hover:text-neutral-100 focus-visible:text-neutral-100 ${focusRing}`}
            >
              <span className="relative" {...editable("home.selectedWorks.allWorks")}>
                {t["home.selectedWorks.allWorks"]}
                <HoverLine />
              </span>
              <span aria-hidden="true">→</span>
            </Link>
          </nav>
        </Reveal>
      </div>

      {/* Fondu : le noir de la bande descend sur le haut de l'image suivante, puis disparaît (courbe douce) */}
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute inset-x-0 top-full ${SETTINGS.fadeHeight}`}
        style={{ backgroundImage: blackFade("to top") }}
      >
        <div
          className="absolute inset-0 [mask-image:linear-gradient(to_bottom,black,transparent)]"
          style={grainStyle}
        />
      </div>
    </div>
  );
}
