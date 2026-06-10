'use client';
import { formatDistanceToNow } from 'date-fns';
import type { NewsItem } from '@/types';

interface Props { news: NewsItem[] }

export function NewsFeed({ news }: Props) {
  if (!news.length) {
    return <div className="text-[#8b949e] text-sm p-4">Loading news...</div>;
  }

  return (
    <div className="flex flex-col gap-0 overflow-y-auto h-full">
      {news.map(item => (
        <a
          key={item.id}
          href={item.url}
          target="_blank"
          rel="noopener noreferrer"
          className="flex gap-3 p-3 border-b border-[#21262d] hover:bg-[#161b22] transition-colors group"
        >
          {item.imageUrl && (
            <img
              src={item.imageUrl}
              alt=""
              className="w-14 h-14 rounded-lg object-cover flex-shrink-0 opacity-80 group-hover:opacity-100"
              onError={e => (e.currentTarget.style.display = 'none')}
            />
          )}
          <div className="flex flex-col gap-1 min-w-0">
            <span className="text-white text-sm font-medium leading-snug line-clamp-2 group-hover:text-[#58a6ff] transition-colors">
              {item.title}
            </span>
            <div className="flex items-center gap-2 text-xs text-[#8b949e]">
              <span className="font-medium">{item.source}</span>
              <span>·</span>
              <span>{formatDistanceToNow(new Date(item.publishedAt), { addSuffix: true })}</span>
            </div>
          </div>
        </a>
      ))}
    </div>
  );
}
