import { createId, createSection, DEFAULT_THEME } from './registry';
import type { PageDocument, Section, SectionStyle, SectionType, Theme } from './types';

export interface TemplateDefinition {
  slug: string;
  name: string;
  category: string;
  description: string;
  theme: Theme;
  document: PageDocument;
  tags: string[];
}

interface SectionInput {
  props?: Record<string, unknown>;
  style?: SectionStyle;
  responsive?: Section['responsive'];
}

function s(type: SectionType, input: SectionInput = {}): Section {
  return createSection(type, {
    props: input.props ?? {},
    style: input.style ?? {},
    responsive: input.responsive ?? {},
  });
}

const dark: Theme = { ...DEFAULT_THEME };

const light: Theme = {
  ...DEFAULT_THEME,
  primary: '#3b5bdb',
  accent: '#e8b04b',
  background: '#f6f4ef',
  surface: '#ffffff',
  text: '#15151a',
  muted: '#66636f',
  radius: 18,
};

const warm: Theme = {
  ...DEFAULT_THEME,
  primary: '#b4532a',
  accent: '#e7c27d',
  background: '#17120f',
  surface: '#241b16',
  text: '#fff6ea',
  muted: '#c7b3a3',
  fontHeading: 'Playfair Display, Georgia, serif',
  radius: 8,
};

const violet: Theme = {
  ...DEFAULT_THEME,
  primary: '#8b5cf6',
  accent: '#f0abfc',
  background: '#0d0916',
  surface: '#191128',
  text: '#faf5ff',
  muted: '#b5a7c9',
  radius: 30,
};

export const TEMPLATES: TemplateDefinition[] = [
  {
    slug: 'atlas-studio',
    name: 'Atlas Studio',
    category: 'Креативные студии',
    description: 'Тёмный редакционный стиль с крупной типографикой и акцентными проектами.',
    tags: ['студия', 'тёмный', 'редакционный'],
    theme: dark,
    document: {
      sections: [
        s('hero', {
          props: {
            eyebrow: 'NEOGRAPHIC STUDIO / 2026',
            title: 'Делаем бренды заметными в шумном мире',
            subtitle: 'Стратегия, дизайн и цифровые продукты для компаний, которым есть что сказать.',
            primaryLabel: 'Смотреть кейсы',
            primaryHref: '#projects',
            secondaryLabel: 'О студии',
            secondaryHref: '#about',
          },
          style: { background: '#111116', minHeight: 620, paddingY: 120, animation: 'rise' },
          responsive: { mobile: { paddingY: 72, minHeight: 480 } },
        }),
        s('stats', {
          props: {
            items: [
              { label: 'проектов реализовано', url: '68' },
              { label: 'лет together', url: '11' },
              { label: 'наград', url: '14' },
            ],
          },
          style: { background: '#17171f', columns: 3 },
        }),
        s('projectGrid', {
          props: { title: 'Выбранные работы', subtitle: 'Кейсы последних двух лет', source: 'pinned', limit: 6 },
          style: { background: '#0b0b0e', columns: 3 },
          responsive: { tablet: { columns: 2 }, mobile: { columns: 1 } },
        }),
        s('services', {
          props: {
            title: 'Компетенции',
            items: [
              { label: 'Брендинг', url: 'Позиционирование и айдентика' },
              { label: 'Цифровые продукты', url: 'Сайты и интерфейсы' },
              { label: 'Кампании', url: 'Креатив и коммуникация' },
            ],
          },
          style: { background: '#17171f' },
        }),
        s('cta', {
          props: { title: 'Есть задача? Давайте разберёмся.', subtitle: 'Первая встреча — бесплатно.', label: 'Обсудить проект', href: 'mailto:hello@atlas.studio' },
          style: { background: 'linear-gradient(135deg, #7c5cff, #4c2fd6)', radius: 36 },
        }),
      ],
    },
  },
  {
    slug: 'linea-arch',
    name: 'Linea',
    category: 'Архитекторы',
    description: 'Светлая минималистичная композиция с большим количеством воздуха.',
    tags: ['архитектура', 'светлый', 'минимализм'],
    theme: light,
    document: {
      sections: [
        s('hero', {
          props: {
            eyebrow: 'АРХИТЕКТУРА · ИНТЕРЬЕРЫ',
            title: 'Пространство, в котором хочется остаться',
            subtitle: 'Проектируем дома и общественные пространства с уважением к контексту и человеку.',
            primaryLabel: 'Портфолио',
            primaryHref: '#projects',
            secondaryLabel: 'О бюро',
            secondaryHref: '#about',
          },
          style: { background: '#f6f4ef', color: '#15151a', textAlign: 'center', paddingY: 140, minHeight: 600 },
          responsive: { mobile: { paddingY: 88 } },
        }),
        s('image', {
          props: { alt: 'Архитектурный проект', caption: 'Жилой комплекс «Тихий двор», 2025' },
          style: { background: '#f6f4ef', radius: 4, paddingY: 20 },
        }),
        s('richText', {
          props: {
            eyebrow: 'ПОДХОД',
            title: 'Меньше форм. Больше смысла.',
            body: 'Работаем с материалом, светом и ритмом. Каждый проект проходит через исследование места и диалог с заказчиком.',
          },
          style: { background: '#ffffff', textAlign: 'center', paddingY: 110, maxWidth: 900 },
        }),
        s('projectGrid', {
          props: { title: 'Реализованные объекты', source: 'all', limit: 6 },
          style: { background: '#f6f4ef', columns: 2 },
        }),
        s('contact', {
          props: { title: 'Обсудим ваш объект', body: 'Пришлите brief — ответим в течение трёх дней.', email: 'studio@linea.archi' },
          style: { background: '#15151a', color: '#f6f4ef', radius: 0 },
        }),
      ],
    },
  },
  {
    slug: 'noir-photo',
    name: 'Noir Frames',
    category: 'Фотографы',
    description: 'Галерейная подача с контрастными изображениями и минимальным текстом.',
    tags: ['фотография', 'галерея', 'чёрный'],
    theme: { ...dark, primary: '#e5e5e5', accent: '#d4af37', radius: 4 },
    document: {
      sections: [
        s('hero', {
          props: {
            eyebrow: 'PHOTOGRAPHY',
            title: 'Свет, пойманный вовремя',
            subtitle: 'Портреты, сцены и истории о людях, которые не позируют.',
            primaryLabel: 'Смотреть галерею',
            primaryHref: '#gallery',
            secondaryLabel: 'Заказать съёмку',
            secondaryHref: '#contact',
          },
          style: { background: '#080808', textAlign: 'center', paddingY: 150, minHeight: 680 },
        }),
        s('gallery', {
          props: { title: 'Избранное', images: [] },
          style: { background: '#0d0d0d', columns: 2, gap: 10, paddingY: 20 },
        }),
        s('richText', {
          props: {
            eyebrow: 'ОБ АВТОРЕ',
            title: 'Снимаю то, что остаётся после кадра',
            body: 'Работаю с естественным светом и честными эмоциями. География — Москва, Санкт-Петербург, Европа.',
          },
          style: { background: '#0d0d0d', maxWidth: 820, paddingY: 100 },
        }),
        s('contact', {
          props: { title: 'Съёмка', email: 'booking@noirframes.photo', body: 'Даты и условия — по запросу.' },
          style: { background: '#080808', radius: 0 },
        }),
      ],
    },
  },
  {
    slug: 'sonar-audio',
    name: 'Sonar',
    category: 'Музыканты и артисты',
    description: 'Тёмный аудио-центричный шаблон с плеером и ссылками на площадки.',
    tags: ['музыка', 'аудио', 'артист'],
    theme: { ...violet, primary: '#22d3ee', accent: '#a78bfa' },
    document: {
      sections: [
        s('hero', {
          props: {
            eyebrow: 'НОВЫЙ РЕЛИЗ · 2026',
            title: 'Северный шум',
            subtitle: 'Электроника, полевые записи и звук больших городов.',
            primaryLabel: 'Слушать',
            primaryHref: '#music',
            secondaryLabel: 'О проекте',
            secondaryHref: '#about',
          },
          style: { background: 'radial-gradient(circle at 20% 20%, #312e81, #09090b 60%)', paddingY: 130, minHeight: 640 },
        }),
        s('audioPlayer', {
          props: {
            title: 'Ночной город',
            artist: 'Северный шум',
            description: 'Композиция о движении и тишине. Записана в трёх городах.',
            links: [
              { label: 'Bandcamp', url: 'https://bandcamp.com' },
              { label: 'SoundCloud', url: 'https://soundcloud.com' },
            ],
          },
          style: { background: '#12121a' },
        }),
        s('projectGrid', {
          props: { title: 'Релизы', source: 'category', category: 'Композиции', limit: 6 },
          style: { background: '#09090b', columns: 3 },
        }),
        s('contact', {
          props: { title: 'Букинг и коллаборации', email: 'booking@sonar.audio' },
          style: { background: '#12121a', radius: 28 },
        }),
      ],
    },
  },
  {
    slug: 'north-dev',
    name: 'North Dev',
    category: 'Веб-разработчики',
    description: 'Техничный шаблон для разработчика с акцентом на стек и кейсы.',
    tags: ['разработчик', 'технологии', 'тёмный'],
    theme: { ...dark, primary: '#4ade80', accent: '#60a5fa', radius: 14 },
    document: {
      sections: [
        s('hero', {
          props: {
            eyebrow: 'FULLSTACK DEVELOPER',
            title: 'Собираю быстрые продукты без лишней сложности',
            subtitle: 'React, TypeScript, Node.js. От идеи до продакшена и аналитики.',
            primaryLabel: 'К проектам',
            primaryHref: '#projects',
            secondaryLabel: 'Стек',
            secondaryHref: '#skills',
          },
          style: { background: '#0a0f0d', paddingY: 110, minHeight: 560 },
        }),
        s('skills', {
          props: { title: 'Стек', items: ['TypeScript', 'React', 'Next.js', 'Node.js', 'PostgreSQL', 'Playwright'] },
          style: { background: '#0d1512' },
        }),
        s('projectGrid', {
          props: { title: 'Кейсы', source: 'pinned', limit: 6 },
          style: { background: '#0a0f0d', columns: 3 },
        }),
        s('stats', {
          props: {
            items: [
              { label: 'лет в разработке', url: '7' },
              { label: 'продуктов в проде', url: '31' },
              { label: 'средний Lighthouse', url: '96' },
            ],
          },
          style: { background: '#0d1512' },
        }),
        s('cta', {
          props: { title: 'Нужен разработчик в команду?', label: 'Написать', href: 'mailto:dev@north.dev' },
          style: { background: '#4ade80', color: '#06120b', radius: 18 },
        }),
      ],
    },
  },
  {
    slug: 'mira-design',
    name: 'Mira',
    category: 'Дизайнеры',
    description: 'Игривый градиентный шаблон с крупными карточками и галереей.',
    tags: ['дизайн', 'градиент', 'светлый'],
    theme: { ...violet, background: '#fdf7ff', surface: '#ffffff', text: '#20162d', muted: '#6f6280', primary: '#c026d3', radius: 34 },
    document: {
      sections: [
        s('hero', {
          props: {
            eyebrow: 'PRODUCT DESIGNER',
            title: 'Дизайн, который хочется потрогать',
            subtitle: 'Интерфейсы, иллюстрации и маленькие детали, которые делают продукт живым.',
            primaryLabel: 'Работы',
            primaryHref: '#projects',
            secondaryLabel: 'Обо мне',
            secondaryHref: '#about',
          },
          style: { background: 'linear-gradient(140deg, #fdf7ff, #f5d0fe)', color: '#20162d', textAlign: 'center', paddingY: 130 },
        }),
        s('projectShowcase', {
          props: { title: 'Флагманский кейс', description: 'Переосмысление онбординга для финтех-приложения.' },
          style: { background: '#fdf7ff', color: '#20162d' },
        }),
        s('gallery', {
          props: { title: 'Витрина', images: [] },
          style: { background: '#fdf7ff', color: '#20162d', columns: 3 },
        }),
        s('skills', {
          props: { title: 'Инструменты', items: ['Figma', 'Framer', 'Prototyping', 'Motion', 'Illustration'] },
          style: { background: '#2b1236', color: '#fff' },
        }),
        s('cta', {
          props: { title: 'Создадим что-то красивое?', label: 'Написать', href: 'mailto:hello@mira.design' },
          style: { background: 'linear-gradient(135deg, #c026d3, #7c3aed)' },
        }),
      ],
    },
  },
  {
    slug: 'forma-business',
    name: 'Forma Group',
    category: 'Бизнес и компании',
    description: 'Сдержанный корпоративный сайт с услугами, цифрами и отзывами.',
    tags: ['бизнес', 'компания', 'светлый'],
    theme: { ...light, primary: '#164e63', accent: '#f59e0b', background: '#f8fafc', surface: '#ffffff' },
    document: {
      sections: [
        s('hero', {
          props: {
            eyebrow: 'FORMA GROUP',
            title: 'Инженерные решения для сложных задач',
            subtitle: 'Проектируем, производим и сопровождаем системы для бизнеса с 2012 года.',
            primaryLabel: 'Услуги',
            primaryHref: '#services',
            secondaryLabel: 'О компании',
            secondaryHref: '#about',
          },
          style: { background: 'linear-gradient(120deg, #ecfeff, #f8fafc)', color: '#0f172a', paddingY: 120 },
        }),
        s('stats', {
          props: {
            items: [
              { label: 'лет на рынке', url: '14' },
              { label: 'объектов', url: '240' },
              { label: 'специалистов', url: '58' },
            ],
          },
          style: { background: '#ffffff', color: '#0f172a' },
        }),
        s('services', {
          props: {
            title: 'Направления',
            items: [
              { label: 'Проектирование', url: 'Технические задания и расчёты' },
              { label: 'Производство', url: 'Собственный цех и контроль качества' },
              { label: 'Сопровождение', url: 'Сервис и модернизация' },
            ],
          },
          style: { background: '#f8fafc', color: '#0f172a' },
        }),
        s('testimonials', {
          props: { title: 'Партнёры о нас', body: 'Стабильная команда, понятные сроки и внимание к деталям.' },
          style: { background: '#ffffff', color: '#0f172a' },
        }),
        s('contact', {
          props: { title: 'Связаться с отделом продаж', email: 'sales@forma.group', phone: '+7 495 120-40-40' },
          style: { background: '#164e63', radius: 24 },
        }),
      ],
    },
  },
  {
    slug: 'frame-video',
    name: 'Frame 25',
    category: 'Видеографы',
    description: 'Кинематографичный шаблон с крупным кейсом и видео-галереей.',
    tags: ['видео', 'кино', 'тёмный'],
    theme: { ...dark, primary: '#f97316', accent: '#fde68a', radius: 12 },
    document: {
      sections: [
        s('hero', {
          props: {
            eyebrow: 'VIDEO PRODUCTION',
            title: 'Кадры, которые рассказывают историю',
            subtitle: 'Реклама, клипы и документальные фильмы для брендов и людей.',
            primaryLabel: 'Работы',
            primaryHref: '#projects',
            secondaryLabel: 'Контакты',
            secondaryHref: '#contact',
          },
          style: { background: 'linear-gradient(180deg, #1c1008, #0b0b0e)', paddingY: 130, minHeight: 640 },
        }),
        s('projectShowcase', {
          props: { title: 'Кампания «Город»', description: 'Три дня съёмки, один монтаж и soundtrack, который остаётся в голове.', metaLabel: 'Фильм · 2025' },
          style: { background: '#0b0b0e', radius: 20 },
        }),
        s('gallery', {
          props: { title: 'Кадры', images: [] },
          style: { background: '#0b0b0e', columns: 2, gap: 12 },
        }),
        s('contact', {
          props: { title: 'Обсудим съёмку', email: 'hello@frame25.studio' },
          style: { background: '#f97316', color: '#1c1008', radius: 20 },
        }),
      ],
    },
  },
  {
    slug: 'soul-personal',
    name: 'Soul',
    category: 'Личные портфолио',
    description: 'Тёплый редакционный стиль с засечками и спокойной типографикой.',
    tags: ['личное', 'тёплый', 'редакционный'],
    theme: warm,
    document: {
      sections: [
        s('hero', {
          props: {
            eyebrow: 'ПРИВЕТ, Я АЛИНА',
            title: 'Пишу тексты и помогаю брендам говорить человеческим голосом',
            subtitle: 'Копирайтинг, редактура и контент-стратегии для культурных и коммерческих проектов.',
            primaryLabel: 'Мои работы',
            primaryHref: '#projects',
            secondaryLabel: 'Обо мне',
            secondaryHref: '#about',
          },
          style: { background: '#17120f', paddingY: 130, textAlign: 'center', minHeight: 600 },
        }),
        s('richText', {
          props: {
            eyebrow: 'НЕМНОГО ОБО МНЕ',
            title: 'Верю в точные слова и честные истории',
            body: 'Восемь лет в редакциях и брендах. Редактирую сложные тексты, нахожу интонацию и убираю лишнее.',
          },
          style: { background: '#17120f', maxWidth: 900, textAlign: 'center', paddingY: 100 },
        }),
        s('projectGrid', {
          props: { title: 'Избранные тексты', source: 'pinned', limit: 4 },
          style: { background: '#17120f', columns: 2 },
        }),
        s('testimonials', {
          props: { title: 'Отзывы', body: 'Алина нашла точный тон бренда и помогла собрать редакцию с нуля.' },
          style: { background: '#241b16' },
        }),
        s('cta', {
          props: { title: 'Давайте поговорим о вашем тексте', label: 'Написать', href: 'mailto:hello@soul.words' },
          style: { background: '#b4532a', radius: 8 },
        }),
      ],
    },
  },
  {
    slug: 'orbit-freelance',
    name: 'Orbit',
    category: 'Фрилансеры',
    description: 'Компактный универсальный шаблон для независимого специалиста.',
    tags: ['фриланс', 'универсальный', 'светлый'],
    theme: { ...light, primary: '#4338ca', accent: '#34d399', background: '#fafafa', radius: 16 },
    document: {
      sections: [
        s('hero', {
          props: {
            eyebrow: 'INDEPENDENT DESIGNER & DEV',
            title: 'Помогаю маленьким командам выглядеть большими',
            subtitle: 'Дизайн, сайты и автоматизация — от первой идеи до запуска.',
            primaryLabel: 'Посмотреть работы',
            primaryHref: '#projects',
            secondaryLabel: 'Что умею',
            secondaryHref: '#skills',
          },
          style: { background: '#fafafa', color: '#18181b', paddingY: 100, minHeight: 520 },
        }),
        s('skills', {
          props: { title: 'Навыки', items: ['Landing pages', 'Дизайн-системы', 'React', 'No-code', 'Автоматизация'] },
          style: { background: '#ffffff', color: '#18181b' },
        }),
        s('projectGrid', {
          props: { title: 'Последние работы', source: 'all', limit: 6 },
          style: { background: '#fafafa', color: '#18181b', columns: 3 },
        }),
        s('services', {
          props: {
            title: 'Как работаем',
            items: [
              { label: 'Знакомство', url: '30 минут на созвоне' },
              { label: 'Оценка', url: 'Смета и сроки за день' },
              { label: 'Запуск', url: 'Итерации до результата' },
            ],
          },
          style: { background: '#ffffff', color: '#18181b' },
        }),
        s('contact', {
          props: { title: 'Напишите о задаче', email: 'hello@orbit.work' },
          style: { background: '#4338ca', radius: 16 },
        }),
      ],
    },
  },
];

export function getTemplate(slug: string): TemplateDefinition | undefined {
  return TEMPLATES.find((template) => template.slug === slug);
}

export interface GeneratedPage {
  title: string;
  slug: string;
  isHome: boolean;
  showInNav: boolean;
  seo: { title: string; description: string };
  document: PageDocument;
}

export function pagesFromTemplate(template: TemplateDefinition): GeneratedPage[] {
  const about: PageDocument = {
    sections: [
      s('richText', {
        props: {
          eyebrow: 'О ПРОЕКТЕ',
          title: 'Кто стоит за этим портфолио',
          body: 'Короткая история о подходе, опыте и ценностях. Расскажите о себе так, чтобы посетитель понял, с кем имеет дело.',
        },
        style: { paddingY: 110, maxWidth: 900, textAlign: 'center' },
      }),
      s('skills', {
        props: { title: 'Экспертиза', items: ['Стратегия', 'Дизайн', 'Разработка', 'Коммуникация'] },
        style: { paddingY: 72 },
      }),
      s('cta', {
        props: { title: 'Связаться', label: 'Написать', href: 'mailto:hello@example.com' },
        style: { paddingY: 72 },
      }),
    ],
  };

  const projects: PageDocument = {
    sections: [
      s('richText', {
        props: { eyebrow: 'РАБОТЫ', title: 'Все проекты', body: 'Подборка работ с фильтрами по категориям.' },
        style: { paddingY: 80, textAlign: 'center' },
      }),
      s('projectGrid', {
        props: { title: '', subtitle: '', source: 'all', limit: 24, showFilters: true },
        style: { paddingY: 40, columns: 3 },
        responsive: { tablet: { columns: 2 }, mobile: { columns: 1 } },
      }),
      s('cta', {
        props: { title: 'Нужна похожая работа?', label: 'Обсудить', href: 'mailto:hello@example.com' },
        style: { paddingY: 80 },
      }),
    ],
  };

  const contacts: PageDocument = {
    sections: [
      s('contact', {
        props: {
          title: 'Контакты',
          body: 'Оставьте заявку или напишите напрямую.',
          email: 'hello@example.com',
          links: [{ label: 'Telegram', url: 'https://t.me' }],
        },
        style: { paddingY: 110 },
      }),
    ],
  };

  return [
    {
      title: 'Главная',
      slug: 'home',
      isHome: true,
      showInNav: true,
      seo: { title: template.name, description: template.description },
      document: template.document,
    },
    {
      title: 'Обо мне',
      slug: 'about',
      isHome: false,
      showInNav: true,
      seo: { title: `Обо мне — ${template.name}`, description: 'История, опыт и подход.' },
      document: about,
    },
    {
      title: 'Проекты',
      slug: 'projects',
      isHome: false,
      showInNav: true,
      seo: { title: `Проекты — ${template.name}`, description: 'Подборка реализованных работ.' },
      document: projects,
    },
    {
      title: 'Контакты',
      slug: 'contacts',
      isHome: false,
      showInNav: true,
      seo: { title: `Контакты — ${template.name}`, description: 'Связаться с автором портфолио.' },
      document: contacts,
    },
  ];
}

export function blankPages(): GeneratedPage[] {
  return [
    {
      title: 'Главная',
      slug: 'home',
      isHome: true,
      showInNav: true,
      seo: { title: 'Моё портфолио', description: 'Новое портфолио' },
      document: { sections: [] },
    },
  ];
}

export function duplicateDocument(document: PageDocument): PageDocument {
  return {
    sections: document.sections.map((section) => ({
      ...section,
      id: createId(section.type),
      props: JSON.parse(JSON.stringify(section.props)) as Record<string, unknown>,
      style: { ...section.style },
      responsive: JSON.parse(JSON.stringify(section.responsive)) as Section['responsive'],
    })),
  };
}
