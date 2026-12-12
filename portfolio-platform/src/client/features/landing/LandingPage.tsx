import { useRef, useState, type CSSProperties, type MouseEvent, type ReactNode } from 'react';
import { Link } from 'wouter';
import { motion, useReducedMotion, useScroll, useTransform } from 'framer-motion';
import {
  ArrowRight,
  ArrowUpRight,
  Check,
  Code2,
  Dribbble,
  FolderKanban,
  Github,
  Globe2,
  Instagram,
  LayoutTemplate,
  Menu,
  MonitorSmartphone,
  MousePointer2,
  Palette,
  Play,
  Send,
  Sparkles,
  X,
  Zap,
  type LucideIcon,
} from 'lucide-react';
import { Button, Badge, cn } from '@/client/components/ui';
import { TEMPLATES, type TemplateDefinition } from '@/shared/templates';
import { DocumentRenderer } from '@/client/components/renderer/DocumentRenderer';
import type { SectionType, Theme } from '@/shared/types';

const EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];
const HERO_SCROLL_OFFSET: ['start start', 'end start'] = ['start start', 'end start'];

const NAV_LINKS = [
  { label: 'Шаблоны', href: '#templates' },
  { label: 'Возможности', href: '#features' },
  { label: 'Как это работает', href: '#how' },
  { label: 'Примеры', href: '#examples' },
] as const;

const SHOWCASE_SLUGS = [
  'mira-design',
  'north-dev',
  'sonar-audio',
  'atlas-studio',
  'noir-photo',
  'forma-business',
] as const;

function templateBySlug(slug: string): TemplateDefinition {
  return TEMPLATES.find((template) => template.slug === slug) ?? TEMPLATES[0];
}

const SHOWCASE_TEMPLATES = SHOWCASE_SLUGS.map(templateBySlug);
const HERO_TEMPLATE = templateBySlug('mira-design');

const PALETTES = [
  { name: 'Фиолет', primary: '#7c5cff', accent: '#9df5c4' },
  { name: 'Мята', primary: '#34d399', accent: '#a78bfa' },
  { name: 'Коралл', primary: '#ff8a7a', accent: '#fcd34d' },
] as const;

const FONTS = [
  { name: 'Manrope', value: 'Manrope, Inter, sans-serif' },
  { name: 'Playfair', value: 'Playfair Display, Georgia, serif' },
  { name: 'Inter', value: 'Inter, system-ui, sans-serif' },
] as const;

const SECTION_CHIPS: { label: string; type: SectionType }[] = [
  { label: 'Обложка', type: 'hero' },
  { label: 'Кейс', type: 'projectShowcase' },
  { label: 'Галерея', type: 'gallery' },
  { label: 'Навыки', type: 'skills' },
  { label: 'Призыв', type: 'cta' },
];

const PREVIEW_OFFSETS = [0, 520, 900, 1300, 1650] as const;

const FEATURES: { icon: LucideIcon; title: string; text: string; className: string }[] = [
  {
    icon: MousePointer2,
    title: 'Визуальный конструктор',
    text: 'Собирайте страницу блоками и видите результат сразу. Никаких догадок о том, как это будет выглядеть.',
    className: 'lg:col-span-3',
  },
  {
    icon: LayoutTemplate,
    title: 'Шаблоны под задачу',
    text: 'Основа для дизайнера, разработчика, музыканта или студии. Меняйте всё: от ритма сетки до последнего пикселя.',
    className: 'lg:col-span-3',
  },
  {
    icon: FolderKanban,
    title: 'Управление проектами',
    text: 'Обложки, ссылки, инструменты и категории. Одна библиотека работ для всех страниц портфолио.',
    className: 'lg:col-span-2',
  },
  {
    icon: Palette,
    title: 'Свобода дизайна',
    text: 'Цвета, шрифты, радиусы, отступы и анимации. Сделайте так, чтобы сайт звучал как вы.',
    className: 'lg:col-span-2',
  },
  {
    icon: Globe2,
    title: 'Публикация в один клик',
    text: 'Готовая ссылка, свой домен и корректный вид на любом экране. Показывайте работу миру сразу.',
    className: 'lg:col-span-2',
  },
];

const STEPS = [
  {
    title: 'Выберите основу',
    text: 'Начните с шаблона под вашу профессию или соберите страницу с чистого листа.',
  },
  {
    title: 'Заполните блоками',
    text: 'Добавляйте секции, правьте тексты, цвета и типографику в одном окне редактора.',
  },
  {
    title: 'Добавьте проекты',
    text: 'Загрузите обложки, описания и ссылки. Галереи и кейсы соберутся автоматически.',
  },
  {
    title: 'Опубликуйте',
    text: 'Получите адрес сайта, подключите домен и делитесь портфолио уже сегодня.',
  },
] as const;

const ADVANTAGES: { icon: LucideIcon; title: string; text: string }[] = [
  {
    icon: Sparkles,
    title: 'Свобода',
    text: 'Никаких жёстких рамок. Каждый блок можно заменить, убрать или сделать главным.',
  },
  {
    icon: Zap,
    title: 'Простота',
    text: 'Понятная логика вместо длинных инструкций. Первый результат — за пару минут.',
  },
  {
    icon: MonitorSmartphone,
    title: 'Адаптивность',
    text: 'Сайт одинаково хорошо выглядит на телефоне, планшете и большом мониторе.',
  },
  {
    icon: Code2,
    title: 'Без кода',
    text: 'Не нужны разработчик, хостинг и ручная вёрстка. Всё управление остаётся визуальным.',
  },
];

const SOCIALS: { label: string; href: string; icon: LucideIcon }[] = [
  { label: 'Telegram', href: 'https://t.me', icon: Send },
  { label: 'Instagram', href: 'https://instagram.com', icon: Instagram },
  { label: 'Dribbble', href: 'https://dribbble.com', icon: Dribbble },
  { label: 'GitHub', href: 'https://github.com', icon: Github },
];

type CtaVariant = 'primary' | 'ghost' | 'subtle' | 'mint';

function CtaLink({
  to,
  children,
  variant = 'primary',
  className,
  style,
}: {
  to: string;
  children: ReactNode;
  variant?: CtaVariant;
  className?: string;
  style?: CSSProperties;
}) {
  const variantClass: Record<CtaVariant, string> = {
    primary: 'pf-btn-primary',
    ghost: 'pf-btn-ghost',
    subtle: 'pf-btn-subtle',
    mint: 'pf-btn-mint',
  };
  return (
    <Link to={to} className={cn('pf-btn', variantClass[variant], className)} style={style}>
      {children}
    </Link>
  );
}

function Reveal({
  children,
  className,
  delay = 0,
  reduce,
}: {
  children: ReactNode;
  className?: string;
  delay?: number;
  reduce: boolean;
}) {
  return (
    <motion.div
      className={className}
      initial={reduce ? false : { opacity: 0, y: 24 }}
      whileInView={reduce ? undefined : { opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.15 }}
      transition={{ duration: 0.6, delay, ease: EASE }}
    >
      {children}
    </motion.div>
  );
}

function SectionIntro({
  eyebrow,
  title,
  text,
  align = 'left',
}: {
  eyebrow: string;
  title: ReactNode;
  text: string;
  align?: 'left' | 'center';
}) {
  return (
    <div className={cn('max-w-2xl', align === 'center' && 'mx-auto text-center')}>
      <span className="inline-flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.2em] text-violet-200/80">
        <span className="h-1.5 w-1.5 rounded-full bg-[#9df5c4]" />
        {eyebrow}
      </span>
      <h2 className="mt-4 font-display text-[clamp(2rem,4.4vw,3.6rem)] font-extrabold leading-[1.04] tracking-[-0.05em]">
        {title}
      </h2>
      <p className="mt-5 max-w-xl text-sm leading-relaxed text-white/50 sm:text-base">{text}</p>
    </div>
  );
}

function FeatureCard({
  icon: Icon,
  title,
  text,
  className,
  children,
  reduce,
}: {
  icon: LucideIcon;
  title: string;
  text: string;
  className?: string;
  children?: ReactNode;
  reduce: boolean;
}) {
  return (
    <div
      className={cn(
        'pf-card group relative flex h-full flex-col overflow-hidden p-6',
        !reduce && 'transition-transform duration-500 hover:-translate-y-1 hover:border-violet-400/30',
        className,
      )}
    >
      <div className="mb-5 inline-flex h-10 w-10 items-center justify-center rounded-xl border border-violet-400/20 bg-violet-400/10 text-violet-200">
        <Icon size={19} strokeWidth={1.8} />
      </div>
      <h3 className="font-display text-lg font-bold tracking-tight">{title}</h3>
      <p className="mt-2 text-sm leading-relaxed text-white/50">{text}</p>
      {children ? <div className="mt-auto pt-7">{children}</div> : null}
    </div>
  );
}

export default function LandingPage() {
  const reduceMotion = useReducedMotion() ?? false;
  const heroRef = useRef<HTMLElement>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const [paletteIndex, setPaletteIndex] = useState(0);
  const [fontIndex, setFontIndex] = useState(0);
  const [activeChipIndex, setActiveChipIndex] = useState(0);
  const [tilt, setTilt] = useState({ rotateX: 0, rotateY: 0 });

  const { scrollYProgress } = useScroll({
    target: heroRef,
    offset: HERO_SCROLL_OFFSET,
  });
  const heroY = useTransform(scrollYProgress, [0, 1], [0, 90]);

  const palette = PALETTES[paletteIndex];
  const font = FONTS[fontIndex];
  const activeChip = SECTION_CHIPS[activeChipIndex];
  const selectedId =
    HERO_TEMPLATE.document.sections.find((section) => section.type === activeChip.type)?.id ?? null;

  const previewTheme: Theme = {
    ...HERO_TEMPLATE.theme,
    primary: palette.primary,
    accent: palette.accent,
    fontHeading: font.value,
  };
  const previewOffset = PREVIEW_OFFSETS[activeChipIndex] ?? 0;
  const previewTransition = reduceMotion
    ? undefined
    : 'transform 600ms cubic-bezier(0.22, 1, 0.36, 1)';

  function handleTilt(event: MouseEvent<HTMLDivElement>) {
    if (reduceMotion) return;
    const rect = event.currentTarget.getBoundingClientRect();
    const x = (event.clientX - rect.left) / rect.width - 0.5;
    const y = (event.clientY - rect.top) / rect.height - 0.5;
    setTilt({ rotateX: -y * 7, rotateY: x * 9 });
  }

  function resetTilt() {
    setTilt({ rotateX: 0, rotateY: 0 });
  }

  return (
    <div className="min-h-screen bg-ink-950 text-paper">
      <header className="sticky top-0 z-50 w-full">
        <div className="pf-glass">
          <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
            <Link
              to="/"
              className="font-display text-xl font-extrabold tracking-[-0.07em] sm:text-2xl"
              aria-label="formica. — на главную"
            >
              formica<span className="text-violet-400">.</span>
            </Link>

            <nav className="hidden items-center gap-7 lg:flex" aria-label="Основная навигация">
              {NAV_LINKS.map((link) => (
                <a
                  key={link.href}
                  href={link.href}
                  className="text-sm text-white/55 transition-colors hover:text-white"
                >
                  {link.label}
                </a>
              ))}
            </nav>

            <div className="hidden items-center gap-2 lg:flex">
              <CtaLink to="/login" variant="subtle" style={{ padding: '9px 14px' }}>
                Войти
              </CtaLink>
              <CtaLink to="/register" variant="primary" style={{ padding: '10px 16px' }}>
                Создать портфолио
                <ArrowRight size={15} />
              </CtaLink>
            </div>

            <Button
              variant="ghost"
              style={{ padding: 10 }}
              className="lg:hidden"
              onClick={() => setMenuOpen((open) => !open)}
              aria-label={menuOpen ? 'Закрыть меню' : 'Открыть меню'}
              aria-expanded={menuOpen}
              aria-controls="mobile-menu"
            >
              {menuOpen ? <X size={20} /> : <Menu size={20} />}
            </Button>
          </div>
        </div>

        {menuOpen ? (
          <div id="mobile-menu" className="pf-glass absolute left-3 right-3 top-full mt-2 rounded-2xl p-4 lg:hidden">
            <nav className="grid gap-1" aria-label="Мобильная навигация">
              {NAV_LINKS.map((link) => (
                <a
                  key={link.href}
                  href={link.href}
                  onClick={() => setMenuOpen(false)}
                  className="rounded-xl px-3 py-3 text-sm text-white/70 transition-colors hover:bg-white/5 hover:text-white"
                >
                  {link.label}
                </a>
              ))}
            </nav>
            <div className="mt-3 grid gap-2 border-t border-white/10 pt-4">
              <CtaLink to="/login" variant="ghost" className="w-full">
                Войти
              </CtaLink>
              <CtaLink to="/register" variant="primary" className="w-full">
                Создать портфолио
                <ArrowRight size={15} />
              </CtaLink>
            </div>
          </div>
        ) : null}
      </header>

      <main>
        <section ref={heroRef} id="top" className="pf-noise relative overflow-hidden pb-20 pt-28 sm:pt-36 lg:pb-32 lg:pt-44">
          <div
            aria-hidden
            className="pf-aurora -left-40 -top-40 h-[420px] w-[420px]"
            style={{ background: 'rgba(124, 92, 255, 0.42)' }}
          />
          <div
            aria-hidden
            className="pf-aurora -right-40 top-32 h-[380px] w-[380px]"
            style={{ background: 'rgba(45, 212, 191, 0.24)' }}
          />
          <div
            aria-hidden
            className="pf-aurora left-1/3 top-64 h-[300px] w-[300px]"
            style={{ background: 'rgba(168, 85, 247, 0.18)' }}
          />

          <div className="relative mx-auto grid max-w-7xl items-center gap-14 px-4 sm:px-6 lg:grid-cols-[minmax(0,0.95fr)_minmax(0,1.05fr)] lg:gap-16 lg:px-8">
            <div>
              <Badge tone="violet">
                <Sparkles size={12} />
                Портфолио, которое говорят за вас
              </Badge>

              <h1 className="mt-7 font-display text-[clamp(2.65rem,7vw,6.4rem)] font-extrabold leading-[0.94] tracking-[-0.065em]">
                Ваша работа.
                <br />
                <span className="pf-gradient-text">Ваши правила.</span>
              </h1>

              <p className="mt-7 max-w-xl text-base leading-relaxed text-white/55 sm:text-lg">
                FORMICA — визуальный конструктор портфолио. Выберите шаблон, соберите страницу из блоков
                и опубликуйте сайт, который выглядит как дорогой личный бренд. Без кода и долгих сборок.
              </p>

              <div className="mt-9 flex flex-wrap items-center gap-3">
                <CtaLink to="/register" variant="primary" style={{ padding: '15px 22px' }}>Создать портфолио <ArrowRight size={17} /></CtaLink>
                <a href="#examples" className="pf-btn pf-btn-ghost" style={{ padding: '15px 20px' }}><Play size={15} /> Посмотреть примеры</a>
              </div>

              <div className="mt-10 flex flex-wrap gap-x-6 gap-y-3 text-xs text-white/45">
                {['Готово за 5 минут', 'Без кода', 'Своя ссылка'].map((item) => (
                  <span key={item} className="inline-flex items-center gap-2">
                    <Check size={14} className="text-[#9df5c4]" />
                    {item}
                  </span>
                ))}
              </div>
            </div>

            <motion.div className="relative" style={reduceMotion ? undefined : { y: heroY }}>
              <div className="relative" style={{ perspective: 1400 }}>
                <motion.div
                  initial={false}
                  animate={reduceMotion ? undefined : { rotateX: tilt.rotateX, rotateY: tilt.rotateY }}
                  transition={{ type: 'spring', stiffness: 180, damping: 22 }}
                  onMouseMove={handleTilt}
                  onMouseLeave={resetTilt}
                  style={{ transformStyle: 'preserve-3d' }}
                  className="will-change-transform"
                >
                  <div className="pf-panel rounded-[26px] p-2 shadow-[0_50px_120px_-40px_rgba(0,0,0,0.9)] sm:rounded-[32px]">
                    <div className="flex items-center justify-between gap-3 rounded-t-[20px] border-b border-white/8 bg-white/[0.02] px-4 py-3">
                      <div className="flex items-center gap-2">
                        <span className="h-2.5 w-2.5 rounded-full bg-[#ff8a7a]/70" />
                        <span className="h-2.5 w-2.5 rounded-full bg-[#fcd34d]/70" />
                        <span className="h-2.5 w-2.5 rounded-full bg-[#9df5c4]/70" />
                      </div>
                      <span className="hidden text-[11px] text-white/40 sm:block">
                        formica. / редактор / {activeChip.label.toLowerCase()}
                      </span>
                      <Badge>Черновик</Badge>
                    </div>

                    <div className="grid grid-cols-1 overflow-hidden rounded-b-[20px] lg:grid-cols-[148px_minmax(0,1fr)_196px]">
                      <div className="order-2 border-t border-white/8 p-3 lg:order-1 lg:border-r lg:border-t-0">
                        <p className="pf-label mb-3 hidden px-1 lg:block">Структура</p>
                        <div className="pf-scroll flex gap-2 overflow-x-auto lg:flex-col lg:overflow-visible">
                          {SECTION_CHIPS.map((chip, index) => (
                            <button key={chip.type} type="button" onClick={() => setActiveChipIndex(index)} aria-pressed={index === activeChipIndex} className={cn(
                              'shrink-0 rounded-lg border px-3 py-2 text-left text-[11px] transition-colors',
                              index === activeChipIndex
                                ? 'border-violet-400/40 bg-violet-400/15 text-white'
                                : 'border-white/8 bg-white/[0.02] text-white/45 hover:text-white/80',
                            )}>
                              {chip.label}
                            </button>
                          ))}
                        </div>
                        <div className="mt-4 hidden rounded-xl border border-dashed border-white/12 p-3 text-[11px] leading-relaxed text-white/35 lg:block">
                          Нажмите на блок, чтобы перейти к нему в предпросмотре.
                        </div>
                      </div>

                      <div className="order-1 relative h-[260px] overflow-hidden bg-[#0b0b10] sm:h-[330px] lg:order-2 lg:h-[430px]">
                        <div className="pointer-events-none absolute inset-0 overflow-hidden">
                          <div
                            className="absolute left-0 top-0"
                            style={{
                              width: 1440,
                              transform: `scale(0.42) translateY(${-previewOffset}px)`,
                              transformOrigin: 'top left',
                              transition: previewTransition,
                            }}
                          >
                            <DocumentRenderer document={HERO_TEMPLATE.document} theme={previewTheme} device="desktop" interactive={false} selectedId={selectedId} />
                          </div>
                        </div>
                        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-[#0b0b10] to-transparent" />
                        <div className="pointer-events-none absolute left-3 top-3 rounded-lg border border-white/10 bg-black/50 px-2.5 py-1.5 text-[10px] text-white/55 backdrop-blur-sm">
                          Предпросмотр · 1440 px
                        </div>
                      </div>

                      <div className="order-3 border-t border-white/8 p-4 lg:border-l lg:border-t-0">
                        <div className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.12em] text-white/45">
                          <Palette size={13} />
                          Настройки
                        </div>
                        <p className="pf-label mt-5">Цветовая пара</p>
                        <div className="flex gap-2">
                          {PALETTES.map((item, index) => (
                            <button key={item.name} type="button" onClick={() => setPaletteIndex(index)} aria-label={`Цветовая пара: ${item.name}`} aria-pressed={index === paletteIndex} className={cn(
                              'h-8 w-8 rounded-full border-2 transition-transform',
                              index === paletteIndex ? 'scale-110 border-white' : 'border-white/20 hover:scale-105',
                            )} style={{ background: `linear-gradient(135deg, ${item.primary}, ${item.accent})` }} />
                          ))}
                        </div>
                        <p className="pf-label mt-5">Типографика</p>
                        <div className="grid grid-cols-3 gap-1.5">
                          {FONTS.map((item, index) => (
                            <button key={item.name} type="button" onClick={() => setFontIndex(index)} aria-pressed={index === fontIndex} className={cn(
                              'rounded-lg border px-1.5 py-2 text-[10px] transition-colors',
                              index === fontIndex
                                ? 'border-violet-400/50 bg-violet-400/15 text-white'
                                : 'border-white/8 text-white/45 hover:text-white/80',
                            )}>
                              {item.name}
                            </button>
                          ))}
                        </div>
                        <div className="mt-5 rounded-xl border border-white/8 bg-white/[0.02] p-3">
                          <div className="flex items-center justify-between text-[10px] text-white/40">
                            <span>Размер заголовка</span>
                            <span>{64 + fontIndex * 8} px</span>
                          </div>
                          <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-white/8">
                            <div
                              className="h-full rounded-full bg-gradient-to-r from-violet-400 to-[#9df5c4]"
                              style={{ width: `${62 + fontIndex * 16}%` }}
                            />
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                </motion.div>
              </div>
              <div
                aria-hidden
                className="pointer-events-none absolute -bottom-8 left-8 right-8 h-16 rounded-full bg-violet-500/25 blur-3xl"
              />
            </motion.div>
          </div>
        </section>

        <section id="examples" className="relative scroll-mt-24 overflow-hidden border-t border-white/5 py-24 sm:py-32">
          <div id="templates" className="absolute -top-24 scroll-mt-24" aria-hidden />
          <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="flex flex-col gap-8 lg:flex-row lg:items-end lg:justify-between">
              <Reveal reduce={reduceMotion}>
                <SectionIntro
                  eyebrow="Живые шаблоны"
                  title="Найдите свой старт за минуту"
                  text="Каждый шаблон — рабочий сайт, а не картинка. Откройте демо или сразу возьмите основу за основу своего портфолио."
                />
              </Reveal>
              <Reveal reduce={reduceMotion} delay={0.1}>
                <CtaLink to="/register" variant="ghost" style={{ padding: '12px 16px' }}>
                  Начать с нуля
                  <ArrowRight size={15} />
                </CtaLink>
              </Reveal>
            </div>

            <div className="mt-14 grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
              {SHOWCASE_TEMPLATES.map((template, index) => (
                <Reveal key={template.slug} reduce={reduceMotion} delay={Math.min(index, 4) * 0.06} className="h-full">
                  <article
                    className={cn(
                      'pf-card flex h-full flex-col overflow-hidden',
                      !reduceMotion && 'transition duration-500 hover:-translate-y-1.5 hover:border-violet-400/30',
                    )}
                  >
                    <div className="relative h-48 overflow-hidden border-b border-white/6 bg-[#0b0b10] sm:h-56">
                      <div
                        className="pointer-events-none absolute left-0 top-0"
                        style={{ width: 1100, transform: 'scale(0.34)', transformOrigin: 'top left' }}
                      >
                        <DocumentRenderer document={template.document} theme={template.theme} device="desktop" interactive={false} />
                      </div>
                      <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-transparent via-transparent to-[#0b0b10]/85" />
                      <div className="absolute left-4 top-4">
                        <Badge tone="violet">{template.category}</Badge>
                      </div>
                      <span className="absolute bottom-3 right-4 font-display text-xs font-bold text-white/30">
                        0{index + 1}
                      </span>
                    </div>

                    <div className="flex flex-1 flex-col p-5">
                      <h3 className="font-display text-xl font-bold tracking-tight">{template.name}</h3>
                      <p className="mt-2 flex-1 text-sm leading-relaxed text-white/50">{template.description}</p>
                      <div className="mt-5 flex flex-wrap gap-2">
                        <CtaLink to={`/templates/${template.slug}`} variant="ghost" style={{ padding: '9px 12px', fontSize: 12 }}>
                          Демо <ArrowUpRight size={14} />
                        </CtaLink>
                        <CtaLink to={`/register?template=${template.slug}`} variant="primary" style={{ padding: '9px 12px', fontSize: 12 }}>
                          Использовать <ArrowRight size={14} />
                        </CtaLink>
                      </div>
                    </div>
                  </article>
                </Reveal>
              ))}
            </div>
          </div>
        </section>

        <section id="features" className="relative scroll-mt-24 border-t border-white/5 py-24 sm:py-32">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <Reveal reduce={reduceMotion}>
              <SectionIntro
                eyebrow="Возможности"
                title="Всё нужное. Ничего лишнего."
                text="FORMICA заменяет дизайнера, вёрстку и хостинг на понятный рабочий процесс: от первой идеи до живой ссылки."
              />
            </Reveal>

            <div className="mt-14 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-6">
              {FEATURES.map((feature, index) => (
                <Reveal
                  key={feature.title}
                  reduce={reduceMotion}
                  delay={Math.min(index, 4) * 0.05}
                  className={feature.className}
                >
                  <FeatureCard {...feature} reduce={reduceMotion}>
                    {index === 0 ? (
                      <div className="rounded-2xl border border-white/8 bg-[#0b0b10] p-4">
                        <div className="flex gap-1.5">
                          <span className="h-2 w-2 rounded-full bg-white/20" />
                          <span className="h-2 w-2 rounded-full bg-white/20" />
                          <span className="h-2 w-2 rounded-full bg-white/20" />
                        </div>
                        <div className="mt-4 grid grid-cols-[78px_minmax(0,1fr)] gap-3">
                          <div className="space-y-2">
                            <div className="rounded-md border border-violet-400/30 bg-violet-400/10 px-2 py-1.5 text-[9px] text-violet-100">
                              Обложка
                            </div>
                            <div className="rounded-md border border-white/8 px-2 py-1.5 text-[9px] text-white/40">
                              Проекты
                            </div>
                            <div className="rounded-md border border-white/8 px-2 py-1.5 text-[9px] text-white/40">
                              Контакты
                            </div>
                          </div>
                          <div className="rounded-xl bg-gradient-to-br from-violet-500/20 to-[#9df5c4]/10 p-4">
                            <div className="h-1.5 w-14 rounded-full bg-violet-300/60" />
                            <div className="mt-3 h-3 w-4/5 rounded-full bg-white/70" />
                            <div className="mt-2 h-2 w-3/5 rounded-full bg-white/20" />
                            <div className="mt-5 flex gap-2">
                              <span className="h-6 w-16 rounded-md bg-violet-500" />
                              <span className="h-6 w-12 rounded-md border border-white/15" />
                            </div>
                          </div>
                        </div>
                      </div>
                    ) : null}

                    {index === 1 ? (
                      <div className="relative h-28">
                        <div className="absolute left-0 top-2 h-20 w-3/5 -rotate-3 rounded-xl border border-white/10 bg-gradient-to-br from-[#fdf7ff] to-[#f5d0fe] p-3">
                          <div className="h-1.5 w-10 rounded bg-[#20162d]/25" />
                          <div className="mt-2 h-2 w-4/5 rounded bg-[#20162d]/70" />
                        </div>
                        <div className="absolute left-1/4 top-5 h-20 w-3/5 rotate-2 rounded-xl border border-white/10 bg-[#0a0f0d] p-3">
                          <div className="h-1.5 w-10 rounded bg-[#4ade80]/60" />
                          <div className="mt-2 h-2 w-4/5 rounded bg-white/70" />
                        </div>
                        <div className="absolute right-0 top-0 h-20 w-3/5 rotate-6 rounded-xl border border-white/10 bg-[radial-gradient(circle_at_20%_20%,#312e81,#09090b_60%)] p-3">
                          <div className="h-1.5 w-10 rounded bg-[#22d3ee]/60" />
                          <div className="mt-2 h-2 w-4/5 rounded bg-white/70" />
                        </div>
                      </div>
                    ) : null}

                    {index === 2 ? (
                      <div className="space-y-2">
                        {['Бренд-айдентика', 'Мобильное приложение', 'Кампания 2026'].map((item, itemIndex) => (
                          <div key={item} className="flex items-center gap-3 rounded-lg border border-white/8 bg-white/[0.02] p-2.5">
                            <span className="h-7 w-7 shrink-0 rounded-md bg-gradient-to-br from-violet-500/60 to-[#9df5c4]/30" />
                            <div className="min-w-0 flex-1">
                              <div className="truncate text-[11px] text-white/70">{item}</div>
                              <div className="mt-1.5 h-1 rounded-full bg-white/8">
                                <div className="h-full rounded-full bg-violet-400/70" style={{ width: `${88 - itemIndex * 22}%` }} />
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    ) : null}

                    {index === 3 ? (
                      <div className="flex items-end justify-between gap-4">
                        <div className="flex gap-1.5">
                          {['#7c5cff', '#9df5c4', '#ff8a7a', '#fcd34d'].map((color) => (
                            <span key={color} className="h-8 w-8 rounded-full border border-white/15" style={{ background: color }} />
                          ))}
                        </div>
                        <div className="text-right">
                          <div className="font-display text-2xl font-bold tracking-tight">Aa</div>
                          <div className="text-[10px] text-white/35">Manrope / Playfair</div>
                        </div>
                      </div>
                    ) : null}

                    {index === 4 ? (
                      <div className="rounded-xl border border-white/8 bg-[#0b0b10] p-3">
                        <div className="flex items-center justify-between gap-2">
                          <span className="truncate text-xs text-white/45">formica.app/your-name</span>
                          <span className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#9df5c4]/15 text-[#9df5c4]"><Check size={13} /></span>
                        </div>
                        <div className="mt-3 flex items-center gap-2 text-[10px] text-white/35"><Globe2 size={12} /> Опубликовано · SSL · адаптивно</div>
                      </div>
                    ) : null}
                  </FeatureCard>
                </Reveal>
              ))}
            </div>
          </div>
        </section>

        <section id="how" className="relative scroll-mt-24 overflow-hidden border-t border-white/5 py-24 sm:py-32">
          <div
            aria-hidden
            className="pf-aurora -left-56 bottom-0 h-[360px] w-[360px]"
            style={{ background: 'rgba(124, 92, 255, 0.18)' }}
          />
          <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <Reveal reduce={reduceMotion}>
              <SectionIntro eyebrow="Как это работает" title="Четыре шага до портфолио" text="Мы убрали всё, что мешает начать. Ниже — весь путь от пустого экрана до сайта, которым не стыдно поделиться." align="center" />
            </Reveal>

            <div className="relative mt-16 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <div className="pointer-events-none absolute left-8 right-8 top-9 hidden h-px bg-gradient-to-r from-violet-500/10 via-violet-400/40 to-[#9df5c4]/20 lg:block" />
              {STEPS.map((step, index) => (
                <Reveal key={step.title} reduce={reduceMotion} delay={index * 0.08}>
                  <div className="relative h-full rounded-2xl border border-white/8 bg-white/[0.025] p-6">
                    <div className="relative z-10 inline-flex h-12 w-12 items-center justify-center rounded-full border border-violet-400/30 bg-ink-900 font-display text-sm font-bold text-violet-200">
                      0{index + 1}
                    </div>
                    <h3 className="mt-6 font-display text-lg font-bold tracking-tight">{step.title}</h3>
                    <p className="mt-2 text-sm leading-relaxed text-white/50">{step.text}</p>
                  </div>
                </Reveal>
              ))}
            </div>

            <Reveal reduce={reduceMotion} className="mt-10 text-center">
              <CtaLink to="/register" variant="mint" style={{ padding: '14px 22px' }}>Начать бесплатно <ArrowRight size={16} /></CtaLink>
            </Reveal>
          </div>
        </section>

        <section className="relative border-t border-white/5 py-24 sm:py-32">
          <div className="mx-auto grid max-w-7xl gap-14 px-4 sm:px-6 lg:grid-cols-[minmax(0,0.85fr)_minmax(0,1.15fr)] lg:items-center lg:gap-20 lg:px-8">
            <Reveal reduce={reduceMotion}>
              <SectionIntro
                eyebrow="Почему FORMICA"
                title="Свобода без хаоса"
                text="Вы получаете контроль над дизайном и спокойствие за техническую часть. Ни один блок не ломает общий ритм сайта."
              />
              <div className="mt-10 grid grid-cols-3 gap-3">
                {[
                  { value: '5 мин', label: 'до первой публикации' },
                  { value: '100%', label: 'контроль над деталями' },
                  { value: '0', label: 'строк кода' },
                ].map((stat) => (
                  <div key={stat.label} className="rounded-2xl border border-white/8 bg-white/[0.025] p-4">
                    <div className="pf-gradient-text font-display text-2xl font-extrabold tracking-tight sm:text-3xl">
                      {stat.value}
                    </div>
                    <div className="mt-2 text-[11px] leading-snug text-white/40">{stat.label}</div>
                  </div>
                ))}
              </div>
            </Reveal>

            <div className="grid gap-4 sm:grid-cols-2">
              {ADVANTAGES.map((advantage, index) => (
                <Reveal key={advantage.title} reduce={reduceMotion} delay={index * 0.06}>
                  <FeatureCard {...advantage} reduce={reduceMotion} className="min-h-[190px]" />
                </Reveal>
              ))}
            </div>
          </div>
        </section>

        <section id="start" className="scroll-mt-24 px-4 pb-24 sm:px-6 sm:pb-32 lg:px-8">
          <Reveal reduce={reduceMotion} className="mx-auto max-w-7xl">
            <div className="pf-noise relative overflow-hidden rounded-[32px] border border-white/10 bg-[linear-gradient(120deg,#5b21b6,#7c5cff_48%,#2dd4bf)] p-8 sm:p-14">
              <div
                aria-hidden
                className="pf-aurora -left-20 -top-24 h-[320px] w-[320px]"
                style={{ background: 'rgba(255,255,255,0.34)' }}
              />
              <div
                aria-hidden
                className="pf-aurora -bottom-28 right-0 h-[360px] w-[360px]"
                style={{ background: 'rgba(8,8,11,0.45)' }}
              />
              <div className="relative flex flex-col gap-8 lg:flex-row lg:items-end lg:justify-between">
                <div className="max-w-2xl">
                  <Badge tone="success">Старт бесплатный</Badge>
                  <h2 className="mt-6 font-display text-[clamp(2.1rem,5vw,4.4rem)] font-extrabold leading-[1.02] tracking-[-0.055em] text-white">
                    Пора показать работу миру.
                  </h2>
                  <p className="mt-5 max-w-lg text-sm leading-relaxed text-white/80 sm:text-base">
                    Выберите шаблон, добавьте свои проекты и получите портфолио, которое работает на вас —
                    пока вы занимаетесь делом.
                  </p>
                </div>
                <div className="flex flex-wrap gap-3">
                  <CtaLink to="/register" variant="mint" style={{ padding: '15px 22px' }}>
                    Создать портфолио <ArrowRight size={17} />
                  </CtaLink>
                  <a
                    href="#examples"
                    className="pf-btn pf-btn-ghost"
                    style={{ padding: '15px 20px', borderColor: 'rgba(255,255,255,0.25)', background: 'rgba(255,255,255,0.1)' }}
                  >
                    Смотреть шаблоны
                  </a>
                </div>
              </div>
            </div>
          </Reveal>
        </section>
      </main>

      <footer className="border-t border-white/5 py-14">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid gap-10 sm:grid-cols-2 lg:grid-cols-[1.4fr_1fr_1fr_1fr]">
            <div>
              <Link to="/" className="font-display text-2xl font-extrabold tracking-[-0.07em]">
                formica<span className="text-violet-400">.</span>
              </Link>
              <p className="mt-4 max-w-xs text-sm leading-relaxed text-white/45">
                Конструктор портфолио для людей, которые делают работу и хотят, чтобы её видели.
              </p>
              <div className="mt-6 flex flex-wrap gap-2">
                {SOCIALS.map((social) => (
                  <a key={social.label} href={social.href} target="_blank" rel="noreferrer" aria-label={social.label} className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-white/8 text-white/45 transition-colors hover:border-violet-400/30 hover:text-white">
                    <social.icon size={16} />
                  </a>
                ))}
              </div>
            </div>

            <div>
              <h3 className="text-xs font-semibold uppercase tracking-[0.16em] text-white/35">Навигация</h3>
              <ul className="mt-4 space-y-3 text-sm text-white/55">
                {NAV_LINKS.map((link) => (
                  <li key={link.href}><a href={link.href} className="transition-colors hover:text-white">{link.label}</a></li>
                ))}
              </ul>
            </div>

            <div>
              <h3 className="text-xs font-semibold uppercase tracking-[0.16em] text-white/35">Продукт</h3>
              <ul className="mt-4 space-y-3 text-sm text-white/55">
                <li><Link to="/register" className="transition-colors hover:text-white">Создать портфолио</Link></li>
                <li><Link to="/login" className="transition-colors hover:text-white">Войти в аккаунт</Link></li>
                <li><a href="#how" className="transition-colors hover:text-white">Как это работает</a></li>
              </ul>
            </div>

            <div>
              <h3 className="text-xs font-semibold uppercase tracking-[0.16em] text-white/35">Контакты</h3>
              <ul className="mt-4 space-y-3 text-sm text-white/55">
                <li><a href="mailto:hello@formica.app" className="inline-flex items-center gap-2 transition-colors hover:text-white">hello@formica.app <ArrowUpRight size={13} /></a></li>
                <li><a href="https://t.me" target="_blank" rel="noreferrer" className="inline-flex items-center gap-2 transition-colors hover:text-white">Telegram <ArrowUpRight size={13} /></a></li>
              </ul>
            </div>
          </div>

          <div className="mt-12 flex flex-col gap-3 border-t border-white/8 pt-6 text-xs text-white/30 sm:flex-row sm:items-center sm:justify-between">
            <span>© 2026 FORMICA. Все права защищены.</span>
            <span>Сделано для тех, кто показывает результат.</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
