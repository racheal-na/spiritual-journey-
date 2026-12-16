import type {
  AdminStats,
  AdminUserRecord,
  Booking,
  Journey,
  Passenger,
  PaymentItem,
  TicketItem,
  TicketVerifyResult,
  User,
} from '../types/models';
import {
  addStoreJourney,
  getStoreJourneys,
  resolvePlaceImageByText,
  saveJourneyImage,
  updateStoreJourney,
} from '../utils/journeyStore';

interface StoredUser extends User {
  phone: string;
  password: string;
  createdAt: string;
}

const USERS_KEY = 'sj_mock_users_v1';
const BOOKINGS_KEY = 'sj_mock_bookings_v1';
const TICKET_SEQ_KEY = 'sj_mock_ticket_seq_v1';
const CURRENT_USER_ID_KEY = 'sj_mock_current_user_id_v1';

export class ApiError extends Error {
  status: number;
  constructor(message: string, status = 400) {
    super(message);
    this.status = status;
  }
}

function readJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function writeJson<T>(key: string, value: T): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // ignore storage quota errors
  }
}

function getUsers(): StoredUser[] {
  const existing = localStorage.getItem(USERS_KEY);
  if (!existing) {
    const seedUsers: StoredUser[] = [
      {
        id: 'admin-1',
        name: 'System Administrator',
        email: 'admin@spiritualjourney.com',
        phone: '+251996947722',
        password: 'admin123',
        role: 'ADMIN',
        createdAt: new Date().toISOString(),
      },
      {
        id: 'user-demo-1',
        name: 'Abebe Kebede',
        email: 'abebe@spiritualjourney.com',
        phone: '0911223344',
        password: 'user123',
        role: 'USER',
        createdAt: new Date(Date.now() - 86400000 * 3).toISOString(),
      },
    ];
    writeJson(USERS_KEY, seedUsers);
    return seedUsers;
  }
  return readJson<StoredUser[]>(USERS_KEY, []);
}

function saveUsers(users: StoredUser[]): void {
  writeJson(USERS_KEY, users);
}

function getBookings(): Booking[] {
  return readJson<Booking[]>(BOOKINGS_KEY, []);
}

function saveBookings(bookings: Booking[]): void {
  writeJson(BOOKINGS_KEY, bookings);
}

function getCurrentUser(): StoredUser | null {
  const id = localStorage.getItem(CURRENT_USER_ID_KEY);
  if (!id) return null;
  return getUsers().find((u) => u.id === id) || null;
}

function toPublicUser(u: StoredUser): User {
  return { id: u.id, name: u.name, email: u.email, phone: u.phone, role: u.role };
}

function fileToCompressedDataUri(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const scale = Math.min(1, 800 / img.width);
        const canvas = document.createElement('canvas');
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(String(reader.result));
          return;
        }
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL('image/jpeg', 0.72));
      };
      img.onerror = () => resolve(String(reader.result));
      img.src = String(reader.result);
    };
    reader.onerror = () => reject(new Error('Could not read screenshot file'));
    reader.readAsDataURL(file);
  });
}

export const authApi = {
  register: async (data: { name: string; email: string; phone: string; password: string }) => {
    const users = getUsers();
    const emailLower = data.email.trim().toLowerCase();
    const exists = users.find(
      (u) => u.email.toLowerCase() === emailLower || u.phone === data.phone.trim()
    );
    if (exists) {
      throw new ApiError('Email or phone already registered', 409);
    }
    const created: StoredUser = {
      id: `user-${Date.now()}`,
      name: data.name.trim(),
      email: emailLower,
      phone: data.phone.trim(),
      password: data.password,
      role: 'USER',
      createdAt: new Date().toISOString(),
    };
    saveUsers([created, ...users]);
    localStorage.setItem(CURRENT_USER_ID_KEY, created.id);
    return {
      accessToken: `mock-token-${created.id}`,
      refreshToken: `mock-refresh-${created.id}`,
      user: toPublicUser(created),
    };
  },

  login: async (data: { email: string; password: string }) => {
    const users = getUsers();
    const emailLower = data.email.trim().toLowerCase();
    const user = users.find((u) => u.email.toLowerCase() === emailLower);
    if (!user || user.password !== data.password) {
      throw new ApiError('Invalid email or password', 401);
    }
    localStorage.setItem(CURRENT_USER_ID_KEY, user.id);
    return {
      accessToken: `mock-token-${user.id}`,
      refreshToken: `mock-refresh-${user.id}`,
      user: toPublicUser(user),
    };
  },

  getMe: async () => {
    const current = getCurrentUser();
    if (!current) throw new ApiError('Not authenticated', 401);
    return toPublicUser(current);
  },

  logoutLocal: () => {
    localStorage.removeItem(CURRENT_USER_ID_KEY);
  },
};

export const journeyApi = {
  getActive: async (): Promise<Journey[]> => {
    return getStoreJourneys().filter((j) => j.status !== 'INACTIVE');
  },
};

export const bookingApi = {
  create: async (journeyId: string, passengers: Passenger[]): Promise<Booking> => {
    const currentUser = getCurrentUser();
    if (!currentUser) throw new ApiError('Please log in first', 401);
    if (!passengers || passengers.length === 0) {
      throw new ApiError('At least one passenger is required', 400);
    }

    const journeys = getStoreJourneys();
    const journey = journeys.find((j) => j.id === journeyId);
    if (!journey) throw new ApiError('Journey not found', 404);
    if (journey.availableCapacity < passengers.length) {
      throw new ApiError('Not enough available seats', 400);
    }

    const bookingNumber =
      'BK-' +
      Date.now().toString(36).toUpperCase() +
      '-' +
      Math.random().toString(36).substring(2, 6).toUpperCase();

    const newBooking: Booking = {
      id: `bk-${Date.now()}`,
      bookingNumber,
      numberOfTickets: passengers.length,
      totalAmount: journey.price * passengers.length,
      status: 'PENDING',
      createdAt: new Date().toISOString(),
      user: {
        id: currentUser.id,
        name: currentUser.name,
        email: currentUser.email,
        phone: currentUser.phone,
      },
      journey: {
        title: journey.title,
        journeyDate: journey.journeyDate,
        departureTime: journey.departureTime,
        destination: journey.destination,
        departureLocation: journey.departureLocation,
      },
      passengers: passengers.map((p, idx) => ({
        id: `pax-${Date.now()}-${idx}`,
        fullName: p.fullName,
        phone: p.phone,
        email: p.email,
      })),
    };

    // Store journeyId link on booking record internally via extension
    const bookingWithJourney = Object.assign(newBooking, { journeyId: journey.id });
    saveBookings([bookingWithJourney, ...getBookings()]);

    updateStoreJourney(journey.id, {
      availableCapacity: journey.availableCapacity - passengers.length,
    });

    return newBooking;
  },

  getMyBookings: async (): Promise<Booking[]> => {
    const currentUser = getCurrentUser();
    if (!currentUser) return [];
    return getBookings().filter((b) => b.user?.id === currentUser.id);
  },

  getById: async (id: string): Promise<Booking> => {
    const found = getBookings().find((b) => b.id === id);
    if (!found) throw new ApiError('Booking not found', 404);
    return found;
  },
};

export const paymentApi = {
  submit: async (
    bookingId: string,
    paymentMethod: string,
    referenceNumber: string,
    screenshot: File
  ) => {
    const currentUser = getCurrentUser();
    if (!currentUser) throw new ApiError('Please log in first', 401);

    const bookings = getBookings();
    const idx = bookings.findIndex((b) => b.id === bookingId && b.user?.id === currentUser.id);
    if (idx === -1) throw new ApiError('Booking not found', 404);

    const booking = bookings[idx];
    const screenshotUrl = await fileToCompressedDataUri(screenshot);

    const payment: PaymentItem = {
      id: `pay-${Date.now()}`,
      amount: booking.totalAmount,
      paymentMethod,
      referenceNumber: referenceNumber || undefined,
      screenshotUrl,
      status: 'PENDING',
    };

    bookings[idx] = {
      ...booking,
      status: 'PAYMENT_SUBMITTED',
      payment,
    };
    saveBookings(bookings);
    return payment;
  },
};

export const adminApi = {
  getStats: async (): Promise<AdminStats> => {
    const users = getUsers().filter((u) => u.role !== 'ADMIN');
    const bookings = getBookings();
    const confirmed = bookings.filter((b) => b.status === 'CONFIRMED');
    const totalRevenue = confirmed.reduce((sum, b) => sum + b.totalAmount, 0);
    const ticketsIssued = confirmed.reduce((sum, b) => sum + (b.tickets?.length || 0), 0);
    return {
      totalUsers: users.length,
      totalBookings: bookings.length,
      pendingPayments: bookings.filter((b) => b.status === 'PAYMENT_SUBMITTED').length,
      confirmedBookings: confirmed.length,
      totalRevenue,
      ticketsIssued,
    };
  },

  getBookings: async (status?: string) => {
    const all = getBookings();
    const filtered = status ? all.filter((b) => b.status === status) : all;
    return { bookings: filtered, total: filtered.length };
  },

  getUsers: async (): Promise<AdminUserRecord[]> => {
    const allBookings = getBookings();
    return getUsers()
      .filter((u) => u.role !== 'ADMIN')
      .map((u) => ({
        id: u.id,
        name: u.name,
        email: u.email,
        phone: u.phone,
        role: u.role,
        createdAt: u.createdAt,
        bookings: allBookings
          .filter((b) => b.user?.id === u.id)
          .map((b) => ({
            id: b.id,
            status: b.status,
            numberOfTickets: b.numberOfTickets,
            totalAmount: b.totalAmount,
            tickets: b.tickets?.map((t) => ({
              id: t.id,
              ticketCode: t.ticketCode,
              status: t.status,
            })),
          })),
      }));
  },

  verifyPayment: async (
    paymentId: string,
    action: 'APPROVE' | 'REJECT',
    rejectionReason?: string
  ) => {
    const bookings = getBookings();
    const idx = bookings.findIndex((b) => b.payment?.id === paymentId);
    if (idx === -1) throw new ApiError('Payment not found', 404);

    const booking = bookings[idx] as Booking & { journeyId?: string };

    if (action === 'APPROVE') {
      let seq = readJson<number>(TICKET_SEQ_KEY, 0);
      const tickets: TicketItem[] = booking.passengers.map((p, i) => {
        seq += 1;
        const ticketCode = String(seq).padStart(2, '0');
        return {
          id: `tkt-${Date.now()}-${i}`,
          ticketCode,
          status: 'ACTIVE',
          qrCodeData: JSON.stringify({
            ticketCode,
            passengerId: p.id || `pax-${i}`,
            bookingId: booking.id,
          }),
        };
      });
      writeJson(TICKET_SEQ_KEY, seq);

      bookings[idx] = {
        ...booking,
        status: 'CONFIRMED',
        payment: booking.payment ? { ...booking.payment, status: 'APPROVED' } : undefined,
        tickets,
      };
      saveBookings(bookings);
      return { message: 'Payment approved and tickets generated' };
    }

    bookings[idx] = {
      ...booking,
      status: 'REJECTED',
      payment: booking.payment
        ? { ...booking.payment, status: 'REJECTED', rejectionReason }
        : undefined,
    };
    saveBookings(bookings);

    if (booking.journeyId) {
      const j = getStoreJourneys().find((item) => item.id === booking.journeyId);
      if (j) {
        updateStoreJourney(j.id, {
          availableCapacity: j.availableCapacity + booking.numberOfTickets,
        });
      }
    }
    return { message: 'Payment rejected' };
  },

  createJourney: async (data: Record<string, string | number>): Promise<Journey> => {
    const title = String(data.title || '');
    const destination = String(data.destination || '');
    const spiritualPurpose = String(data.spiritualPurpose || '');
    const totalCapacity = Number(data.totalCapacity || 50);
    const imageUrl =
      (typeof data.imageUrl === 'string' && data.imageUrl) ||
      resolvePlaceImageByText(title, destination, spiritualPurpose);

    const created: Journey = {
      id: `journey-${Date.now()}`,
      title,
      description: String(data.description || ''),
      spiritualPurpose,
      departureLocation: String(data.departureLocation || ''),
      destination,
      journeyDate: String(data.journeyDate || new Date().toISOString()),
      departureTime: String(data.departureTime || ''),
      price: Number(data.price || 250),
      totalCapacity,
      availableCapacity: totalCapacity,
      status: 'ACTIVE',
      imageUrl,
    };
    addStoreJourney(created);
    if (imageUrl) saveJourneyImage(created.id, title, destination, imageUrl);
    return created;
  },

  updateJourneyCapacity: async (id: string, data: { addSeats?: number }): Promise<Journey> => {
    const j = getStoreJourneys().find((item) => item.id === id);
    if (!j) throw new ApiError('Journey not found', 404);
    const add = data.addSeats || 0;
    const updated = updateStoreJourney(id, {
      totalCapacity: j.totalCapacity + add,
      availableCapacity: j.availableCapacity + add,
    });
    return updated || j;
  },

  verifyTicket: async (ticketCode: string): Promise<TicketVerifyResult> => {
    const code = ticketCode.trim();
    const bookings = getBookings();
    for (const b of bookings) {
      const ticketIndex = b.tickets?.findIndex((t) => t.ticketCode === code) ?? -1;
      if (ticketIndex !== -1 && b.tickets) {
        const ticket = b.tickets[ticketIndex];
        const passenger = b.passengers[ticketIndex];
        return {
          valid: b.status === 'CONFIRMED' && ticket.status === 'ACTIVE',
          ticketCode: ticket.ticketCode,
          passengerName: passenger?.fullName || b.user?.name || 'N/A',
          passengerPhone: passenger?.phone || b.user?.phone || 'N/A',
          bookingNumber: b.bookingNumber,
          buyerName: b.user?.name,
          journeyTitle: b.journey.title,
          destination: b.journey.destination,
          departureDate: b.journey.journeyDate,
          departureTime: b.journey.departureTime,
          bookingStatus: b.status,
          ticketStatus: ticket.status,
        };
      }
    }
    throw new ApiError(`Ticket not found with code: ${code}`, 404);
  },
};
