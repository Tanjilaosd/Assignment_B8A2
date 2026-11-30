/** Rows and DTOs for the bookings feature. */

export type BookingStatus = "confirmed" | "cancelled";

export type BookingRow = {
    id: number;
    event_id: number;
    attendee_id: number;
    tickets_booked: number;
    /** `NUMERIC(10,2)` is returned by `pg` as a string, preserving scale. */
    total_price: string;
    status: BookingStatus;
    created_at: Date;
    updated_at: Date;
};


export type BookingWithEventRow = BookingRow & {
    event_title: string;
    event_date: Date;
    event_location: string;
};


export interface BookingResponse {
    id: number;
    event_id: number;
    attendee_id: number;
    tickets_booked: number;
    total_price: string;
    status: BookingStatus;
    created_at: string;
    updated_at: string;
}


export interface BookingHistoryResponse {
    id: number;
    event: {
        id: number;
        title: string;
        date: string;
        location: string;
    };
    tickets_booked: number;
    total_price: string;
    status: BookingStatus;
    created_at: string;
}


export interface CreateBookingInput {
    event_id: number;
    tickets_booked: number;
}