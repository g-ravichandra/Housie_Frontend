export interface Option {
    id: number;
    answer: String;
    isActive: boolean;
    isCorrect: boolean;
    isWrong: boolean;
    isSelectedWhenAnswerReveal: boolean;
    isBlocked: boolean;
}