import { Link } from 'wouter';
import { ArrowLeft, Compass } from 'lucide-react';

import { useDocumentTitle } from '@/components/common';

export default function NotFoundPage() {
  useDocumentTitle('Страница не найдена — тише.');

  return (
    <div className="mx-auto flex min-h-[60vh] max-w-lg flex-col items-center justify-center text-center rise-in">
      <p className="font-mono text-[10px] uppercase tracking-[0.24em] text-muted-foreground">
        Ошибка 404
      </p>
      <h1 className="mt-4 text-4xl font-bold tracking-tight sm:text-5xl">
        Здесь тихо
      </h1>
      <p className="mt-4 max-w-sm text-sm leading-relaxed text-muted-foreground">
        Страница не существует, переехала или была удалена. Но музыка никуда не
        делась.
      </p>
      <div className="mt-7 flex flex-wrap items-center justify-center gap-2">
        <Link href="/" className="primary-button">
          <ArrowLeft size={14} />
          На главную
        </Link>
        <Link href="/search" className="secondary-button">
          <Compass size={14} />
          Открыть каталог
        </Link>
      </div>
    </div>
  );
}
