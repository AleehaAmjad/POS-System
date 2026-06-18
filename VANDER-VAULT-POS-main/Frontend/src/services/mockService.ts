export const delay = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

export const withMockDelay = async <T>(data: T, ms = 500): Promise<T> => {
  await delay(ms);
  return data;
};
