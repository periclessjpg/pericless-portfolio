"use client";

import { AnimatePresence, motion, type Variants } from "motion/react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState, useSyncExternalStore, type KeyboardEvent } from "react";
import { localizeHref, stripLocale } from "../lib/i18n";
import { editable, shown, type TextKey } from "../lib/texts-defaults";
import BlurText from "./BlurText";
import LanguageSwitcher from "./LanguageSwitcher";
import Reveal from "./motion/Reveal";
import { useLocale, useTexts } from "./TextsProvider";
import { easeOut } from "./motion/easing";
import { container, focusRing, label } from "./styles";


// Liens du menu (noms modifiables en mode édition local).
const links: { href: string; key: TextKey }[] = [
  { href: "/concept-art", key: "nav.link.concept-art" },
  { href: "/illustration", key: "nav.link.illustration" },
  { href: "/about", key: "nav.link.about" },
  { href: "/contact", key: "nav.link.contact" },
];

/** Même style pour le texte de gauche, le bouton Menu et les liens du menu (défini dans styles.ts). */
const labelStyle = label;

// Animation du menu : les liens sortent du mot "Menu" l'un après l'autre.
const list: Variants = {
  open: { transition: { staggerChildren: 0.08, delayChildren: 0.15 } },
  closed: { transition: { staggerChildren: 0.04, staggerDirection: -1 } },
};
const item: Variants = {
  open: { opacity: 1, y: 0, transition: { duration: 0.6, ease: easeOut } },
  closed: { opacity: 0, y: -12, transition: { duration: 0.3, ease: easeOut } },
};

/** true dès que la page a défilé de quelques pixels (fond de la barre du haut). */
function subscribeScroll(callback: () => void) {
  window.addEventListener("scroll", callback, { passive: true });
  return () => window.removeEventListener("scroll", callback);
}
function useScrolled() {
  return useSyncExternalStore(
    subscribeScroll,
    () => window.scrollY > 24,
    () => false,
  );
}

/** Le lien est actif sur sa page et ses sous-pages. */
function isActive(pathname: string, href: string) {
  return pathname === href || pathname.startsWith(`${href}/`);
}

// Apparition du texte de gauche à l'arrivée sur le site (métier puis nom).
const TITLE_DELAY = 0.8;
const NAME_DELAY = 1.8;
const REVEAL_DURATION = 1.8;
const WORD_STAGGER = 0.25;

/**
 * Métier en haut à gauche (« Concept Artist & Illustrator »), coupé au signe « & » :
 * « Concept Artist » mène à Concept Art, « Illustrator » à Illustration.
 * Le métier qui ne correspond pas à la page est grisé, en fondu :
 * - pages Concept Art : « & Illustrator » grisé ;
 * - pages Illustration : « Concept Artist & » grisé.
 * Sans « & » dans le texte : simple texte, sans lien.
 */
function NavTitle({ title, path, locale }: { title: string; path: string; locale: ReturnType<typeof useLocale> }) {
  const fade = "transition-colors duration-700 ease-out";
  const words = title.split(/\s+/).filter(Boolean);
  const amp = words.indexOf("&");

  if (amp === -1) {
    return (
      <BlurText as="span" delay={TITLE_DELAY} duration={REVEAL_DURATION} stagger={WORD_STAGGER} className="block">
        {title}
      </BlurText>
    );
  }

  const onConceptArt = isActive(path, "/concept-art");
  const onIllustration = isActive(path, "/illustration");
  // Trois morceaux, chacun apparaît au même moment que s'il faisait partie d'un seul texte.
  const parts = [
    { text: words.slice(0, amp).join(" "), start: 0, href: "/concept-art", dimmed: onIllustration },
    { text: "&", start: amp, href: null, dimmed: onConceptArt || onIllustration },
    { text: words.slice(amp + 1).join(" "), start: amp + 1, href: "/illustration", dimmed: onConceptArt },
  ].filter((part) => part.text);

  return (
    // En mode édition local, un clic avec « Edit texts » activé modifie tout le métier (nav.title).
    <span className="block" {...editable("nav.title")}>
      {parts.map((part, index) => {
        const text = (
          <BlurText
            as="span"
            delay={TITLE_DELAY + part.start * WORD_STAGGER}
            duration={REVEAL_DURATION}
            stagger={WORD_STAGGER}
          >
            {part.text}
          </BlurText>
        );
        const color = `${fade} ${part.dimmed ? "text-neutral-500" : "text-neutral-100"}`;
        return (
          <span key={index}>
            {part.href ? (
              <Link
                href={localizeHref(part.href, locale)}
                className={`${color} hover:text-white underline-offset-4 decoration-neutral-500 hover:underline ${focusRing}`}
              >
                {text}
              </Link>
            ) : (
              <span className={color}>{text}</span>
            )}
            {index < parts.length - 1 && " "}
          </span>
        );
      })}
    </span>
  );
}

type NavbarProps = {
  /** Portfolio PDF à télécharger (public/portfolio.pdf), ou null s'il n'existe pas. */
  portfolio?: { href: string; fileName: string } | null;
};

export default function Navbar({ portfolio = null }: NavbarProps) {
  const pathname = usePathname();
  const locale = useLocale();
  // Adresse sans la langue ("/fr/about" -> "/about"), pour savoir quel lien est actif.
  const path = stripLocale(pathname).path;
  const t = useTexts();
  // On retient la page sur laquelle le menu a été ouvert :
  // si on change de page, le menu se ferme tout seul.
  const [openOn, setOpenOn] = useState<string | null>(null);
  const open = openOn === pathname;

  const scrolled = useScrolled();
  const headerRef = useRef<HTMLElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const firstLinkRef = useRef<HTMLAnchorElement>(null);

  // Quand le menu est ouvert : bloque le défilement de la page,
  // place le focus sur le premier lien, ferme avec la touche Échap.
  useEffect(() => {
    if (!open) return;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    firstLinkRef.current?.focus();

    const onKeyDown = (event: globalThis.KeyboardEvent) => {
      if (event.key === "Escape") {
        setOpenOn(null);
        buttonRef.current?.focus();
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  // Garde le focus clavier à l'intérieur du menu ouvert (Tab / Maj+Tab).
  function trapFocus(event: KeyboardEvent<HTMLElement>) {
    if (!open || event.key !== "Tab" || !headerRef.current) return;
    const focusables = Array.from(
      headerRef.current.querySelectorAll<HTMLElement>("a[href], button"),
    ).filter((el) => el.getClientRects().length > 0);
    const first = focusables[0];
    const last = focusables[focusables.length - 1];
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  }

  return (
    <header ref={headerRef} onKeyDown={trapFocus} className="fixed inset-x-0 top-0 z-50">
      {/* Voile sombre derrière le menu : apparaît en fondu, un clic le referme */}
      <AnimatePresence>
        {open && (
          <motion.div
            key="overlay"
            aria-hidden="true"
            onClick={() => setOpenOn(null)}
            className="fixed inset-0 bg-neutral-950/85 backdrop-blur-sm"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0, transition: { duration: 0.4, delay: 0.1 } }}
            transition={{ duration: 0.6, ease: easeOut }}
          />
        )}
      </AnimatePresence>

      {/* Barre transparente en haut de la page ; fond sombre discret dès qu'on fait défiler */}
      <div
        className={`relative z-10 transition-[background-color,backdrop-filter] duration-700 ${
          scrolled && !open
            ? "bg-neutral-950/80 backdrop-blur-md"
            : "bg-transparent [text-shadow:0_1px_12px_rgb(0_0_0/0.45)]"
        }`}
      >
        <div className={`${container} flex items-start justify-between gap-4 py-3 sm:gap-6 sm:py-5 md:py-6`}>
          {/* En haut à gauche, sur deux lignes : métier (liens vers Concept Art et Illustration),
              puis nom (ramène à l'accueil).
              min-w-0 : sur petit écran, le texte passe à la ligne au lieu de pousser le menu hors de l'écran.
              Téléphone (max-sm) : métier en plus petit, pour une barre plus compacte. */}
          <div
            className={`${labelStyle} flex min-w-0 flex-col items-start gap-0.5 break-words text-neutral-100 max-sm:text-[length:calc(0.6rem*var(--type-ui-scale,1))] sm:gap-1`}
          >
            {/* À l'arrivée sur le site : métier puis nom apparaissent l'un après l'autre
                (fondu mot par mot avec léger grain, petit glissement vers le haut). Une seule fois :
                la barre du haut n'est pas rechargée quand on change de page. */}
            <Reveal delay={TITLE_DELAY} distance={10} duration={REVEAL_DURATION}>
              <NavTitle title={t["nav.title"]} path={path} locale={locale} />
            </Reveal>
            {/* Nom en grand ; encore plus grand sur l'accueil */}
            <Reveal delay={NAME_DELAY} distance={10} duration={REVEAL_DURATION}>
              <Link href={localizeHref("/", locale)} className={`block ${focusRing}`}>
                <BlurText
                  as="span"
                  delay={NAME_DELAY}
                  duration={REVEAL_DURATION}
                  stagger={WORD_STAGGER}
                  textKey="nav.name"
                  className={`block leading-tight ${
                    path === "/" ? "text-base sm:text-3xl md:text-4xl" : "text-sm sm:text-2xl md:text-3xl"
                  }`}
                >
                  {t["nav.name"]}
                </BlurText>
              </Link>
            </Reveal>
          </div>

          {/* shrink-0 : FR et Menu ne sont jamais écrasés ni poussés hors de l'écran */}
          <div className="flex shrink-0 items-baseline gap-4 sm:gap-5 md:gap-8">
          {/* Accueil, à partir de la tablette : télécharger le portfolio PDF (s'il existe).
              Sur téléphone, il est dans le menu (manque de place dans la barre). */}
          {portfolio && path === "/" && (
            <a
              href={portfolio.href}
              download={portfolio.fileName}
              className={`hidden sm:inline [font-family:var(--type-body-family,var(--font-geist-sans))] [font-weight:var(--type-body-weight,400)] text-sm uppercase tracking-[0.2em] text-neutral-100 underline decoration-neutral-600 underline-offset-8 transition-colors duration-300 hover:decoration-neutral-100 sm:text-base ${focusRing}`}
            >
              <span {...editable("nav.portfolio")}>
                {shown(t["nav.portfolio"])}
              </span>
              <span aria-hidden="true"> ↓</span>
              <span className="sr-only"> (PDF)</span>
            </a>
          )}
          {/* Choix de la langue (FR / EN), à gauche du bouton Menu */}
          <LanguageSwitcher />

          <div className="relative">
            {/* Bouton Menu : même style que le texte de gauche */}
            <button
              ref={buttonRef}
              type="button"
              onClick={() => setOpenOn(open ? null : pathname)}
              aria-expanded={open}
              aria-controls="site-menu"
              className={`${labelStyle} block text-neutral-100 max-sm:text-[length:calc(0.6rem*var(--type-ui-scale,1))] ${focusRing}`}
            >
              <AnimatePresence mode="wait" initial={false}>
                <motion.span
                  key={open ? "close" : "menu"}
                  className="block"
                  {...editable(open ? "nav.close" : "nav.menu")}
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.2 }}
                >
                  {shown(open ? t["nav.close"] : t["nav.menu"])}
                </motion.span>
              </AnimatePresence>
            </button>

            {/* Liens du menu : sortent du mot "Menu" en fondu */}
            <nav id="site-menu" aria-label={t["a11y.mainMenu"]} className="absolute right-0 top-full pt-8">
              <AnimatePresence>
                {open && (
                  <motion.ul
                    key="links"
                    className="flex flex-col items-end gap-5 text-right"
                    variants={list}
                    initial="closed"
                    animate="open"
                    exit="closed"
                  >
                    {links.map((link, index) => {
                      const active = isActive(path, link.href);
                      return (
                        <motion.li key={link.href} variants={item}>
                          <Link
                            ref={index === 0 ? firstLinkRef : undefined}
                            href={localizeHref(link.href, locale)}
                            onClick={() => setOpenOn(null)}
                            aria-current={active ? "page" : undefined}
                            className={`${labelStyle} whitespace-nowrap transition-colors duration-300 ${focusRing} ${
                              active ? "text-neutral-100" : "text-neutral-400 hover:text-neutral-100"
                            }`}
                          >
                            <span {...editable(link.key)}>{shown(t[link.key])}</span>
                          </Link>
                        </motion.li>
                      );
                    })}
                  </motion.ul>
                )}
              </AnimatePresence>
            </nav>
          </div>
          </div>
        </div>
      </div>
    </header>
  );
}
