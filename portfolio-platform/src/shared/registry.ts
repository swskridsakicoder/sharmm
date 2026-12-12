import type { Section, SectionStyle, SectionType, Theme } from './types';

export type FieldType =
  | 'text'
  | 'textarea'
  | 'number'
  | 'color'
  | 'select'
  | 'switch'
  | 'url'
  | 'image'
  | 'tags'
  | 'links'
  | 'gallery';

export interface InspectorField {
  key: string;
  label: string;
  type: FieldType;
  target: 'props' | 'style';
  group?: 'content' | 'typography' | 'layout' | 'appearance' | 'animation';
  options?: { value: string; label: string }[];
  placeholder?: string;
  min?: number;
  max?: number;
  step?: number;
  hint?: string;
}

export interface SectionDefinition {
  type: SectionType;
  label: string;
  description: string;
  icon: string;
  category: 'basis' | 'content' | 'projects' | 'social';
  defaultProps: Record<string, unknown>;
  defaultStyle: SectionStyle;
  fields: InspectorField[];
}

const alignment = {
  key: 'textAlign',
  label: 'Выравнивание',
  type: 'select' as const,
  target: 'style' as const,
  group: 'typography' as const,
  options: [
    { value: 'left', label: 'По левому краю' },
    { value: 'center', label: 'По центру' },
    { value: 'right', label: 'По правому краю' },
  ],
};

const animationField: InspectorField = {
  key: 'animation',
  label: 'Анимация появления',
  type: 'select',
  target: 'style',
  group: 'animation',
  options: [
    { value: 'none', label: 'Нет' },
    { value: 'fade', label: 'Проявление' },
    { value: 'rise', label: 'Подъём' },
    { value: 'float', label: 'Плавное движение' },
  ],
};

const commonStyleFields: InspectorField[] = [
  {
    key: 'background',
    label: 'Фон',
    type: 'color',
    target: 'style',
    group: 'appearance',
  },
  {
    key: 'color',
    label: 'Цвет текста',
    type: 'color',
    target: 'style',
    group: 'appearance',
  },
  {
    key: 'fontFamily',
    label: 'Шрифт',
    type: 'select',
    target: 'style',
    group: 'typography',
    options: [
      { value: 'var(--font-body)', label: 'Основной' },
      { value: 'var(--font-heading)', label: 'Заголовочный' },
      { value: 'Georgia, serif', label: 'С засечками' },
      { value: 'ui-monospace, monospace', label: 'Моноширинный' },
    ],
  },
  {
    key: 'fontSize',
    label: 'Размер текста',
    type: 'number',
    target: 'style',
    group: 'typography',
    min: 8,
    max: 160,
  },
  {
    key: 'fontWeight',
    label: 'Толщина',
    type: 'number',
    target: 'style',
    group: 'typography',
    min: 100,
    max: 900,
    step: 100,
  },
  {
    key: 'lineHeight',
    label: 'Межстрочный',
    type: 'number',
    target: 'style',
    group: 'typography',
    min: 0.8,
    max: 3,
    step: 0.05,
  },
  {
    key: 'letterSpacing',
    label: 'Межбуквенный',
    type: 'number',
    target: 'style',
    group: 'typography',
    min: -2,
    max: 12,
    step: 0.05,
  },
  alignment,
  {
    key: 'paddingY',
    label: 'Внутренний отступ по вертикали',
    type: 'number',
    target: 'style',
    group: 'layout',
    min: 0,
    max: 240,
  },
  {
    key: 'paddingX',
    label: 'Внутренний отступ по горизонтали',
    type: 'number',
    target: 'style',
    group: 'layout',
    min: 0,
    max: 200,
  },
  {
    key: 'marginTop',
    label: 'Отступ сверху',
    type: 'number',
    target: 'style',
    group: 'layout',
    min: -120,
    max: 240,
  },
  {
    key: 'marginBottom',
    label: 'Отступ снизу',
    type: 'number',
    target: 'style',
    group: 'layout',
    min: -120,
    max: 240,
  },
  {
    key: 'maxWidth',
    label: 'Ширина контейнера',
    type: 'number',
    target: 'style',
    group: 'layout',
    min: 320,
    max: 2000,
    step: 20,
  },
  {
    key: 'minHeight',
    label: 'Минимальная высота',
    type: 'number',
    target: 'style',
    group: 'layout',
    min: 0,
    max: 1400,
    step: 20,
  },
  {
    key: 'radius',
    label: 'Скругление',
    type: 'number',
    target: 'style',
    group: 'appearance',
    min: 0,
    max: 120,
  },
  {
    key: 'borderWidth',
    label: 'Толщина обводки',
    type: 'number',
    target: 'style',
    group: 'appearance',
    min: 0,
    max: 20,
  },
  {
    key: 'borderColor',
    label: 'Цвет обводки',
    type: 'color',
    target: 'style',
    group: 'appearance',
  },
  {
    key: 'shadow',
    label: 'Тень',
    type: 'select',
    target: 'style',
    group: 'appearance',
    options: [
      { value: 'none', label: 'Нет' },
      { value: 'sm', label: 'Лёгкая' },
      { value: 'md', label: 'Средняя' },
      { value: 'lg', label: 'Сильная' },
      { value: 'glow', label: 'Свечение' },
    ],
  },
  {
    key: 'opacity',
    label: 'Прозрачность',
    type: 'number',
    target: 'style',
    group: 'appearance',
    min: 0,
    max: 1,
    step: 0.05,
  },
  {
    key: 'columns',
    label: 'Колонки',
    type: 'number',
    target: 'style',
    group: 'layout',
    min: 1,
    max: 6,
  },
  {
    key: 'gap',
    label: 'Промежуток',
    type: 'number',
    target: 'style',
    group: 'layout',
    min: 0,
    max: 120,
  },
  animationField,
];

const content = (fields: InspectorField[]): InspectorField[] => [...fields, ...commonStyleFields];

export const SECTION_DEFINITIONS: Record<SectionType, SectionDefinition> = {
  hero: {
    type: 'hero',
    label: 'Главный экран',
    description: 'Крупный заголовок, подзаголовок и призыв к действию',
    icon: 'Sparkles',
    category: 'basis',
    defaultProps: {
      eyebrow: 'Портфолио · 2026',
      title: 'Создаю цифровые опыты с характером',
      subtitle: 'Дизайн и разработка проектов, которые помогают брендам выглядеть убедительно.',
      primaryLabel: 'Смотреть работы',
      primaryHref: '#projects',
      secondaryLabel: 'Обо мне',
      secondaryHref: '#about',
      image: '',
    },
    defaultStyle: { paddingY: 96, minHeight: 520, textAlign: 'left', animation: 'rise' },
    fields: content([
      { key: 'eyebrow', label: 'Надзаголовок', type: 'text', target: 'props', group: 'content' },
      { key: 'title', label: 'Заголовок', type: 'textarea', target: 'props', group: 'content' },
      { key: 'subtitle', label: 'Описание', type: 'textarea', target: 'props', group: 'content' },
      { key: 'primaryLabel', label: 'Текст основной кнопки', type: 'text', target: 'props', group: 'content' },
      { key: 'primaryHref', label: 'Ссылка основной кнопки', type: 'url', target: 'props', group: 'content' },
      { key: 'secondaryLabel', label: 'Текст второй кнопки', type: 'text', target: 'props', group: 'content' },
      { key: 'secondaryHref', label: 'Ссылка второй кнопки', type: 'url', target: 'props', group: 'content' },
      { key: 'image', label: 'Изображение', type: 'image', target: 'props', group: 'content' },
    ]),
  },
  richText: {
    type: 'richText',
    label: 'Текстовый блок',
    description: 'Заголовок и произвольный текст',
    icon: 'Type',
    category: 'content',
    defaultProps: {
      eyebrow: 'Обо мне',
      title: 'Подход, который строится на смысле',
      body: 'Я работаю на стыке стратегии, дизайна и технологии. Каждый проект начинается с исследования и заканчивается продуктом, который можно измерить.',
      align: 'left',
    },
    defaultStyle: { paddingY: 72, animation: 'fade' },
    fields: content([
      { key: 'eyebrow', label: 'Надзаголовок', type: 'text', target: 'props', group: 'content' },
      { key: 'title', label: 'Заголовок', type: 'textarea', target: 'props', group: 'content' },
      { key: 'body', label: 'Текст', type: 'textarea', target: 'props', group: 'content' },
    ]),
  },
  image: {
    type: 'image',
    label: 'Изображение',
    description: 'Одно изображение с подписью',
    icon: 'Image',
    category: 'content',
    defaultProps: {
      src: '',
      alt: 'Изображение проекта',
      caption: '',
      fit: 'cover',
    },
    defaultStyle: { paddingY: 40, radius: 24, animation: 'fade' },
    fields: content([
      { key: 'src', label: 'Изображение', type: 'image', target: 'props', group: 'content' },
      { key: 'alt', label: 'Альтернативный текст', type: 'text', target: 'props', group: 'content' },
      { key: 'caption', label: 'Подпись', type: 'text', target: 'props', group: 'content' },
      {
        key: 'fit',
        label: 'Заполнение',
        type: 'select',
        target: 'props',
        group: 'content',
        options: [
          { value: 'cover', label: 'Обрезать' },
          { value: 'contain', label: 'Вписать' },
        ],
      },
    ]),
  },
  projectGrid: {
    type: 'projectGrid',
    label: 'Сетка проектов',
    description: 'Карточки проектов из системы проектов',
    icon: 'Grid2X2',
    category: 'projects',
    defaultProps: {
      title: 'Избранные проекты',
      subtitle: 'Несколько работ, которыми я горжусь',
      source: 'pinned',
      category: '',
      limit: 6,
      showFilters: true,
    },
    defaultStyle: { paddingY: 80, columns: 3, gap: 24, animation: 'rise' },
    fields: content([
      { key: 'title', label: 'Заголовок', type: 'text', target: 'props', group: 'content' },
      { key: 'subtitle', label: 'Подзаголовок', type: 'text', target: 'props', group: 'content' },
      {
        key: 'source',
        label: 'Источник',
        type: 'select',
        target: 'props',
        group: 'content',
        options: [
          { value: 'pinned', label: 'Закреплённые' },
          { value: 'all', label: 'Все видимые' },
          { value: 'category', label: 'По категории' },
        ],
      },
      { key: 'category', label: 'Категория', type: 'text', target: 'props', group: 'content' },
      { key: 'limit', label: 'Количество', type: 'number', target: 'props', group: 'content', min: 1, max: 24 },
      { key: 'showFilters', label: 'Показывать фильтры', type: 'switch', target: 'props', group: 'content' },
    ]),
  },
  projectShowcase: {
    type: 'projectShowcase',
    label: 'Главный проект',
    description: 'Крупный кейс с обложкой и деталями',
    icon: 'Presentation',
    category: 'projects',
    defaultProps: {
      projectId: '',
      title: 'Флагманский проект',
      description: 'Опишите задачу, роль и результат. Этот блок выделяет одну работу среди остальных.',
      image: '',
      href: '',
      metaLabel: 'Кейс',
    },
    defaultStyle: { paddingY: 88, radius: 32, animation: 'rise' },
    fields: content([
      { key: 'projectId', label: 'ID проекта', type: 'text', target: 'props', group: 'content', hint: 'Возьмите ID из раздела «Проекты»' },
      { key: 'title', label: 'Заголовок', type: 'text', target: 'props', group: 'content' },
      { key: 'description', label: 'Описание', type: 'textarea', target: 'props', group: 'content' },
      { key: 'image', label: 'Обложка', type: 'image', target: 'props', group: 'content' },
      { key: 'href', label: 'Ссылка на проект', type: 'url', target: 'props', group: 'content' },
      { key: 'metaLabel', label: 'Метка', type: 'text', target: 'props', group: 'content' },
    ]),
  },
  audioPlayer: {
    type: 'audioPlayer',
    label: 'Аудиоплеер',
    description: 'Трек, альбом или подкаст с плеером',
    icon: 'Music2',
    category: 'social',
    defaultProps: {
      title: 'Ночной город',
      artist: 'Северный шум',
      cover: '',
      src: '',
      description: 'Электронная композиция о движении и тишине.',
      links: [],
    },
    defaultStyle: { paddingY: 72, radius: 28, animation: 'fade' },
    fields: content([
      { key: 'title', label: 'Название', type: 'text', target: 'props', group: 'content' },
      { key: 'artist', label: 'Исполнитель', type: 'text', target: 'props', group: 'content' },
      { key: 'cover', label: 'Обложка', type: 'image', target: 'props', group: 'content' },
      { key: 'src', label: 'Аудиофайл', type: 'url', target: 'props', group: 'content' },
      { key: 'description', label: 'Описание', type: 'textarea', target: 'props', group: 'content' },
      { key: 'links', label: 'Площадки', type: 'links', target: 'props', group: 'content' },
    ]),
  },
  gallery: {
    type: 'gallery',
    label: 'Галерея',
    description: 'Сетка изображений с лёгким просмотром',
    icon: 'Images',
    category: 'content',
    defaultProps: {
      title: 'Галерея',
      images: [],
    },
    defaultStyle: { paddingY: 72, columns: 3, gap: 16, animation: 'fade' },
    fields: content([
      { key: 'title', label: 'Заголовок', type: 'text', target: 'props', group: 'content' },
      { key: 'images', label: 'Изображения', type: 'gallery', target: 'props', group: 'content' },
    ]),
  },
  skills: {
    type: 'skills',
    label: 'Навыки',
    description: 'Список компетенций или инструментов',
    icon: 'Layers3',
    category: 'content',
    defaultProps: {
      title: 'Навыки и инструменты',
      items: ['Стратегия', 'UI/UX дизайн', 'React', 'Motion', 'Брендинг'],
    },
    defaultStyle: { paddingY: 72, gap: 12, animation: 'rise' },
    fields: content([
      { key: 'title', label: 'Заголовок', type: 'text', target: 'props', group: 'content' },
      { key: 'items', label: 'Навыки', type: 'tags', target: 'props', group: 'content' },
    ]),
  },
  stats: {
    type: 'stats',
    label: 'Цифры',
    description: 'Ключевые показатели в виде карточек',
    icon: 'BarChart3',
    category: 'content',
    defaultProps: {
      items: [
        { value: '48', label: 'проектов' },
        { value: '12', label: 'лет опыта' },
        { value: '9', label: 'наград' },
      ],
    },
    defaultStyle: { paddingY: 64, columns: 3, gap: 20, animation: 'rise' },
    fields: content([{ key: 'items', label: 'Показатели', type: 'links', target: 'props', group: 'content' }]),
  },
  services: {
    type: 'services',
    label: 'Услуги',
    description: 'Карточки услуг с описанием',
    icon: 'BriefcaseBusiness',
    category: 'content',
    defaultProps: {
      title: 'Что я делаю',
      items: [
        { label: 'Брендинг', url: 'Айдентика и визуальный язык' },
        { label: 'Веб-дизайн', url: 'Интерфейсы с собственным характером' },
        { label: 'Разработка', url: 'Быстрые и доступные сайты' },
      ],
    },
    defaultStyle: { paddingY: 72, columns: 3, gap: 20, animation: 'rise' },
    fields: content([
      { key: 'title', label: 'Заголовок', type: 'text', target: 'props', group: 'content' },
      { key: 'items', label: 'Услуги', type: 'links', target: 'props', group: 'content' },
    ]),
  },
  testimonials: {
    type: 'testimonials',
    label: 'Отзывы',
    description: 'Цитаты клиентов и партнёров',
    icon: 'Quote',
    category: 'social',
    defaultProps: {
      title: 'Что говорят клиенты',
      items: [
        { label: 'Анна Северова', url: 'Руководитель студии «Форма»' },
        { label: 'Илья Ким', url: 'Основатель сервиса «Мост»' },
      ],
      body: 'Работать с этим специалистом — значит получить не просто красивый сайт, а понятный инструмент для бизнеса.',
    },
    defaultStyle: { paddingY: 72, columns: 2, gap: 20, animation: 'fade' },
    fields: content([
      { key: 'title', label: 'Заголовок', type: 'text', target: 'props', group: 'content' },
      { key: 'body', label: 'Цитата', type: 'textarea', target: 'props', group: 'content' },
      { key: 'items', label: 'Авторы', type: 'links', target: 'props', group: 'content' },
    ]),
  },
  contact: {
    type: 'contact',
    label: 'Контакты',
    description: 'Email, телефон и ссылки на соцсети',
    icon: 'Mail',
    category: 'social',
    defaultProps: {
      title: 'Давайте обсудим проект',
      body: 'Напишите о задаче — отвечу в течение двух рабочих дней.',
      email: 'hello@example.com',
      phone: '',
      links: [],
    },
    defaultStyle: { paddingY: 88, radius: 32, animation: 'rise' },
    fields: content([
      { key: 'title', label: 'Заголовок', type: 'text', target: 'props', group: 'content' },
      { key: 'body', label: 'Описание', type: 'textarea', target: 'props', group: 'content' },
      { key: 'email', label: 'Email', type: 'text', target: 'props', group: 'content' },
      { key: 'phone', label: 'Телефон', type: 'text', target: 'props', group: 'content' },
      { key: 'links', label: 'Ссылки', type: 'links', target: 'props', group: 'content' },
    ]),
  },
  cta: {
    type: 'cta',
    label: 'Призыв к действию',
    description: 'Финальный призыв с кнопкой',
    icon: 'MousePointerClick',
    category: 'basis',
    defaultProps: {
      title: 'Готовы начать новый проект?',
      subtitle: 'Расскажите о задаче, и я предложу решение.',
      label: 'Написать мне',
      href: 'mailto:hello@example.com',
    },
    defaultStyle: { paddingY: 88, textAlign: 'center', radius: 32, animation: 'rise' },
    fields: content([
      { key: 'title', label: 'Заголовок', type: 'textarea', target: 'props', group: 'content' },
      { key: 'subtitle', label: 'Подзаголовок', type: 'text', target: 'props', group: 'content' },
      { key: 'label', label: 'Текст кнопки', type: 'text', target: 'props', group: 'content' },
      { key: 'href', label: 'Ссылка', type: 'url', target: 'props', group: 'content' },
    ]),
  },
  spacer: {
    type: 'spacer',
    label: 'Отступ',
    description: 'Вертикальное пространство',
    icon: 'MoveVertical',
    category: 'basis',
    defaultProps: {},
    defaultStyle: { minHeight: 80 },
    fields: commonStyleFields,
  },
  divider: {
    type: 'divider',
    label: 'Разделитель',
    description: 'Горизонтальная линия',
    icon: 'Minus',
    category: 'basis',
    defaultProps: {},
    defaultStyle: { paddingY: 24, borderWidth: 1 },
    fields: commonStyleFields,
  },
};

export const SECTION_ORDER: SectionType[] = [
  'hero',
  'richText',
  'image',
  'projectGrid',
  'projectShowcase',
  'audioPlayer',
  'gallery',
  'skills',
  'stats',
  'services',
  'testimonials',
  'contact',
  'cta',
  'spacer',
  'divider',
];

export function createId(prefix = 's'): string {
  const random = Math.random().toString(36).slice(2, 10);
  return `${prefix}_${Date.now().toString(36)}_${random}`;
}

export function createSection(type: SectionType, overrides?: Partial<Section>): Section {
  const definition = SECTION_DEFINITIONS[type];
  return {
    id: overrides?.id ?? createId(type),
    type,
    props: { ...definition.defaultProps, ...(overrides?.props ?? {}) },
    style: { ...definition.defaultStyle, ...(overrides?.style ?? {}) },
    responsive: overrides?.responsive ?? {},
    hidden: overrides?.hidden ?? false,
  };
}

export const DEFAULT_THEME: Theme = {
  primary: '#7c5cff',
  accent: '#9df5c4',
  background: '#0b0b0e',
  surface: '#15151b',
  text: '#f6f4ff',
  muted: '#a7a4b8',
  fontHeading: 'Manrope, Inter, sans-serif',
  fontBody: 'Inter, system-ui, sans-serif',
  radius: 22,
};

export const PROJECT_KINDS = [
  { value: 'web', label: 'Веб-разработка' },
  { value: 'music', label: 'Музыка и аудио' },
  { value: 'visual', label: 'Визуальные работы' },
  { value: 'business', label: 'Бизнес-проекты' },
  { value: 'other', label: 'Другое' },
] as const;

export const PROJECT_CATEGORIES: Record<string, string[]> = {
  web: ['Сайты', 'Веб-приложения', 'Интернет-магазины', 'Интерфейсы', 'Лендинги'],
  music: ['Композиции', 'Альбомы', 'Синглы', 'Саундтреки', 'Подкасты', 'Звуковые проекты'],
  visual: ['Фотографии', 'Иллюстрации', 'Дизайн', 'Видео', '3D-модели', 'Анимации'],
  business: ['Реализованные заказы', 'Кейсы', 'Коммерческие проекты', 'Услуги и продукты'],
  other: ['Другое'],
};

export const TEMPLATE_CATEGORIES = [
  'Бизнес и компании',
  'Фрилансеры',
  'Веб-разработчики',
  'Дизайнеры',
  'Музыканты и артисты',
  'Фотографы',
  'Видеографы',
  'Архитекторы',
  'Креативные студии',
  'Личные портфолио',
];
