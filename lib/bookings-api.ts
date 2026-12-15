import { apiRequest } from "@/lib/api";
import type { Booking, Space } from "@/lib/data";
import type { ReservationFormData } from "@/lib/schemas";

const PROXY = "/api/kavin";

export function getBookingSpaces() {
  return apiRequest<Space[]>("/spaces", { baseUrl: PROXY });
}

export type BookingQuote = {
  available: boolean;
  price: number;
  total: number;
  currency: "toman";
};

export function getBookingQuote(spaceId: string, data: ReservationFormData) {
  return apiRequest<BookingQuote>(
    `/spaces/${encodeURIComponent(spaceId)}/quote`,
    {
      method: "POST",
      baseUrl: PROXY,
      body: data,
    },
  );
}

export type AvailabilitySlot = {
  startTime: string;
  endTime: string;
  status: string; // "available" | "booked" | "past"
};

export type Availability = {
  spaceId: string;
  date: string;
  slots: AvailabilitySlot[];
};

export type BookingState = "upcoming" | "in_progress" | "past" | "cancelled";

export type ApiBooking = Booking & {
  spaceName: string;
  venue?: string | null;
  seats?: number[];
  endDate?: string | null;
  plan?: string;
  state: BookingState;
  canCancel: boolean;
  cancelledAt: string | null;
};

type BookingPage = {
  count: number;
  next: string | null;
  previous: string | null;
  results: ApiBooking[];
};

export function getAvailability(spaceId: string, date: string) {
  return apiRequest<Availability>(
    `/spaces/${encodeURIComponent(spaceId)}/availability?date=${encodeURIComponent(date)}`,
    { baseUrl: PROXY },
  );
}

export function createBooking(spaceId: string, data: ReservationFormData) {
  return apiRequest<ApiBooking>("/bookings", {
    method: "POST",
    baseUrl: PROXY,
    body: {
      spaceId,
      date: data.date,
      startTime: data.startTime,
      endTime: data.endTime,
      guests: data.guests,
    },
  });
}

// Build every URL locally. Never forward a token to a pagination URL from the API.
export async function getMyBookings(): Promise<ApiBooking[]> {
  const bookings: ApiBooking[] = [];
  let pageNumber = 1;
  let hasNext: boolean;
  do {
    const page = await apiRequest<BookingPage>(
      `/bookings?pageSize=100${pageNumber === 1 ? "" : `&page=${pageNumber}`}`,
      { baseUrl: PROXY },
    );
    bookings.push(...page.results);
    hasNext = page.next !== null;
    pageNumber += 1;
  } while (hasNext);
  return bookings;
}

export function cancelBooking(id: string) {
  return apiRequest<ApiBooking>(`/bookings/${encodeURIComponent(id)}/cancel`, {
    method: "POST",
    baseUrl: PROXY,
  });
}
