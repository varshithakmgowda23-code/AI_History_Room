// Merges streaming transcript events into the editable message box without clobbering the user's edits.
//
// The transcript of the utterance in progress is kept as the "tail" of the box text. Each partial
// replaces that tail, and the final transcript replaces it once more and is then committed, so
// words are never duplicated. If the user changes the tail while that utterance is still being
// transcribed, their edit wins: the rest of that utterance is left alone, and the next utterance
// is appended after whatever the box then contains.

export function createTranscriptState() {
  return { utterance: null, tail: "", userEdited: false };
}

/**
 * @param {string} current  Text currently in the message box (including manual edits).
 * @param {{utterance: number|null, tail: string, userEdited: boolean}} state
 * @param {{type: "partial"|"final", utterance: number, text: string}} event
 * @returns {{text: string, state: object}}
 */
export function applyTranscriptEvent(current, state, event) {
  if (state.committed && state.utterance === event.utterance) {
    return { text: current, state }; // Late event for an utterance already finalized.
  }
  let next = state;
  if (state.utterance !== event.utterance) {
    next = { utterance: event.utterance, tail: "", userEdited: false };
  }
  if (next.userEdited || !current.endsWith(next.tail)) {
    // The user edited the text being transcribed: keep their version.
    return { text: current, state: { ...next, userEdited: true, tail: "" } };
  }

  const base = current.slice(0, current.length - next.tail.length);
  const words = (event.text || "").trim();
  const separator = base && words && !/\s$/.test(base) ? " " : "";
  const tail = separator + words;
  const text = base + tail;

  if (event.type === "final") {
    // Committed: the next utterance starts after it.
    return { text, state: { utterance: event.utterance, tail: "", userEdited: false, committed: true } };
  }
  return { text, state: { utterance: event.utterance, tail, userEdited: false } };
}
