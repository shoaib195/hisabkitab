import { createSlice, type PayloadAction } from "@reduxjs/toolkit";

interface UiState {
  addTransactionOpen: boolean;
  /** Preselected type when the panel is opened from a quick action. */
  addTransactionType: "income" | "expense";
}

const initialState: UiState = {
  addTransactionOpen: false,
  addTransactionType: "expense",
};

const uiSlice = createSlice({
  name: "ui",
  initialState,
  reducers: {
    // Accepts an optional preset; also safe to dispatch from onClick handlers
    // (the click event is ignored because it isn't "income" | "expense").
    openAddTransaction(state, action: PayloadAction<"income" | "expense" | undefined>) {
      state.addTransactionOpen = true;
      state.addTransactionType = action.payload === "income" ? "income" : "expense";
    },
    closeAddTransaction(state) {
      state.addTransactionOpen = false;
    },
    toggleAddTransaction(state) {
      state.addTransactionOpen = !state.addTransactionOpen;
    },
  },
});

export const { openAddTransaction, closeAddTransaction, toggleAddTransaction } = uiSlice.actions;
export const uiReducer = uiSlice.reducer;
