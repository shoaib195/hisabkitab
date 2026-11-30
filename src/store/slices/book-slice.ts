import { createSlice, type PayloadAction } from "@reduxjs/toolkit";

export const BOOK_STORAGE_KEY = "hk:bookId";

function readStoredBookId() {
  if (typeof window === "undefined") return null;
  try {
    return localStorage.getItem(BOOK_STORAGE_KEY);
  } catch {
    return null;
  }
}

interface BookState {
  activeBookId: string | null;
  /** True while the main pane swaps to another book. Sidebar stays put. */
  switching: boolean;
}

const initialState: BookState = {
  activeBookId: readStoredBookId(),
  switching: false,
};

const bookSlice = createSlice({
  name: "books",
  initialState,
  reducers: {
    setActiveBookId(state, action: PayloadAction<string | null>) {
      state.activeBookId = action.payload;
    },
    beginBookSwitch(state) {
      state.switching = true;
    },
    endBookSwitch(state) {
      state.switching = false;
    },
  },
});

export const { setActiveBookId, beginBookSwitch, endBookSwitch } = bookSlice.actions;
export const bookReducer = bookSlice.reducer;

export function persistActiveBookId(id: string | null) {
  try {
    if (id) localStorage.setItem(BOOK_STORAGE_KEY, id);
    else localStorage.removeItem(BOOK_STORAGE_KEY);
  } catch {
    /* ignore */
  }
}
