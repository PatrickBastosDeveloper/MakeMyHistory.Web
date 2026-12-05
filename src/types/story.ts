export type StoryResponse = {
  story?: {
    content: string;
    title?: string;
    memoryCount?: number;
    updatedAt?: string;
  };
  totalMemories?: number;
  isOutOfSync?: boolean;
  /** A última geração partiu de uma seleção de memórias escolhida pelo usuário. */
  isPartial?: boolean;
};
