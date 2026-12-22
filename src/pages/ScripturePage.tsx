import { useEffect, useState } from 'react';
import { Icon } from '../components/Icon';

interface Scripture {
  id: string;
  title: string;
}

export function ScripturePage({ hour }: { hour: number }) {
  const [books, setBooks] = useState<Scripture[]>();
  const [loadFailed, setLoadFailed] = useState(false);
  useEffect(() => {
    const controller = new AbortController();
    fetch(`${import.meta.env.BASE_URL}data/scriptures/catalog.json`, { signal: controller.signal })
      .then((response) => {
        if (!response.ok) throw new Error('Catalog unavailable');
        return response.json() as Promise<Scripture[]>;
      })
      .then(setBooks)
      .catch(() => { if (!controller.signal.aborted) setLoadFailed(true); });
    return () => controller.abort();
  }, []);

  const period = hour >= 5 && hour < 13 ? '早课' : hour >= 19 || hour < 2 ? '晚课' : '随时续读';
  const periodText = period === '早课' ? '调匀呼吸，翻开一节经文。'
    : period === '晚课' ? '轻轻放下今日，再读一节或回顾一段。'
      : '随时翻开经卷，读一小节。';

  return (
    <section className="secondary-page">
      <h1>经卷</h1>
      <section className="page-card period-card" aria-label="时段定课">
        <Icon name="scripture" />
        <h2>{period}</h2>
        <p>{periodText}</p>
      </section>
      <section className="shelf" aria-labelledby="shelf-title">
        <h2 id="shelf-title">书架</h2>
        {books && <ul>{books.map((book) => <li key={book.id}>{book.title}</li>)}</ul>}
        {loadFailed && <p role="status">经卷目录暂不可用。</p>}
      </section>
    </section>
  );
}
