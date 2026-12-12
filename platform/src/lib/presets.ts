export type Preset = {
  id: string;
  label: string;
  kind: "avatar" | "cover";
  path: string;
  width: number;
  height: number;
};

export const presets: Preset[] = [
  { id: "avatar-grid", label: "Квадраты", kind: "avatar", path: "avatar-grid.svg", width: 320, height: 320 },
  { id: "avatar-orbit", label: "Орбита", kind: "avatar", path: "avatar-orbit.svg", width: 320, height: 320 },
  { id: "avatar-waves", label: "Волны", kind: "avatar", path: "avatar-waves.svg", width: 320, height: 320 },
  { id: "avatar-blocks", label: "Блоки", kind: "avatar", path: "avatar-blocks.svg", width: 320, height: 320 },
  { id: "avatar-arc", label: "Арка", kind: "avatar", path: "avatar-arc.svg", width: 320, height: 320 },
  { id: "avatar-dots", label: "Точки", kind: "avatar", path: "avatar-dots.svg", width: 320, height: 320 },
  { id: "cover-atlas", label: "Атлас", kind: "cover", path: "cover-atlas.svg", width: 1200, height: 700 },
  { id: "cover-signal", label: "Сигнал", kind: "cover", path: "cover-signal.svg", width: 1200, height: 700 },
  { id: "cover-field", label: "Поле", kind: "cover", path: "cover-field.svg", width: 1200, height: 700 },
  { id: "cover-archive", label: "Архив", kind: "cover", path: "cover-archive.svg", width: 1200, height: 700 },
  { id: "cover-orbit-cover", label: "Орбита", kind: "cover", path: "cover-orbit-cover.svg", width: 1200, height: 700 },
  { id: "cover-matrix", label: "Матрица", kind: "cover", path: "cover-matrix.svg", width: 1200, height: 700 },
];

export function findPreset(id: string) {
  return presets.find((preset) => preset.id === id);
}
