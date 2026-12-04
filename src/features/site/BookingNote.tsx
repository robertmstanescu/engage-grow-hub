/**
 * BookingNote — the one shared line printed under a "Book a free call"
 * button (owner, 4 Dec 2026): what the call is and what the visitor
 * leaves with. The words come from `bookingNoteText.ts` (the site's
 * `contact` content), so the hero buttons and the booking block change
 * together. Nothing renders while it is empty.
 */
import { useBookingNote } from "./bookingNoteText";

/** Small print, black on light (the label token), never a size utility. */
const BookingNote = ({ className = "" }: { className?: string }) => {
  const note = useBookingNote();
  if (!note) return null;
  return (
    <p
      className={`font-body booking-note ${className}`}
      style={{ fontSize: "var(--fs-small)", lineHeight: 1.5, color: "hsl(var(--hero-label))" }}
    >
      {note}
    </p>
  );
};

export default BookingNote;
