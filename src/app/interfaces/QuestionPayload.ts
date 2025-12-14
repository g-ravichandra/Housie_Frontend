/**
 * Defines the structure for the QUESTION message payload.
 */
export interface QuestionPayload {
    /**
     * Unique identifier for the question.
     */
    questionId: number; // Java Long maps to TypeScript number
    
    /**
     * The text content of the question.
     */
    questionText: string; // Java String maps to TypeScript string
    
    /**
     * The duration for answering the question in seconds (e.g., 20).
     */
    durationSeconds: number; // Java int maps to TypeScript number
}