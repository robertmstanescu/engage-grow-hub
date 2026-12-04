/**
 * The shared booking note's data side (owner, 4 Dec 2026): the words
 * live in the site's `contact` content (`button_note`), read once here
 * for every "Book a free call" button. `BookingNote.tsx` prints them.
 */
import { useSiteContent } from "@/hooks/useSiteContent";

interface ContactWords { button_note?: string }

/** The shared note, trimmed; "" when none is set. */
export const useBookingNote = (): string => {
  const contact = useSiteContent<ContactWords>("contact", {});
  return typeof contact?.button_note === "string" ? contact.button_note.trim() : "";
};

/** True for a button that books the free call, whatever its case. */
export const isBookingLabel = (label?: string | null): boolean => /\bbook a (free )?call\b/i.test(label || "");
