/** Turns unknown failures into a short, user-facing message. */
export function describeError(error: unknown): string {
  if (error instanceof Error && error.message) {
    if (/permission[_ ]denied/i.test(error.message)) {
      return "You don't have access to that room.";
    }
    if (/network|offline|unavailable/i.test(error.message)) {
      return "Can't reach the server. Check your connection and try again.";
    }
    return error.message;
  }
  return "Something went wrong. Please try again.";
}
