/**
 * Defines the generic structure for an API response object, 
 * matching the backend JSONResponseDTO<T> class.
 * * @template T The type of the main data payload.
 */
export interface JsonResponse<T> {
    /**
     * true when request succeeded, false otherwise.
     */
    success: boolean;

    /**
     * Response payload. For paginated responses, this typically contains the list of items
     * for the current page. The type is determined by the generic parameter T.
     */
    data: T;

    /**
     * Error details. Present when success == false. Type is flexible (String, Map, List, etc.).
     */
    error?: any; // Use 'any' or a more specific error interface if known

    /**
     * Current page number (0-based). Present for paginated responses.
     */
    pageNo?: number;

    /**
     * Page size. Present for paginated responses.
     */
    size?: number;

    /**
     * Total number of elements across all pages.
     */
    totalCount?: number;

    /**
     * Additional limit metadata (optional). Use for business-specific limits.
     */
    limit?: number;
}