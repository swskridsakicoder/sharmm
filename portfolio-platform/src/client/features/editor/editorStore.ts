import type { Device, PageDocument, PageRecord, PortfolioRecord, SaveStatus, Section, SectionStyle, Theme } from '@/shared/types';

export interface EditorState {
  portfolio: PortfolioRecord | null;
  pages: PageRecord[];
  activePageId: string | null;
  selectedSectionId: string | null;
  device: Device;
  past: PageRecord[][];
  future: PageRecord[][];
  dirtyPageIds: string[];
  portfolioDirty: boolean;
  saveStatus: SaveStatus;
}

export type EditorAction =
  | { type: 'LOAD'; portfolio: PortfolioRecord; pages: PageRecord[] }
  | { type: 'SELECT_PAGE'; pageId: string }
  | { type: 'SELECT_SECTION'; sectionId: string | null }
  | { type: 'SET_DEVICE'; device: Device }
  | { type: 'ADD_SECTION'; section: Section }
  | { type: 'DELETE_SECTION'; sectionId: string }
  | { type: 'DUPLICATE_SECTION'; sectionId: string }
  | { type: 'TOGGLE_HIDDEN'; sectionId: string }
  | { type: 'MOVE_SECTION'; from: number; to: number }
  | { type: 'UPDATE_PROPS'; sectionId: string; patch: Record<string, unknown> }
  | { type: 'UPDATE_STYLE'; sectionId: string; device: Device; patch: Partial<SectionStyle> }
  | { type: 'UPDATE_PAGE'; pageId: string; patch: Partial<PageRecord> }
  | { type: 'ADD_PAGE'; page: PageRecord }
  | { type: 'DELETE_PAGE'; pageId: string }
  | { type: 'UPDATE_PORTFOLIO'; patch: Partial<PortfolioRecord> }
  | { type: 'UNDO' }
  | { type: 'REDO' }
  | { type: 'SAVE_START' }
  | { type: 'SAVED' }
  | { type: 'SAVE_ERROR'; message: string };

export const initialEditorState: EditorState = {
  portfolio: null,
  pages: [],
  activePageId: null,
  selectedSectionId: null,
  device: 'desktop',
  past: [],
  future: [],
  dirtyPageIds: [],
  portfolioDirty: false,
  saveStatus: { state: 'idle' },
};

const HISTORY_LIMIT = 60;

function clone<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T;
}

function markPageDirty(state: EditorState, pages: PageRecord[], pageId: string | null): EditorState {
  if (!pageId) return { ...state, pages };
  return {
    ...state,
    pages,
    dirtyPageIds: Array.from(new Set([...state.dirtyPageIds, pageId])),
    saveStatus: { state: 'idle' },
  };
}

function withHistory(state: EditorState, pages: PageRecord[], pageId: string | null): EditorState {
  return {
    ...markPageDirty(state, pages, pageId),
    past: [...state.past, clone(state.pages)].slice(-HISTORY_LIMIT),
    future: [],
  };
}

function updateDocument(pages: PageRecord[], pageId: string | null, updater: (document: PageDocument) => PageDocument): PageRecord[] {
  if (!pageId) return pages;
  return pages.map((page) => (page.id === pageId ? { ...page, document: updater(page.document), updatedAt: new Date().toISOString() } : page));
}

function updateSection(document: PageDocument, sectionId: string, updater: (section: Section) => Section): PageDocument {
  return { sections: document.sections.map((section) => (section.id === sectionId ? updater(section) : section)) };
}

export function editorReducer(state: EditorState, action: EditorAction): EditorState {
  switch (action.type) {
    case 'LOAD':
      return {
        ...initialEditorState,
        portfolio: action.portfolio,
        pages: action.pages,
        activePageId: action.pages.find((page) => page.isHome)?.id ?? action.pages[0]?.id ?? null,
      };
    case 'SELECT_PAGE':
      return { ...state, activePageId: action.pageId, selectedSectionId: null };
    case 'SELECT_SECTION':
      return { ...state, selectedSectionId: action.sectionId };
    case 'SET_DEVICE':
      return { ...state, device: action.device };
    case 'ADD_SECTION': {
      const pages = updateDocument(state.pages, state.activePageId, (document) => ({ sections: [...document.sections, action.section] }));
      return { ...withHistory(state, pages, state.activePageId), selectedSectionId: action.section.id };
    }
    case 'DELETE_SECTION': {
      const pages = updateDocument(state.pages, state.activePageId, (document) => ({
        sections: document.sections.filter((section) => section.id !== action.sectionId),
      }));
      return { ...withHistory(state, pages, state.activePageId), selectedSectionId: null };
    }
    case 'DUPLICATE_SECTION': {
      const pages = updateDocument(state.pages, state.activePageId, (document) => {
        const index = document.sections.findIndex((section) => section.id === action.sectionId);
        if (index < 0) return document;
        const source = document.sections[index];
        const copy: Section = {
          ...clone(source),
          id: `${source.type}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`,
        };
        const sections = [...document.sections];
        sections.splice(index + 1, 0, copy);
        return { sections };
      });
      return withHistory(state, pages, state.activePageId);
    }
    case 'TOGGLE_HIDDEN': {
      const pages = updateDocument(state.pages, state.activePageId, (document) =>
        updateSection(document, action.sectionId, (section) => ({ ...section, hidden: !section.hidden })),
      );
      return withHistory(state, pages, state.activePageId);
    }
    case 'MOVE_SECTION': {
      const pages = updateDocument(state.pages, state.activePageId, (document) => {
        const sections = [...document.sections];
        if (action.from < 0 || action.to < 0 || action.from >= sections.length || action.to >= sections.length) return document;
        const [item] = sections.splice(action.from, 1);
        sections.splice(action.to, 0, item);
        return { sections };
      });
      return withHistory(state, pages, state.activePageId);
    }
    case 'UPDATE_PROPS': {
      const pages = updateDocument(state.pages, state.activePageId, (document) =>
        updateSection(document, action.sectionId, (section) => ({ ...section, props: { ...section.props, ...action.patch } })),
      );
      return withHistory(state, pages, state.activePageId);
    }
    case 'UPDATE_STYLE': {
      const pages = updateDocument(state.pages, state.activePageId, (document) =>
        updateSection(document, action.sectionId, (section) => {
          if (action.device === 'desktop') {
            return { ...section, style: { ...section.style, ...action.patch } };
          }
          return {
            ...section,
            responsive: {
              ...section.responsive,
              [action.device]: { ...(section.responsive[action.device] ?? {}), ...action.patch },
            },
          };
        }),
      );
      return withHistory(state, pages, state.activePageId);
    }
    case 'UPDATE_PAGE':
      return {
        ...state,
        pages: state.pages.map((page) => (page.id === action.pageId ? { ...page, ...action.patch } : page)),
        dirtyPageIds: Array.from(new Set([...state.dirtyPageIds, action.pageId])),
        saveStatus: { state: 'idle' },
      };
    case 'ADD_PAGE':
      return {
        ...state,
        pages: [...state.pages, action.page],
        activePageId: action.page.id,
        selectedSectionId: null,
        dirtyPageIds: Array.from(new Set([...state.dirtyPageIds, action.page.id])),
      };
    case 'DELETE_PAGE': {
      if (state.pages.length <= 1) return state;
      const pages = state.pages.filter((page) => page.id !== action.pageId);
      return {
        ...state,
        pages,
        activePageId: state.activePageId === action.pageId ? pages[0]?.id ?? null : state.activePageId,
        selectedSectionId: null,
      };
    }
    case 'UPDATE_PORTFOLIO':
      return { ...state, portfolio: state.portfolio ? { ...state.portfolio, ...action.patch } : null, portfolioDirty: true, saveStatus: { state: 'idle' } };
    case 'UNDO': {
      if (!state.past.length) return state;
      const previous = state.past[state.past.length - 1];
      return {
        ...state,
        pages: previous,
        past: state.past.slice(0, -1),
        future: [clone(state.pages), ...state.future].slice(0, HISTORY_LIMIT),
        dirtyPageIds: Array.from(new Set([...state.dirtyPageIds, state.activePageId].filter(Boolean) as string[])),
        saveStatus: { state: 'idle' },
      };
    }
    case 'REDO': {
      if (!state.future.length) return state;
      const next = state.future[0];
      return {
        ...state,
        pages: next,
        past: [...state.past, clone(state.pages)].slice(-HISTORY_LIMIT),
        future: state.future.slice(1),
        dirtyPageIds: Array.from(new Set([...state.dirtyPageIds, state.activePageId].filter(Boolean) as string[])),
        saveStatus: { state: 'idle' },
      };
    }
    case 'SAVE_START':
      return { ...state, saveStatus: { state: 'saving' } };
    case 'SAVED':
      return { ...state, dirtyPageIds: [], portfolioDirty: false, saveStatus: { state: 'saved' } };
    case 'SAVE_ERROR':
      return { ...state, saveStatus: { state: 'error', message: action.message } };
    default:
      return state;
  }
}

export function activePage(state: EditorState): PageRecord | undefined {
  return state.pages.find((page) => page.id === state.activePageId);
}

export function activeSection(state: EditorState): Section | undefined {
  const page = activePage(state);
  return page?.document.sections.find((section) => section.id === state.selectedSectionId);
}

export function setThemeValue(theme: Theme, key: keyof Theme, value: string | number): Theme {
  return { ...theme, [key]: value };
}
