export type MessageGeneratorFn = (props: { winnerId?: string; loserId?: string; currentPlayerId: string | null }) => string;
