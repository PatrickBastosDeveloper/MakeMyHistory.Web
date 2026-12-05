import { httpClient } from './httpClient';
import { buildStoryRequestBody } from '../lib/memorySelection/storyRequestBody';
import type { StoryResponse } from '../types/story';

type RawStoryResponse = {
  userId: string;
  story?: string | null;
  title?: string | null;
  memoryCount?: number;
  lastGeneratedAt?: string | null;
  totalMemories?: number;
  hasStory: boolean;
  isOutOfSync?: boolean;
  isPartial?: boolean;
};

export async function getMyStory(userId?: string): Promise<StoryResponse> {
  try {
    const raw = await httpClient<RawStoryResponse>('/api/stories/me', {
      userId,
    });
    if (!raw.hasStory || !raw.story) {
      return { totalMemories: raw.totalMemories };
    }
    return {
      story: {
        content: raw.story,
        title: raw.title ?? undefined,
        memoryCount: raw.memoryCount ?? 0,
        updatedAt: raw.lastGeneratedAt ?? undefined,
      },
      totalMemories: raw.totalMemories,
      isOutOfSync: raw.isOutOfSync ?? false,
      isPartial: raw.isPartial ?? false,
    };
  } catch (err: unknown) {
    const appErr = err as { code?: string; message?: string };
    if (appErr.code === '404') {
      return {};
    }
    throw err;
  }
}

type RawGenerateResponse = {
  userId: string;
  story: string;
  title: string;
  memoryCount: number;
  updatedAt: string;
};

export function generateStory(userId?: string, memoryIds?: readonly string[]): Promise<StoryResponse> {
  const body = buildStoryRequestBody(memoryIds);

  return httpClient<RawGenerateResponse>('/api/stories', {
    method: 'POST',
    userId,
    // Sem seleção o campo fica de fora: o endpoint trata "sem corpo" como
    // "todas as memórias", que é o comportamento padrão e o que o app instalado faz.
    ...(body ? { body } : {}),
  }).then((raw) => ({
    story: {
      content: raw.story,
      title: raw.title,
      memoryCount: raw.memoryCount,
      updatedAt: raw.updatedAt,
    },
  }));
}
