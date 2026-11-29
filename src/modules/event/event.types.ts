/** Rows and DTOs for the events feature. */

export type EventRow = {
    id: number;
    title: string;
    description: string;
    category: string;
    date: Date;
    location: string;
    total_seats: number;
    available_seats: number;
    
    price: string;
    organizer_id: number;
    created_at: Date;
    updated_at: Date;
};

export type EventWithOrganizerRow = EventRow & {
    organizer_name: string;
    organizer_email: string;
};


export interface EventResponse {
    id: number;
    title: string;
    description: string;
    category: string;
    date: string;
    location: string;
    total_seats: number;
    available_seats: number;
    price: string;
    organizer_id: number;
    created_at: string;
    updated_at: string;
}

/** Single event response — adds the nested organizer object. */
export interface EventDetailResponse extends EventResponse {
    organizer: {
        id: number;
        name: string;
        email: string;
    };
}

/** Fields accepted when creating an event (organizer_id comes from the JWT). */
export interface CreateEventInput {
    title: string;
    description: string;
    category: string;
    date: Date;
    location: string;
    total_seats: number;
    price: number;
}

/** Partial update; only the provided keys are written. */
export interface UpdateEventInput {
    title?: string;
    description?: string;
    category?: string;
    date?: Date;
    location?: string;
    total_seats?: number;
    price?: number;
}