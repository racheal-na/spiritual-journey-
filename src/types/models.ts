export type JourneyStatus = 'ACTIVE' | 'INACTIVE' | 'COMPLETED';
export type JourneyLifecycle = 'UPCOMING' | 'ONGOING' | 'COMPLETED';

export type JourneyCategoryId =
  | 'MONASTERY_VISITS'
  | 'CHURCH_VISITS'
  | 'HISTORICAL_RELIGIOUS'
  | 'SPIRITUAL_RETREATS'
  | 'RELIGIOUS_FESTIVALS'
  | 'EDUCATIONAL_PROGRAMS';

export interface User {
  id: string;
  name: string;
  email: string;
  phone?: string;
  role: string;
}

export interface Journey {
  id: string;
  title: string;
  description: string;
  spiritualPurpose: string;
  departureLocation: string;
  destination: string;
  journeyDate: string;
  departureTime: string;
  price: number;
  totalCapacity: number;
  availableCapacity: number;
  status: JourneyStatus;
  imageUrl?: string;
  isStoreOnly?: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface EnrichedJourney extends Journey {
  lifecycle: JourneyLifecycle;
  category: JourneyCategoryId;
  secondaryCategories: JourneyCategoryId[];
  coverImage: string;
  galleryImages: string[];
  coordinates: { lat: number; lng: number; regionAm: string; regionEn: string };
}

export interface DestinationSummary {
  name: string;
  location: string;
  description: string;
  image: string;
  journeyCount: number;
  upcomingCount: number;
  coordinates: { lat: number; lng: number; regionAm: string; regionEn: string };
  journeys: EnrichedJourney[];
}

export interface JourneyFilterState {
  search: string;
  destination: string;
  category: '' | JourneyCategoryId;
  date: string;
  maxPrice: string;
  availableOnly: boolean;
  sortBy: 'date_asc' | 'price_asc' | 'price_desc';
}

export interface Passenger {
  id?: string;
  fullName: string;
  phone: string;
  email?: string;
}

export interface TicketItem {
  id: string;
  ticketCode: string;
  status: string;
  qrCodeData: string;
}

export interface PaymentItem {
  id: string;
  screenshotUrl: string;
  paymentMethod: string;
  referenceNumber?: string;
  status: string;
  rejectionReason?: string;
  amount: number;
}

export type BookingStatus = 'PENDING' | 'PAYMENT_SUBMITTED' | 'CONFIRMED' | 'REJECTED' | 'CANCELLED';

export interface Booking {
  id: string;
  bookingNumber: string;
  numberOfTickets: number;
  totalAmount: number;
  status: BookingStatus;
  createdAt: string;
  user?: { id?: string; name: string; email: string; phone: string };
  journey: {
    title: string;
    journeyDate: string;
    departureTime?: string;
    destination?: string;
    departureLocation?: string;
  };
  passengers: Passenger[];
  payment?: PaymentItem;
  tickets?: TicketItem[];
}

export interface AdminStats {
  totalUsers: number;
  totalBookings: number;
  pendingPayments: number;
  confirmedBookings: number;
  totalRevenue: number;
  ticketsIssued: number;
}

export interface AdminUserRecord {
  id: string;
  name: string;
  email: string;
  phone: string;
  role: string;
  createdAt: string;
  bookings: {
    id: string;
    status: string;
    numberOfTickets?: number;
    totalAmount?: number;
    tickets?: { id: string; ticketCode: string; status: string }[];
  }[];
}

export interface TicketVerifyResult {
  valid: boolean;
  ticketCode: string;
  passengerName: string;
  passengerPhone: string;
  bookingNumber?: string;
  buyerName?: string;
  journeyTitle?: string;
  destination?: string;
  departureDate?: string;
  departureTime?: string;
  bookingStatus: string;
  ticketStatus: string;
}

export interface TestimonialItem {
  id: string;
  authorName: string;
  journeyTitle?: string;
  rating: number;
  comment: string;
  createdAt: string;
}
