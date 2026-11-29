export type UserRole = "attendee" | "organizer";
export interface AuthUser {
    readonly id: number;
    readonly role: UserRole;
}
export interface PublicUser {
    readonly id: number;
    readonly name: string;
    readonly email: string;
    readonly role: UserRole;
    readonly created_at: string;
    readonly updated_at: string;
}
export interface LoginUser {
    readonly id: number;
    readonly name: string;
    readonly email: string;
    readonly role: UserRole;
}
export type UserRow = {
    id: number;
    name: string;
    email: string;
    password: string;
    role: UserRole;
    created_at: Date;
    updated_at: Date;
};
//# sourceMappingURL=auth.types.d.ts.map