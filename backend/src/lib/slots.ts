export interface TimeSlot {
    startTime: string;
    endTime: string;
    status: 'available' | 'booked' | 'past';
}

/**
 * Parse a time string "HH:MM" into total minutes from midnight.
 */
function timeToMinutes(time: string): number {
    const [h, m] = time.split(':').map(Number);
    return h * 60 + m;
}

/**
 * Convert minutes from midnight to "HH:MM" format.
 */
function minutesToTime(mins: number): string {
    const h = Math.floor(mins / 60);
    const m = mins % 60;
    return `${h.toString().padStart(2, '0')}:${m.toString().padStart(2, '0')}`;
}

/**
 * Check if two time slots overlap.
 */
function overlaps(
    startA: number, endA: number,
    startB: number, endB: number
): boolean {
    return startA < endB && startB < endA;
}

/**
 * Generate available and booked time slots for a stylist on a given date.
 *
 * @param workStartTime - Stylist's work start time, e.g. "09:00"
 * @param workEndTime   - Stylist's work end time, e.g. "18:00"
 * @param serviceDurationMins - Duration of the requested service in minutes
 * @param existingBookings - Array of { startTime, endTime } for confirmed bookings on the date
 * @param slotInterval - Interval between slot start times (default: 30 min)
 * @param requestDate - The date for which slots are generated, e.g. "2026-03-15"
 */
export function generateSlots(
    workStartTime: string,
    workEndTime: string,
    serviceDurationMins: number,
    existingBookings: { startTime: string; endTime: string }[],
    slotInterval: number = 30,
    requestDate?: string
): TimeSlot[] {
    const workStart = timeToMinutes(workStartTime);
    const workEnd = timeToMinutes(workEndTime);
    const slots: TimeSlot[] = [];

    const bookedRanges = existingBookings.map(b => ({
        start: timeToMinutes(b.startTime),
        end: timeToMinutes(b.endTime),
    }));

    // Accurate IST check (immune to server UTC settings)
    const now = new Date();
    const istString = now.toLocaleString('en-US', { timeZone: 'Asia/Kolkata', hour12: false });
    const [datePart, timePart] = istString.split(', ');
    const [month, day, year] = datePart.split('/').map(Number);
    const [hours, minutes] = timePart.split(':').map(Number);
    
    const todayStr = `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
    const isToday = requestDate === todayStr;
    const currentMinutes = isToday ? hours * 60 + minutes : -1;

    let current = workStart;
    while (current + serviceDurationMins <= workEnd) {
        const slotEnd = current + serviceDurationMins;
        const isBooked = bookedRanges.some(b => overlaps(current, slotEnd, b.start, b.end));

        let status: 'available' | 'booked' | 'past';
        if (isBooked) {
            status = 'booked';
        } else if (isToday && current <= currentMinutes) {
            status = 'past';
        } else {
            status = 'available';
        }

        slots.push({
            startTime: minutesToTime(current),
            endTime: minutesToTime(slotEnd),
            status,
        });

        current += slotInterval;
    }

    return slots;
}
