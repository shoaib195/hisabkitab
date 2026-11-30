import { configureStore } from "@reduxjs/toolkit";
import { authReducer } from "@/store/slices/auth-slice";
import { bookReducer } from "@/store/slices/book-slice";
import { uiReducer } from "@/store/slices/ui-slice";
import { hisabApi } from "@/store/api/hisab-api";

export const store = configureStore({
  reducer: {
    auth: authReducer,
    books: bookReducer,
    ui: uiReducer,
    [hisabApi.reducerPath]: hisabApi.reducer,
  },
  middleware: (getDefault) => getDefault().concat(hisabApi.middleware),
});

export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;
