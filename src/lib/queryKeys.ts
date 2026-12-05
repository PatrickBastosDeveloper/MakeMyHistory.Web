export const queryKeys = {
  memories: {
    timeline: (userId: string) => ['memories', 'timeline', userId] as const,
    selection: (userId: string) => ['memories', 'selection', userId] as const,
  },
  story: {
    me: (userId: string) => ['story', 'me', userId] as const,
  },
  user: {
    profile: (userId: string) => ['user', 'profile', userId] as const,
  },
};
