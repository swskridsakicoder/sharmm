"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState, useTransition } from "react";
import type { ProfileCategory, ProfileType } from "@/types";

export function CatalogFilters({ types, categories }: { types: ProfileType[]; categories: ProfileCategory[] }) {
  const router = useRouter();
  const params = useSearchParams();
  const [query, setQuery] = useState(params.get("q") ?? "");
  const [pending, startTransition] = useTransition();
  const selectedType = types.find((type) => type.slug === params.get("type"));
  const visibleCategories = selectedType
    ? categories.filter((category) => category.type_id === selectedType.id)
    : categories;

  useEffect(() => setQuery(params.get("q") ?? ""), [params]);

  function update(key: string, value: string) {
    const next = new URLSearchParams(params.toString());
    if (value) next.set(key, value); else next.delete(key);
    if (key !== "page") next.delete("page");
    startTransition(() => router.push(`/catalog?${next.toString()}`));
  }

  function updateType(value: string) {
    const next = new URLSearchParams(params.toString());
    if (value) next.set("type", value); else next.delete("type");
    const categorySlug = next.get("category");
    const type = types.find((item) => item.slug === value);
    if (categorySlug && (!type || !categories.some(
      (category) => category.slug === categorySlug && category.type_id === type.id,
    ))) next.delete("category");
    next.delete("page");
    startTransition(() => router.push(`/catalog?${next.toString()}`));
  }

  function submit(event: React.FormEvent) {
    event.preventDefault();
    update("q", query.trim());
  }

  return (
    <>
      <form className="filters" onSubmit={submit} role="search" data-testid="catalog-filters">
        <input type="search" name="q" value={query} onChange={(event) => setQuery(event.target.value)}
          placeholder="Имя, специализация, инструмент, проект…" aria-label="Поиск по каталогу" data-testid="catalog-search" />
        <select aria-label="Тип профиля" value={params.get("type") ?? ""} onChange={(event) => updateType(event.target.value)} data-testid="catalog-type">
          <option value="">Все типы</option>
          {types.map((type) => <option key={type.id} value={type.slug}>{type.name}</option>)}
        </select>
        <select aria-label="Категория" value={params.get("category") ?? ""} onChange={(event) => update("category", event.target.value)} data-testid="catalog-category">
          <option value="">Все категории</option>
          {selectedType
            ? visibleCategories.map((category) => (
              <option key={category.id} value={category.slug}>{category.name}</option>
            ))
            : types.map((type) => {
              const list = visibleCategories.filter((category) => category.type_id === type.id);
              if (!list.length) return null;
              return (
                <optgroup key={type.id} label={type.name}>
                  {list.map((category) => (
                    <option key={category.id} value={category.slug}>{category.name}</option>
                  ))}
                </optgroup>
              );
            })}
        </select>
        <select aria-label="Сортировка" value={params.get("sort") ?? "relevant"} onChange={(event) => update("sort", event.target.value)} data-testid="catalog-sort">
          <option value="relevant">По relevance</option>
          <option value="popular">Популярные</option>
          <option value="new">Новые</option>
          <option value="discussed">Обсуждаемые</option>
        </select>
        <button className="btn btn--sm" type="submit" disabled={pending}>Найти</button>
      </form>
      <p className="filters__hint">
        Ищите по имени, типу, специализации, инструментам и проектам. Несколько слов через пробел сужают результат.
      </p>
      <div className="chip-row">
        <button className="chip" data-active={!params.get("type")} onClick={() => updateType("")}>Все</button>
        {types.map((type) => (
          <button key={type.id} className="chip" data-active={params.get("type") === type.slug}
            onClick={() => updateType(type.slug)}>{type.name}</button>
        ))}
        {params.get("favorite") === "1" && <button className="chip" onClick={() => update("favorite", "")}>Избранное ✕</button>}
      </div>
      {selectedType && visibleCategories.length > 0 && (
        <div className="chip-row" style={{ paddingTop: 0 }} role="group" aria-label={`Специализации: ${selectedType.name}`}>
          <span className="eyebrow" style={{ alignSelf: "center", marginRight: 4 }}>Специализация</span>
          <button className="chip" data-active={!params.get("category")} onClick={() => update("category", "")}>Все</button>
          {visibleCategories.map((category) => (
            <button key={category.id} className="chip" data-active={params.get("category") === category.slug}
              onClick={() => update("category", category.slug)}>{category.name}</button>
          ))}
        </div>
      )}
    </>
  );
}
