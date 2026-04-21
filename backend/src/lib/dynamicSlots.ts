/**
 * Dynamic Slot Generator — replaces the fixed-interval grid system.
 *
 * Key improvements:
 *   - Slots generated based on actual service duration + buffer
 *   - Gap-aware: finds available windows between existing bookings
 *   - Buffer time between consecutive bookings (configurable per stylist)
 *   - Supports DELAYED booking status for auto-shift awareness
 */

export interface DynamicTimeSlot {
    startTime: string;
    endTime: string;
    status: 'available' | 'booked' | 'past';
}

/**
 * Parse a time string "HH:MM" into total minutes from midnight.
 */
export function timeToMinutes(time: string): number {
    const [h, m] = time.split(':').map(Number);
    return h * 60 + m;
}

/**
 * Convert minutes from midnight to "HH:MM" format.
 * Wraps around 24 hours safely for overnight shifts.
 */
function minutesToTime(mins: number): string {
    const h = Math.floor(mins / 60) % 24;
    const m = mins % 60;
    return `${h.toString().padStart(2, '0')}:${m.toString().padStart(2, '0')}`;
}

interface ExistingBooking {
    startTime: string;
    endTime: string;
    serviceDuration?: number | null;
    bufferTime?: number | null;
    status: string;
}

/**
 * Generate available time slots dynamically based on:
 *   - Service duration
 *   - Buffer time between bookings
 *   - Existing bookings (including their actual durations + buffers)
 *   - Working hours
 *
 * Algorithm:
 *   1. Build sorted list of blocked ranges [start, end+buffer] from existing bookings
 *   2. Find free gaps between blocked ranges within working hours
 *   3. Generate slots at service-duration intervals within each gap
 *   4. Mark slots as past/booked/available
 *
 * @param workStartTime     - Stylist work start, e.g. "09:00"
 * @param workEndTime       - Stylist work end, e.g. "18:00"
 * @param serviceDurationMins - Duration of the service being booked
 * @param bufferTimeMins    - Buffer between bookings
 * @param existingBookings  - Currently booked appointments
 * @param requestDate       - Date string "YYYY-MM-DD"
 */
export function generateDynamicSlots(
    workStartTime: string,
    workEndTime: string,
    serviceDurationMins: number,
    bufferTimeMins: number,
    existingBookings: ExistingBooking[],
    requestDate: string
): DynamicTimeSlot[] {
    const workStart = timeToMinutes(workStartTime);
    let workEnd = timeToMinutes(workEndTime);

    // Support overnight shifts (e.g., 20:00 to 02:00)
    const isOvernight = workEnd <= workStart;
    if (isOvernight) {
         workEnd += 1440; // Add 24 hours to the end limit
    }

    const slots: DynamicTimeSlot[] = [];

    // ─── 1. Build blocked ranges from existing non-cancelled bookings ───
    const blockedRanges = existingBookings
        .filter(b => !['CANCELLED'].includes(b.status))
        .map(b => {
            let start = timeToMinutes(b.startTime);
            let end = timeToMinutes(b.endTime);
            const buf = b.bufferTime ?? bufferTimeMins;
            
            // Normalize existing overnight bookings to the shifted 24-hour window
            if (isOvernight && start < workStart) {
                start += 1440;
            }
            if (isOvernight && end < start) {
                end += 1440;
            } else if (isOvernight && end < workStart) {
                end += 1440;
            }

            return { start, end: end + buf }; // Block extends through buffer
        })
        .sort((a, b) => a.start - b.start);

    // ─── 2. Current time check (IST) ───
    const now = new Date();
    const istString = now.toLocaleString('en-US', { timeZone: 'Asia/Kolkata', hour12: false, hourCycle: 'h23' });
    const [datePart, timePart] = istString.split(', ');
    const [month, day, year] = datePart.split('/').map(Number);
    let [hours, minutes] = timePart.split(':').map(Number);
    if (hours === 24) hours = 0; // Safety fallback for older Node versions

    const todayStr = `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
    const isToday = requestDate === todayStr;
    const currentMinutes = isToday ? hours * 60 + minutes : -1;

    // ─── 3. Find free gaps and generate slots ───
    // Build a list of free windows within working hours
    const freeWindows: Array<{ start: number; end: number }> = [];

    let cursor = workStart;
    for (const range of blockedRanges) {
        if (range.start > cursor) {
            // There's a free gap before this booking
            freeWindows.push({ start: cursor, end: range.start });
        }
        // Move cursor past this blocked range
        cursor = Math.max(cursor, range.end);
    }
    // Final gap from last booking to end of work
    if (cursor < workEnd) {
        freeWindows.push({ start: cursor, end: workEnd });
    }

    // Also generate booked slot markers for display
    const bookedSlotTimes = new Set<string>();
    for (const b of existingBookings) {
        if (!['CANCELLED'].includes(b.status)) {
            bookedSlotTimes.add(b.startTime);
        }
    }

    // ─── 4. Generate available slots within free windows ───
    for (const window of freeWindows) {
        let slotStart = window.start;
        while (slotStart + serviceDurationMins <= window.end) {
            const slotEnd = slotStart + serviceDurationMins;
            const startTimeStr = minutesToTime(slotStart);

            let status: 'available' | 'booked' | 'past';
            if (isToday && slotStart <= currentMinutes) {
                status = 'past';
            } else {
                status = 'available';
            }

            slots.push({
                startTime: startTimeStr,
                endTime: minutesToTime(slotEnd),
                status,
            });

            // Next slot starts after this service + buffer
            slotStart = slotEnd + bufferTimeMins;
        }
    }

    // ─── 5. Add booked slot markers (so UI can show them as blocked) ───
    for (const b of existingBookings) {
        if (!['CANCELLED'].includes(b.status)) {
            const startMin = timeToMinutes(b.startTime);
            const endMin = timeToMinutes(b.endTime);
            // Only add if not already in our slot list
            const alreadyPresent = slots.some(s => s.startTime === b.startTime);
            if (!alreadyPresent) {
                slots.push({
                    startTime: b.startTime,
                    endTime: b.endTime,
                    status: 'booked',
                });
            }
        }
    }

    // Sort all slots chronologically for the shift
    slots.sort((a, b) => {
        let aMin = timeToMinutes(a.startTime);
        let bMin = timeToMinutes(b.startTime);
        if (isOvernight && aMin < workStart) aMin += 1440;
        if (isOvernight && bMin < workStart) bMin += 1440;
        return aMin - bMin;
    });

    return slots;
}
