/**
 * Defines the structure for a Room Data Transfer Object (DTO).
 */
export interface Room {
    /**
     * Unique identifier for the room.
     */
    uniqueCode: string;
    
    /**
     * Maximum number of players allowed in the room.
     */
    playerLimit: number;
    
    /**
     * Set of usernames currently in the room.
     */
    players: string[]; // Java's Set<String> is usually represented as string[] in TypeScript/JSON
    
    /**
     * Username of the room creator/owner.
     */
    owner: string;
    
    /**
     * Current status of the room (e.g., "LOBBY", "IN_GAME", "CLOSED").
     */
    status: string;
    
    /**
     * Date and time when the room was created.
     * Often sent as an ISO 8601 string from Java's Instant.
     */
    creationDttm: string; // Or change to Date if you convert it after receiving the response
}